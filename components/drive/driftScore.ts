/**
 * Drift scoring state + logic. Mutable module state (same pattern as
 * carState) — written by the Car's frame loop, read by the DOM HUD at its own
 * cadence, no React re-renders in the hot path.
 *
 * Model: while sliding you build an unbanked CHAIN with a multiplier that
 * grows the longer the slide lasts. Straighten out and the chain banks after
 * a short grace window. Slam a wall hard mid-chain and you lose it.
 */
export const driftScore = {
  total: 0,
  chain: 0, // unbanked points in the current chain
  chainTime: 0, // seconds of continuous drifting
  mult: 1, // x1..x5, grows every 1.5s of held slide
  graceLeft: 0, // grace countdown once the slide ends
  lastBank: 0, // last amount banked (HUD popup)
  bankFlash: 0, // seconds left to show the bank popup
  crashFlash: 0, // seconds left to show the chain-lost popup
};

const GRACE = 0.9;
const MULT_STEP = 1.5; // seconds per multiplier level
const MAX_MULT = 5;

export function updateDriftScore(
  dt: number,
  drifting: boolean,
  slip: number,
  speed: number
) {
  const s = driftScore;
  if (drifting && speed > 4) {
    s.chainTime += dt;
    s.graceLeft = GRACE;
    s.mult = Math.min(1 + Math.floor(s.chainTime / MULT_STEP), MAX_MULT);
    s.chain += Math.abs(slip) * speed * dt * 1.1 * s.mult;
  } else if (s.chain > 0) {
    s.graceLeft -= dt;
    if (s.graceLeft <= 0) bank();
  }
  if (s.bankFlash > 0) s.bankFlash -= dt;
  if (s.crashFlash > 0) s.crashFlash -= dt;
}

function bank() {
  const s = driftScore;
  s.lastBank = Math.round(s.chain);
  s.total += s.lastBank;
  s.bankFlash = 1.6;
  s.chain = 0;
  s.chainTime = 0;
  s.mult = 1;
}

/** Hard impact: an active chain is forfeited (drift games need stakes). */
export function noteCrash(impactSpeed: number) {
  const s = driftScore;
  if (impactSpeed > 7 && s.chain > 0) {
    s.chain = 0;
    s.chainTime = 0;
    s.mult = 1;
    s.crashFlash = 1.4;
  }
}

export function resetDriftScore() {
  const s = driftScore;
  s.total = 0;
  s.chain = 0;
  s.chainTime = 0;
  s.mult = 1;
  s.graceLeft = 0;
  s.lastBank = 0;
  s.bankFlash = 0;
  s.crashFlash = 0;
}
