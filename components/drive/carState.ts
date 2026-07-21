import * as THREE from "three";

/**
 * Shared, mutable car state. Lives outside React so the per-frame driving
 * loop (Car), the camera (FollowCam), the dust, and the project markers can
 * all read/write it without triggering re-renders every frame.
 *
 * Heading convention: forward direction is (sin h, 0, cos h), so heading 0
 * points toward +Z. `slip` is the signed lateral speed (used for body lean +
 * dust intensity), `speed` is the scalar velocity magnitude.
 */
export const carState = {
  pos: new THREE.Vector3(0, 0, 6),
  vel: new THREE.Vector3(),
  heading: Math.PI, // start facing -Z (toward the camera's default look)
  slip: 0,
  speed: 0,
  drifting: false,
};

export function resetCar() {
  carState.pos.set(0, 0, 6);
  carState.vel.set(0, 0, 0);
  carState.heading = Math.PI;
  carState.slip = 0;
  carState.speed = 0;
  carState.drifting = false;
}
