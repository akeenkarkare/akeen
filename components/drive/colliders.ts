/**
 * Static collision data for the car controller. Axis-aligned boxes resolved
 * with a cheap smallest-overlap push. Empty right now (the bowling alley is
 * gone) but the mechanism stays — tag-mode obstacles / arena walls go here.
 */
export interface WallBox {
  cx: number; // centre x
  cz: number; // centre z
  hx: number; // half-extent x
  hz: number; // half-extent z
}

/** Hard edge of the drivable island (the sand ring). */
export const ISLAND_RADIUS = 59;

export const WALLS: WallBox[] = [];
