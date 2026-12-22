"use client";

import { useEffect, useReducer, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard, Text } from "@react-three/drei";
import * as THREE from "three";
import CarBody from "./CarBody";
import { net, lerpAngle, type RemotePlayer } from "./net";

/** ms behind realtime — the interpolation buffer that hides network jitter */
const DELAY = 120;

/**
 * Other players' cars. React only re-renders on roster changes (join/leave);
 * positions flow through the mutable net.players records each frame.
 */
export default function RemoteCars({ rtx = false }: { rtx?: boolean }) {
  const [, force] = useReducer((x: number) => x + 1, 0);
  useEffect(() => {
    net.listeners.add(force);
    return () => {
      net.listeners.delete(force);
    };
  }, []);

  return (
    <>
      {[...net.players.values()].map((p) => (
        <RemoteCar key={p.id} player={p} rtx={rtx} />
      ))}
    </>
  );
}

function RemoteCar({ player, rtx }: { player: RemotePlayer; rtx: boolean }) {
  const group = useRef<THREE.Group>(null);

  useFrame(() => {
    const t = performance.now() - DELAY;
    const span = player.nt - player.pt;
    let x: number, z: number, h: number;
    if (span <= 1) {
      // only one sample so far — snap to it
      x = player.nx;
      z = player.nz;
      h = player.nh;
    } else {
      // lerp between the two newest samples; allow mild extrapolation so a
      // late packet doesn't freeze the car mid-corner
      const a = THREE.MathUtils.clamp((t - player.pt) / span, 0, 1.3);
      x = player.px + (player.nx - player.px) * a;
      z = player.pz + (player.nz - player.pz) * a;
      h = lerpAngle(player.ph, player.nh, Math.min(a, 1));
    }
    // publish the rendered position — the local car's bump check reads this
    player.rx = x;
    player.rz = z;
    if (group.current) {
      group.current.position.set(x, 0, z);
      group.current.rotation.y = h;
    }
  });

  return (
    <group ref={group}>
      <CarBody color={player.color} rtx={rtx} />
      <Billboard position={[0, 2.15, 0]}>
        <Text
          fontSize={0.42}
          color="#fafafa"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.03}
          outlineColor="#0a0c12"
        >
          {player.name}
        </Text>
      </Billboard>
    </group>
  );
}
