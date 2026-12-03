import type { IconName } from "./option-icon";

export const SETTINGS_COOKIE = "wheel-slots";
export const WON_COOKIE = "wheel-slots-won";
/** "1" when the wheel's slices should have no text. */
export const HIDE_LABELS_COOKIE = "wheel-hide-labels";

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

/** One neon colour per slice, in order around the wheel. */
export const PALETTE: Color[] = [
  { background: "#ff007f", color: LIGHT },
  { background: "#00f5d4", color: DARK },
  { background: "#9b5de5", color: LIGHT },
  { background: "#fee440", color: DARK },
  { background: "#00bbf9", color: DARK },
  { background: "#ff2a85", color: LIGHT },
  { background: "#00ffaa", color: DARK },
  { background: "#7b2cbf", color: LIGHT },
  { background: "#ccff00", color: DARK },
  { background: "#3a86ff", color: LIGHT },
  { background: "#d900ff", color: LIGHT },
  { background: "#00e5ff", color: DARK },
  { background: "#b5179e", color: LIGHT },
  { background: "#ffbe0b", color: DARK },
  { background: "#ff5400", color: DARK },
];

/** Every slice has its own colour, so there can't be more than this. */
export const MAX_SLICES = PALETTE.length;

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
  const available = options.filter((option) => countLeft(option, won) > 0);
  if (available.length === 0) return [];
  // Options repeat around the wheel for as long as they all fit.
  const rounds = Math.max(1, Math.floor(MAX_SLICES / available.length));
  return Array.from({ length: rounds }, () => available)
    .flat()
    .map((option, i) => ({ option, color: PALETTE[i % PALETTE.length] }));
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
