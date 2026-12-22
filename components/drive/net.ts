import PartySocket from "partysocket";
import { carState } from "./carState";
import type { Identity } from "./identity";

/**
 * Client networking. Mutable module state (carState pattern): the socket
 * pushes remote-player samples into `players`; RemoteCars interpolates from
 * them each frame; Car reads render positions for bump impulses. React only
 * hears about roster changes (join/leave), never position updates.
 */

export interface RemotePlayer {
  id: string;
  name: string;
  color: string;
  // interpolation buffer: previous + next sample, local-clock stamped
  px: number; pz: number; ph: number; pt: number;
  nx: number; nz: number; nh: number; nt: number;
  // their last reported velocity (for bump physics)
  vx: number; vz: number;
  drifting: boolean;
  // where RemoteCar actually rendered them this frame (bump reads this)
  rx: number; rz: number;
  // bump cooldown bookkeeping (local)
  lastBump: number;
}

export const net = {
  socket: null as PartySocket | null,
  selfId: "",
  connected: false,
  players: new Map<string, RemotePlayer>(),
  /** notified on roster changes (join/leave/connect) — for React lists */
  listeners: new Set<() => void>(),
};

const SEND_HZ = 12;
const HOST =
  process.env.NEXT_PUBLIC_PARTYKIT_HOST ?? "127.0.0.1:1999";

function notify() {
  for (const l of net.listeners) l();
}

function makePlayer(id: string, name: string, color: string): RemotePlayer {
  const now = performance.now();
  return {
    id, name, color,
    px: 0, pz: 0, ph: 0, pt: now,
    nx: 0, nz: 0, nh: 0, nt: now,
    vx: 0, vz: 0,
    drifting: false,
    rx: 0, rz: 1e9, // far away until the first real sample lands
    lastBump: 0,
  };
}

function applyState(p: RemotePlayer, m: { x: number; z: number; h: number; vx: number; vz: number; d: boolean }) {
  p.px = p.nx; p.pz = p.nz; p.ph = p.nh; p.pt = p.nt;
  p.nx = m.x; p.nz = m.z; p.nh = m.h; p.nt = performance.now();
  p.vx = m.vx; p.vz = m.vz;
  p.drifting = m.d;
}

let sendTimer: ReturnType<typeof setInterval> | null = null;

export function connectRoom(identity: Identity) {
  if (net.socket) return; // already connected (HMR / strict-mode double mount)

  const socket = new PartySocket({ host: HOST, room: "island" });
  net.socket = socket;

  socket.addEventListener("open", () => {
    net.connected = true;
    socket.send(JSON.stringify({ t: "hello", name: identity.name, color: identity.color }));
    notify();
  });

  socket.addEventListener("close", () => {
    net.connected = false;
    notify();
  });

  socket.addEventListener("message", (e) => {
    let msg: Record<string, unknown>;
    try {
      msg = JSON.parse(e.data as string);
    } catch {
      return;
    }
    switch (msg.t) {
      case "welcome": {
        net.selfId = String(msg.self);
        net.players.clear();
        for (const raw of (msg.players as { id: string; name: string; color: string; last: string | null }[]) ?? []) {
          const p = makePlayer(raw.id, raw.name, raw.color);
          if (raw.last) {
            try {
              const s = JSON.parse(raw.last);
              applyState(p, s);
              // seed both samples so they don't lerp in from origin
              p.px = p.nx; p.pz = p.nz; p.ph = p.nh; p.pt = p.nt;
            } catch { /* seed stays far away */ }
          }
          net.players.set(raw.id, p);
        }
        notify();
        break;
      }
      case "join": {
        net.players.set(String(msg.id), makePlayer(String(msg.id), String(msg.name), String(msg.color)));
        notify();
        break;
      }
      case "state": {
        const p = net.players.get(String(msg.id));
        if (p) {
          applyState(p, msg as unknown as { x: number; z: number; h: number; vx: number; vz: number; d: boolean });
        }
        break;
      }
      case "leave": {
        net.players.delete(String(msg.id));
        notify();
        break;
      }
    }
  });

  // outbound state at a fixed cadence, independent of frame rate
  sendTimer = setInterval(() => {
    if (!net.connected || socket.readyState !== socket.OPEN) return;
    socket.send(
      JSON.stringify({
        t: "state",
        x: round2(carState.pos.x),
        z: round2(carState.pos.z),
        h: round2(carState.heading),
        vx: round2(carState.vel.x),
        vz: round2(carState.vel.z),
        d: carState.drifting,
      })
    );
  }, 1000 / SEND_HZ);
}

export function disconnectRoom() {
  if (sendTimer) {
    clearInterval(sendTimer);
    sendTimer = null;
  }
  net.socket?.close();
  net.socket = null;
  net.connected = false;
  net.players.clear();
  notify();
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

/** Shortest-arc angle interpolation for remote headings. */
export function lerpAngle(a: number, b: number, t: number) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}
