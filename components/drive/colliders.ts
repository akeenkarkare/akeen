/**
 * Static collision data shared between the car controller (push-out physics)
 * and the components that render the geometry. Axis-aligned boxes only —
 * that's all the bowling walls need, and the car resolves against them with
 * a cheap smallest-overlap push.
 */
export interface WallBox {
  cx: number; // centre x
  cz: number; // centre z
  hx: number; // half-extent x
  hz: number; // half-extent z
}

/** Hard edge of the drivable island (the sand ring). */
export const ISLAND_RADIUS = 59;

/** Bowling-lane layout constants (lane runs west→east, open on the west). */
export const LANE_CENTER: [number, number] = [45.5, 10];
export const LANE_SIZE: [number, number] = [21, 10]; // x-length, z-width

/** The three walls: back (east) + both sides. West end stays open for the run-up. */
export const WALLS: WallBox[] = [
  { cx: 56.4, cz: 10, hx: 0.3, hz: 5.6 }, // back wall
  { cx: 45.9, cz: 15.3, hx: 10.9, hz: 0.3 }, // north side
  { cx: 45.9, cz: 4.7, hx: 10.9, hz: 0.3 }, // south side
];
