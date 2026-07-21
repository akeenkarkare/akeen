import * as THREE from "three";

/**
 * Shared drift-track definition. Both the Track mesh (rendering) and the
 * DriveScene (placing checkpoint gates along the loop) build off this one
 * closed spline so the gates always sit exactly on the road.
 */
export const TRACK_POINTS: [number, number][] = [
  [0, -33],
  [24, -26],
  [34, -6],
  [21, 4], // dent inward — chicane, turn flips
  [26, 18], // back out
  [8, 28],
  [-6, 14], // deep dent — S-curve through the infield
  [-20, 26],
  [-33, 8],
  [-28, -14],
  [-12, -26],
];

export const TRACK_WIDTH = 8;

export function makeTrackCurve() {
  return new THREE.CatmullRomCurve3(
    TRACK_POINTS.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    true,
    "catmullrom",
    0.5
  );
}

/** Point on the loop and the heading (y-angle) of the road there, at t in [0,1). */
export function pointAndAngle(curve: THREE.CatmullRomCurve3, t: number) {
  const p = curve.getPointAt(t);
  const tan = curve.getTangentAt(t);
  const angle = Math.atan2(tan.x, tan.z);
  return { p, angle };
}
