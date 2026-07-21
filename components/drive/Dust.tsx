"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { carState } from "./carState";

const POOL = 48;
const LIFE = 0.7; // seconds

/**
 * Recycled puff pool for tire smoke. While the car is drifting, puffs spawn at
 * the rear and rise + shrink over their lifetime. One InstancedMesh, no
 * allocation in the frame loop.
 */
export default function Dust() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const ages = useMemo(() => new Float32Array(POOL).fill(LIFE), []);
  const pos = useMemo(
    () => Array.from({ length: POOL }, () => new THREE.Vector3()),
    []
  );
  const vel = useMemo(
    () => Array.from({ length: POOL }, () => new THREE.Vector3()),
    []
  );
  const cursor = useRef(0);
  const spawnAcc = useRef(0);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);
    if (!mesh.current) return;

    // spawn while drifting, rate-limited
    if (carState.drifting) {
      spawnAcc.current += dt;
      const interval = 0.02;
      while (spawnAcc.current > interval) {
        spawnAcc.current -= interval;
        const i = cursor.current;
        cursor.current = (cursor.current + 1) % POOL;
        const back = new THREE.Vector3(
          -Math.sin(carState.heading),
          0,
          -Math.cos(carState.heading)
        );
        pos[i]
          .copy(carState.pos)
          .addScaledVector(back, 1.0)
          .add(new THREE.Vector3((Math.random() - 0.5) * 0.9, 0.15, (Math.random() - 0.5) * 0.9));
        vel[i].set((Math.random() - 0.5) * 0.6, 0.8 + Math.random() * 0.5, (Math.random() - 0.5) * 0.6);
        ages[i] = 0;
      }
    }

    for (let i = 0; i < POOL; i++) {
      ages[i] += dt;
      const life = ages[i] / LIFE;
      if (life >= 1) {
        dummy.position.set(0, -1000, 0); // park off-screen
        dummy.scale.setScalar(0.0001);
      } else {
        pos[i].addScaledVector(vel[i], dt);
        vel[i].multiplyScalar(0.94);
        dummy.position.copy(pos[i]);
        const s = 0.3 + life * 1.3;
        dummy.scale.setScalar(s);
      }
      dummy.updateMatrix();
      mesh.current.setMatrixAt(i, dummy.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, POOL]}>
      <icosahedronGeometry args={[0.5, 0]} />
      <meshStandardMaterial color="#f2e8d5" transparent opacity={0.5} depthWrite={false} flatShading />
    </instancedMesh>
  );
}
