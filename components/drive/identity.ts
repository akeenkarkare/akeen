/**
 * Auto-assigned player identity. Names come from a fixed pool (never free
 * text — nobody gets to write slurs over the island), colors from a palette
 * that reads well against the sunset. Persisted in sessionStorage so a
 * refresh keeps who you are, but a new tab rolls a new driver.
 */

const NAMES = [
  "DriftKing", "SoggyToast", "GravelBrain", "TireSmoke", "OversteerOtto",
  "CountersteerCal", "HairpinHarry", "ApexPredator", "ClutchKicker", "SidewaysSteve",
  "TokyoMidnight", "EuroBeatEnjoyer", "GhostOfEbisu", "KansaiKid", "TandemTom",
  "WallTapWally", "ZeroGrip", "SlipAngleSam", "HandbrakeHank", "ScandiFlick",
];

const COLORS = [
  "#ef4444", "#f97316", "#eab308", "#22c55e",
  "#06b6d4", "#3b82f6", "#a855f7", "#ec4899",
];

export interface Identity {
  name: string;
  color: string;
}

const KEY = "drive-identity";

export function getIdentity(): Identity {
  if (typeof window === "undefined") return { name: "driver", color: "#ef4444" };
  try {
    const saved = sessionStorage.getItem(KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as Identity;
      if (parsed.name && parsed.color) return parsed;
    }
  } catch {
    // fall through to a fresh roll
  }
  const id: Identity = {
    name: `${NAMES[Math.floor(Math.random() * NAMES.length)]}_${Math.floor(Math.random() * 90) + 10}`,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
  };
  try {
    sessionStorage.setItem(KEY, JSON.stringify(id));
  } catch {
    // storage may be unavailable; identity just won't survive refresh
  }
  return id;
}
