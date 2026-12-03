import type { IconName } from "./option-icon";

export const SETTINGS_COOKIE = "wheel-slots";
export const WON_COOKIE = "wheel-slots-won";
/** "1" when the wheel's slices should have no text. */
export const HIDE_LABELS_COOKIE = "wheel-hide-labels";

/** Options repeat around the wheel for as long as they fit in this many slices. */
const MAX_SLICES = 15;

export type Option = {
  id: string;
  label: string;
  icon: IconName;
  /** How many times it can come up in total. */
  count: number;
  /** Whether landing on it sets off confetti. */
  confetti: boolean;
};

/** How many times each option has come up, by id. */
export type Won = Record<string, number>;

export type Color = { background: string; color: string };

export type Slice = { option: Option; color: Color };

export const DEFAULT_OPTIONS: Option[] = [
  { id: "a", label: "SLOT 1", icon: "gift", count: 5, confetti: true },
  { id: "b", label: "SLOT 2", icon: "star", count: 5, confetti: true },
];

const LIGHT = "#ffffff";
const DARK = "#0b0914";

/** One neon colour per option, in order. */
export const PALETTE: Color[] = [
  { background: "#ff007f", color: LIGHT },
  { background: "#00f5d4", color: DARK },
  { background: "#9b5de5", color: LIGHT },
  { background: "#fee440", color: DARK },
  { background: "#00bbf9", color: DARK },
  { background: "#ff7a1a", color: DARK },
  { background: "#39ff6a", color: DARK },
  { background: "#e05cff", color: DARK },
  { background: "#3d5afe", color: LIGHT },
  { background: "#c6ff00", color: DARK },
  { background: "#ff3b3b", color: LIGHT },
  { background: "#7df9ff", color: DARK },
];

/** Every option has its own colour. */
export const MAX_OPTIONS = PALETTE.length;

function parseJson(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

export function parseOptions(value: string): Option[] {
  const saved = parseJson(value);
  return Array.isArray(saved) ? saved : DEFAULT_OPTIONS;
}

export function parseWon(value: string): Won {
  const saved = parseJson(value);
  return saved && typeof saved === "object" ? (saved as Won) : {};
}

export function countLeft(option: Option, won: Won) {
  return Math.max(0, option.count - (won[option.id] ?? 0));
}

/** The wheel's slices in order: only what can still be won. */
export function buildSlices(options: Option[], won: Won): Slice[] {
  const available = options
    .map((option, i) => ({ option, color: PALETTE[i % PALETTE.length] }))
    .filter(({ option }) => countLeft(option, won) > 0);
  if (available.length === 0) return [];
  const rounds = Math.max(1, Math.floor(MAX_SLICES / available.length));
  return Array.from({ length: rounds }, () => available).flat();
}

/**
 * Picks the winning slice and returns its index. It's like drawing from a bag:
 * an option with 5 left is five times as likely as one with 1 left.
 */
export function draw(slices: Slice[], won: Won): number {
  // Every option has equally many slices, so they don't affect the odds.
  const weights = slices.map((slice) => countLeft(slice.option, won));
  let point = Math.random() * weights.reduce((sum, w) => sum + w, 0);
  return weights.findIndex((weight) => (point -= weight) < 0);
}
