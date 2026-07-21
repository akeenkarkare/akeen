"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Text, Billboard } from "@react-three/drei";
import * as THREE from "three";
import { carState } from "./carState";
import { LANE_CENTER, LANE_SIZE, WALLS } from "./colliders";

const CENTER = new THREE.Vector3(LANE_CENTER[0], 0, LANE_CENTER[1]);
const BALL_HOME = new THREE.Vector3(37.5, 0.8, 10);
const BALL_R = 0.8;

/** 10-pin triangle at the east (walled) end, apex facing the open run-up. */
const PINS: [number, number][] = [
  [47, 10],
  [49.5, 9], [49.5, 11],
  [52, 8], [52, 10], [52, 12],
  [54.5, 7], [54.5, 9], [54.5, 11], [54.5, 13],
];

/** Mutable ball state shared with the pins (outside React, same as carState). */
interface BallState {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
}

export default function BowlingAlley({ rtx = false }: { rtx?: boolean }) {
  const [knocked, setKnocked] = useState(0);
  const [near, setNear] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const nearRef = useRef(false);
  const ballMesh = useRef<THREE.Mesh>(null);
  const ball = useMemo<BallState>(
    () => ({ pos: BALL_HOME.clone(), vel: new THREE.Vector3() }),
    []
  );

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);

    const isNear = carState.pos.distanceTo(CENTER) < 22;
    if (isNear !== nearRef.current) {
      nearRef.current = isNear;
      setNear(isNear);
    }

    // --- ball mini-physics ---
    // car shove
    const dx = ball.pos.x - carState.pos.x;
    const dz = ball.pos.z - carState.pos.z;
    const d = Math.hypot(dx, dz);
    if (d < 1.7 && carState.speed > 1) {
      const push = Math.max(carState.speed * 0.95, 4);
      ball.vel.x = (dx / (d || 1)) * push + carState.vel.x * 0.2;
      ball.vel.z = (dz / (d || 1)) * push + carState.vel.z * 0.2;
    }
    // roll + friction
    ball.pos.x += ball.vel.x * dt;
    ball.pos.z += ball.vel.z * dt;
    const damp = Math.exp(-0.55 * dt);
    ball.vel.x *= damp;
    ball.vel.z *= damp;
    // wall bounces (inner faces minus ball radius)
    for (const w of WALLS) {
      const bx = ball.pos.x - w.cx;
      const bz = ball.pos.z - w.cz;
      const px = w.hx + BALL_R - Math.abs(bx);
      const pz = w.hz + BALL_R - Math.abs(bz);
      if (px > 0 && pz > 0) {
        if (px < pz) {
          ball.pos.x += Math.sign(bx || 1) * px;
          ball.vel.x *= -0.65;
        } else {
          ball.pos.z += Math.sign(bz || 1) * pz;
          ball.vel.z *= -0.65;
        }
      }
    }
    if (ballMesh.current) {
      ballMesh.current.position.set(ball.pos.x, 0.8, ball.pos.z);
      // roll visually with travel
      ballMesh.current.rotation.z -= (ball.vel.x * dt) / BALL_R;
      ballMesh.current.rotation.x += (ball.vel.z * dt) / BALL_R;
    }
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === "b" || e.key === "B") && nearRef.current) {
        setResetSignal((s) => s + 1);
        setKnocked(0);
        ball.pos.copy(BALL_HOME);
        ball.vel.set(0, 0, 0);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ball]);

  return (
    <group>
      {/* lane (runs west→east) */}
      <mesh position={[LANE_CENTER[0], 0.01, LANE_CENTER[1]]} receiveShadow>
        <boxGeometry args={[LANE_SIZE[0], 0.12, LANE_SIZE[1]]} />
        <meshStandardMaterial color="#c8a26b" roughness={rtx ? 0.5 : 0.85} />
      </mesh>
      {/* lane boards — subtle stripes */}
      {[-3, -1, 1, 3].map((oz, i) => (
        <mesh key={i} position={[LANE_CENTER[0], 0.075, LANE_CENTER[1] + oz]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[LANE_SIZE[0], 0.08]} />
          <meshStandardMaterial color="#a9854f" />
        </mesh>
      ))}

      {/* the three walls (colliders live in colliders.ts) */}
      {WALLS.map((w, i) => (
        <mesh key={i} position={[w.cx, 0.8, w.cz]} castShadow>
          <boxGeometry args={[w.hx * 2, 1.6, w.hz * 2]} />
          <meshStandardMaterial color="#454a54" metalness={0.35} roughness={0.5} />
        </mesh>
      ))}

      {/* bowling ball */}
      <mesh ref={ballMesh} position={BALL_HOME.toArray()} castShadow>
        <sphereGeometry args={[BALL_R, 24, 24]} />
        <meshStandardMaterial color="#181822" metalness={rtx ? 0.6 : 0.3} roughness={rtx ? 0.15 : 0.4} />
      </mesh>

      {PINS.map((p, i) => (
        <Pin
          key={i}
          home={[p[0], 1, p[1]]}
          ball={ball}
          resetSignal={resetSignal}
          onKnock={() => setKnocked((n) => n + 1)}
          rtx={rtx}
        />
      ))}

      <Billboard position={[LANE_CENTER[0], 6, LANE_CENTER[1]]}>
        <Text fontSize={1.1} color="#fafafa" anchorX="center" anchorY="middle" outlineWidth={0.06} outlineColor="#0a0c12">
          car bowling
        </Text>
      </Billboard>

      {knocked > 0 && (
        <Billboard position={[LANE_CENTER[0], 4.4, LANE_CENTER[1]]}>
          <Text fontSize={1.4} color="#f4d35e" anchorX="center" anchorY="middle" outlineWidth={0.08} outlineColor="#0a0c12">
            {knocked >= 10 ? "STRIKE!" : `${knocked} pin${knocked > 1 ? "s" : ""}!`}
          </Text>
        </Billboard>
      )}

      {near && (
        <Billboard position={[33, 2.9, 10]}>
          <Text fontSize={0.5} color="#a7f3d0" anchorX="center" anchorY="middle" outlineWidth={0.04} outlineColor="#0a0c12">
            shove the ball into the pins (or just plow through) — B resets
          </Text>
        </Billboard>
      )}
    </group>
  );
}

/**
 * One pin with tiny hand-rolled knock physics. Standing pins watch both the
 * car and the ball; a fast close pass launches them with a pop + tumble, then
 * gravity, one bounce, settle. resetSignal restores the rack.
 */
function Pin({
  home,
  ball,
  resetSignal,
  onKnock,
  rtx,
}: {
  home: [number, number, number];
  ball: BallState;
  resetSignal: number;
  onKnock: () => void;
  rtx?: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const homeVec = useMemo(() => new THREE.Vector3(...home), [home]);
  const s = useRef({
    knocked: false,
    settled: false,
    pos: homeVec.clone(),
    vel: new THREE.Vector3(),
    spin: new THREE.Vector3(),
    rot: new THREE.Euler(),
    lastReset: resetSignal,
  });

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);
    const st = s.current;

    if (st.lastReset !== resetSignal) {
      st.lastReset = resetSignal;
      st.knocked = false;
      st.settled = false;
      st.pos.copy(homeVec);
      st.vel.set(0, 0, 0);
      st.spin.set(0, 0, 0);
      st.rot.set(0, 0, 0);
    }

    if (!st.knocked) {
      const knock = (fromX: number, fromZ: number, speed: number, scale: number) => {
        st.knocked = true;
        onKnock();
        const dir = new THREE.Vector3(st.pos.x - fromX, 0, st.pos.z - fromZ).normalize();
        if (!isFinite(dir.x)) dir.set(Math.random() - 0.5, 0, Math.random() - 0.5).normalize();
        const sf = THREE.MathUtils.clamp(speed / 12, 0.4, 1.4) * scale;
        st.vel.set(dir.x * 7 * sf, 3.5 + Math.random() * 2, dir.z * 7 * sf);
        st.spin.set((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 10);
      };

      // car hit
      const cdx = carState.pos.x - st.pos.x;
      const cdz = carState.pos.z - st.pos.z;
      if (Math.hypot(cdx, cdz) < 1.2 && carState.speed > 2.5) {
        knock(carState.pos.x, carState.pos.z, carState.speed, 1);
      } else {
        // ball hit
        const bdx = ball.pos.x - st.pos.x;
        const bdz = ball.pos.z - st.pos.z;
        const bSpeed = Math.hypot(ball.vel.x, ball.vel.z);
        if (Math.hypot(bdx, bdz) < BALL_R + 0.45 && bSpeed > 1.5) {
          knock(ball.pos.x, ball.pos.z, bSpeed * 1.2, 1);
          ball.vel.multiplyScalar(0.9); // pin saps a little ball momentum
        }
      }
    } else if (!st.settled) {
      st.vel.y -= 24 * dt;
      st.pos.addScaledVector(st.vel, dt);
      st.rot.x += st.spin.x * dt;
      st.rot.y += st.spin.y * dt;
      st.rot.z += st.spin.z * dt;
      if (st.pos.y <= 0.3) {
        st.pos.y = 0.3;
        st.vel.y *= -0.25;
        st.vel.x *= 0.7;
        st.vel.z *= 0.7;
        st.spin.multiplyScalar(0.6);
        if (st.vel.length() < 0.7) st.settled = true;
      }
    }

    if (group.current) {
      group.current.position.copy(st.pos);
      group.current.rotation.copy(st.rot);
    }
  });

  return (
    <group ref={group} position={home}>
      <mesh castShadow>
        <cylinderGeometry args={[0.28, 0.4, 2, 10]} />
        <meshStandardMaterial color="#fafafa" roughness={rtx ? 0.3 : 0.6} />
      </mesh>
      <mesh position={[0, 0.35, 0]}>
        <cylinderGeometry args={[0.3, 0.42, 0.35, 10]} />
        <meshStandardMaterial color="#dc2626" />
      </mesh>
    </group>
  );
}
