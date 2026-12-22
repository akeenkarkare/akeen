"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { carState, resetCar } from "./carState";
import { ISLAND_RADIUS, WALLS } from "./colliders";
import { updateDriftScore, noteCrash } from "./driftScore";
import { net } from "./net";
import CarBody from "./CarBody";
import type { Controls } from "./useControls";

const CAR_RADIUS = 0.9; // collision footprint against walls

/** Arcade drift tuning — all in SI-ish units, dt-normalized so it's framerate-independent. */
const ENGINE = 34; // forward acceleration (units/s^2)
const REVERSE = 20; // reverse acceleration
const MAX_SPEED = 26; // soft top speed
const DRAG = 0.9; // rolling resistance (exp decay /s on forward velocity)
const TURN = 2.4; // base steering rate (rad/s at full grip)
const GRIP = 5.5; // lateral velocity decay /s — higher = more grip, less slide
const GRIP_HANDBRAKE = 0.9; // grip while handbraking — low, so the tail steps out

interface CarProps {
  controls: React.RefObject<Controls>;
  color?: string;
  rtx?: boolean;
}

/**
 * A low-poly car built from primitives (no external model) plus the kinematic
 * arcade-drift controller. The controller integrates a velocity vector and a
 * heading, then decays the lateral component of velocity to model grip — drop
 * that grip (handbrake) and the car slides. Feels like Mario Kart, not a sim.
 */
export default function Car({ controls, color = "#ef4444", rtx = false }: CarProps) {
  const group = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const wheelFL = useRef<THREE.Group>(null);
  const wheelFR = useRef<THREE.Group>(null);

  // Scratch vectors reused each frame (avoid per-frame allocation).
  const forward = useMemo(() => new THREE.Vector3(), []);
  const fwdComp = useMemo(() => new THREE.Vector3(), []);
  const latComp = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30); // clamp huge frames (tab refocus) so physics stays sane
    const c = controls.current;

    if (c.reset) {
      resetCar();
      c.reset = false;
    }

    forward.set(Math.sin(carState.heading), 0, Math.cos(carState.heading));

    // --- engine ---
    const throttle = (c.forward ? 1 : 0) - (c.back ? 1 : 0);
    if (throttle > 0) carState.vel.addScaledVector(forward, ENGINE * dt);
    else if (throttle < 0) carState.vel.addScaledVector(forward, -REVERSE * dt);

    // signed forward speed — steering only bites when moving, and flips in reverse
    const fwdSpeed = carState.vel.dot(forward);

    // --- steering ---
    const steer = (c.left ? 1 : 0) - (c.right ? 1 : 0);
    const grip = c.brake ? GRIP_HANDBRAKE : GRIP;
    // more steering authority at speed (up to a cap) and a bit extra while sliding
    const speedFactor = THREE.MathUtils.clamp(Math.abs(fwdSpeed) / 6, 0, 1);
    const driftBonus = c.brake ? 1.5 : 1;
    carState.heading +=
      steer * TURN * speedFactor * driftBonus * Math.sign(fwdSpeed || 1) * dt;

    // --- grip: decay lateral velocity, keep forward velocity ---
    forward.set(Math.sin(carState.heading), 0, Math.cos(carState.heading));
    fwdComp.copy(forward).multiplyScalar(carState.vel.dot(forward));
    latComp.copy(carState.vel).sub(fwdComp);
    latComp.multiplyScalar(Math.exp(-grip * dt)); // slide bleeds off slowly at low grip
    fwdComp.multiplyScalar(Math.exp(-DRAG * dt)); // rolling resistance
    carState.vel.copy(fwdComp).add(latComp);

    // soft speed cap
    const sp = carState.vel.length();
    if (sp > MAX_SPEED) carState.vel.multiplyScalar(MAX_SPEED / sp);

    // --- integrate ---
    carState.pos.addScaledVector(carState.vel, dt);
    carState.pos.y = 0;

    // --- island edge: soft bounce off the shoreline, no sailing off to sea ---
    const rr = Math.hypot(carState.pos.x, carState.pos.z);
    if (rr > ISLAND_RADIUS) {
      const nx = carState.pos.x / rr;
      const nz = carState.pos.z / rr;
      carState.pos.x = nx * ISLAND_RADIUS;
      carState.pos.z = nz * ISLAND_RADIUS;
      const vdotn = carState.vel.x * nx + carState.vel.z * nz;
      if (vdotn > 0) {
        noteCrash(vdotn); // hard shoreline hit forfeits the drift chain
        // remove outward component + a bit extra so it reads as a bounce
        carState.vel.x -= nx * vdotn * 1.5;
        carState.vel.z -= nz * vdotn * 1.5;
      }
    }

    // --- static walls (bowling alley): smallest-overlap push-out ---
    for (const w of WALLS) {
      const dx = carState.pos.x - w.cx;
      const dz = carState.pos.z - w.cz;
      const px = w.hx + CAR_RADIUS - Math.abs(dx);
      const pz = w.hz + CAR_RADIUS - Math.abs(dz);
      if (px > 0 && pz > 0) {
        if (px < pz) {
          noteCrash(Math.abs(carState.vel.x));
          carState.pos.x += Math.sign(dx || 1) * px;
          carState.vel.x *= -0.25;
        } else {
          noteCrash(Math.abs(carState.vel.z));
          carState.pos.z += Math.sign(dz || 1) * pz;
          carState.vel.z *= -0.25;
        }
      }
    }

    // --- player bumps: local impulse away from overlapping remote cars ---
    // (each client shoves only itself — no authority needed, feels symmetric)
    const now = performance.now();
    for (const p of net.players.values()) {
      const bx = carState.pos.x - p.rx;
      const bz = carState.pos.z - p.rz;
      const bd = Math.hypot(bx, bz);
      if (bd < 1.7 && now - p.lastBump > 300) {
        p.lastBump = now;
        const nx = bd > 0.001 ? bx / bd : 1;
        const nz = bd > 0.001 ? bz / bd : 0;
        const theirSp = Math.hypot(p.vx, p.vz);
        const shove = THREE.MathUtils.clamp((sp + theirSp) * 0.35, 3, 12);
        carState.vel.x += nx * shove;
        carState.vel.z += nz * shove;
      }
    }

    // bookkeeping for camera / dust / lean
    carState.speed = sp;
    carState.slip = latComp.length() * Math.sign(carState.vel.dot(
      new THREE.Vector3(Math.cos(carState.heading), 0, -Math.sin(carState.heading))
    ) || 1);
    carState.drifting = Math.abs(carState.slip) > 2.2;
    updateDriftScore(dt, carState.drifting, carState.slip, sp);

    // --- drive the meshes ---
    if (group.current) {
      group.current.position.copy(carState.pos);
      group.current.rotation.y = carState.heading;
    }
    if (body.current) {
      // lean into the slide + squat/dip under accel — pure visual juice
      const targetRoll = THREE.MathUtils.clamp(-carState.slip * 0.03, -0.28, 0.28);
      body.current.rotation.z += (targetRoll - body.current.rotation.z) * 0.15;
      const targetPitch = THREE.MathUtils.clamp(-throttle * 0.04, -0.05, 0.05);
      body.current.rotation.x += (targetPitch - body.current.rotation.x) * 0.1;
    }
    // front wheels: visually steer + spin
    const steerVis = steer * 0.5;
    const spin = fwdSpeed * dt * 3.5;
    for (const w of [wheelFL, wheelFR]) {
      if (w.current) {
        w.current.rotation.y += (steerVis - w.current.rotation.y) * 0.3;
        const tire = w.current.children[0] as THREE.Mesh | undefined;
        if (tire) tire.rotation.x -= spin;
      }
    }
  });

  return (
    <group ref={group}>
      <CarBody
        color={color}
        rtx={rtx}
        bodyRef={body}
        wheelFLRef={wheelFL}
        wheelFRRef={wheelFR}
      />
    </group>
  );
}
