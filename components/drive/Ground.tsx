"use client";

import { useMemo } from "react";
import * as THREE from "three";

/**
 * The island: a big flat disc of "grass" ringed by a wider water plane, with a
 * handful of low-poly palm trees and rocks scattered around the edge so there's
 * something to drift around. Deterministic layout (seeded) so it's stable.
 */
export default function Ground({ rtx = false }: { rtx?: boolean }) {
  const props = useMemo(() => scatter(), []);

  return (
    <group>
      {/* water — large, sits just below the island */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.4, 0]} receiveShadow>
        <circleGeometry args={[220, 48]} />
        {/* slight emissive floor so the sea never reads as black at grazing
            light angles, even before the env map kicks in */}
        <meshStandardMaterial
          color="#1b7fa8"
          metalness={rtx ? 0.5 : 0.15}
          roughness={rtx ? 0.2 : 0.6}
          emissive="#16455e"
          emissiveIntensity={0.3}
        />
      </mesh>

      {/* sandy shore ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <circleGeometry args={[64, 48]} />
        <meshStandardMaterial color="#e6cfa0" roughness={0.95} />
      </mesh>

      {/* grass island top */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[58, 48]} />
        <meshStandardMaterial color="#5c9a4a" roughness={0.95} />
      </mesh>

      {props.map((p, i) =>
        p.kind === "tree" ? (
          <Tree key={i} position={p.pos} scale={p.scale} rtx={rtx} />
        ) : (
          <Rock key={i} position={p.pos} scale={p.scale} rtx={rtx} />
        )
      )}
    </group>
  );
}

function Tree({
  position,
  scale,
  rtx,
}: {
  position: [number, number, number];
  scale: number;
  rtx?: boolean;
}) {
  return (
    <group position={position} scale={scale}>
      {/* trunk */}
      <mesh castShadow position={[0, 1.1, 0]}>
        <cylinderGeometry args={[0.18, 0.28, 2.2, 6]} />
        <meshStandardMaterial color="#7a4a24" roughness={0.9} flatShading />
      </mesh>
      {/* icosahedron canopy — two blobs for a bit of fullness */}
      <mesh castShadow position={[0, 2.7, 0]}>
        <icosahedronGeometry args={[1.15, 0]} />
        <meshStandardMaterial color="#3f7d34" roughness={rtx ? 0.55 : 0.9} flatShading />
      </mesh>
      <mesh castShadow position={[0.45, 3.5, 0.2]}>
        <icosahedronGeometry args={[0.72, 0]} />
        <meshStandardMaterial color="#4c9440" roughness={rtx ? 0.55 : 0.9} flatShading />
      </mesh>
    </group>
  );
}

function Rock({
  position,
  scale,
  rtx,
}: {
  position: [number, number, number];
  scale: number;
  rtx?: boolean;
}) {
  return (
    <mesh castShadow receiveShadow position={position} scale={scale}>
      <dodecahedronGeometry args={[0.7, 0]} />
      <meshStandardMaterial color="#8b8f96" roughness={rtx ? 0.7 : 0.95} flatShading />
    </mesh>
  );
}

/** Seeded pseudo-random scatter around the island rim (kept clear in the middle). */
function scatter() {
  let seed = 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const out: { kind: "tree" | "rock"; pos: [number, number, number]; scale: number }[] =
    [];
  for (let i = 0; i < 30; i++) {
    const ang = rand() * Math.PI * 2;
    const r = 41 + rand() * 15; // ring the island rim, clear of the track (max ~36)
    const pos: [number, number, number] = [
      Math.cos(ang) * r,
      0,
      Math.sin(ang) * r,
    ];
    // keep the bowling alley clear (lane + walls + a margin for the run-up)
    if (Math.hypot(pos[0] - 46, pos[2] - 10) < 17) continue;
    if (rand() > 0.3) out.push({ kind: "tree", pos, scale: 0.85 + rand() * 0.7 });
    else out.push({ kind: "rock", pos, scale: 0.6 + rand() * 0.9 });
  }
  return out;
}
