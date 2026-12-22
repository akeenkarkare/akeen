import type * as Party from "partykit/server";

/**
 * The island room server. Deliberately dumb: no physics, no authority — it
 * keeps a roster and relays state packets between clients. Each browser
 * simulates only its own car; everyone else is an interpolated remote.
 *
 * Client → server:
 *   { t:"hello", name, color }                      once, on connect
 *   { t:"state", x, z, h, vx, vz, d }               ~12Hz position/heading
 * Server → client:
 *   { t:"welcome", self, players:[{id,name,color,last?}] }
 *   { t:"join",  id, name, color }
 *   { t:"state", id, ... }                          relayed, sender-tagged
 *   { t:"leave", id }
 */

interface PlayerInfo {
  name: string;
  color: string;
  /** last state packet (already sender-tagged) so joiners can seed positions */
  last?: string;
}

const MAX_PLAYERS = 16;
const MAX_NAME = 20;

export default class IslandServer implements Party.Server {
  players = new Map<string, PlayerInfo>();

  constructor(readonly room: Party.Room) {}

  onConnect(conn: Party.Connection) {
    if (this.players.size >= MAX_PLAYERS) {
      conn.send(JSON.stringify({ t: "full" }));
      conn.close();
    }
    // roster entry is created on "hello", not here — a connection that never
    // introduces itself never appears to others
  }

  onMessage(raw: string | ArrayBuffer, sender: Party.Connection) {
    if (typeof raw !== "string") return;
    let msg: Record<string, unknown>;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }

    if (msg.t === "hello") {
      const name = String(msg.name ?? "driver").slice(0, MAX_NAME);
      const color = /^#[0-9a-f]{6}$/i.test(String(msg.color)) ? String(msg.color) : "#ef4444";
      this.players.set(sender.id, { name, color });
      sender.send(
        JSON.stringify({
          t: "welcome",
          self: sender.id,
          players: [...this.players.entries()]
            .filter(([id]) => id !== sender.id)
            .map(([id, p]) => ({ id, name: p.name, color: p.color, last: p.last ?? null })),
        })
      );
      this.room.broadcast(
        JSON.stringify({ t: "join", id: sender.id, name, color }),
        [sender.id]
      );
      return;
    }

    if (msg.t === "state") {
      const p = this.players.get(sender.id);
      if (!p) return; // no hello, no relay
      const tagged = JSON.stringify({
        t: "state",
        id: sender.id,
        x: Number(msg.x) || 0,
        z: Number(msg.z) || 0,
        h: Number(msg.h) || 0,
        vx: Number(msg.vx) || 0,
        vz: Number(msg.vz) || 0,
        d: !!msg.d,
      });
      p.last = tagged;
      this.room.broadcast(tagged, [sender.id]);
    }
  }

  onClose(conn: Party.Connection) {
    this.drop(conn.id);
  }

  onError(conn: Party.Connection) {
    this.drop(conn.id);
  }

  private drop(id: string) {
    if (this.players.delete(id)) {
      this.room.broadcast(JSON.stringify({ t: "leave", id }));
    }
  }
}
