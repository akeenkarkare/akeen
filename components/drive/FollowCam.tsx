"use client";

import { useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { carState } from "./carState";

/**
 * Chase camera. Sits behind the car along its heading, eased toward the target
 * each frame so it lags smoothly. Pulls back and drops a touch at speed for a
 * sense of pace, and looks slightly ahead of the car rather than at it.
 */
export default function FollowCam() {
  const { camera } = useThree();
  const desired = useMemo(() => new THREE.Vector3(), []);
  const look = useMemo(() => new THREE.Vector3(), []);
  const back = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);
    const speedT = THREE.MathUtils.clamp(carState.speed / 26, 0, 1);

    // behind = opposite the car's forward direction
    back.set(-Math.sin(carState.heading), 0, -Math.cos(carState.heading));
    const dist = 8.5 + speedT * 2.5;
    const height = 4 + speedT * 0.6;

    desired.copy(carState.pos).addScaledVector(back, dist);
    desired.y = height;

    // frame-rate independent smoothing
    const a = 1 - Math.exp(-6 * dt);
    camera.position.lerp(desired, a);

    look.copy(carState.pos).addScaledVector(back, -2); // a bit ahead of the car
    look.y = 0.6;
    camera.lookAt(look);
  });

  return null;
}
