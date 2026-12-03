export const SETTINGS_COOKIE = "wheel-settings";
export const WON_COOKIE = "wheel-won";
/** "1" when the wheel's slices should have no text. */
export const HIDE_LABELS_COOKIE = "wheel-hide-labels";

/** The fewest slices each option gets on the wheel. */
export const REPEATS = 3;

export type Prize = { id: string; label: string; limit: number };

export type Option = {
  id: string;
  label: string;
  /** Percent. */
  chance: number;
  /** How many times it can come up in total; null means no limit. */
  limit: number | null;
  /** Whether landing on it sets off confetti. */
  confetti: boolean;
  /** When present, these decide the option's limit instead. */
  prizes?: Prize[];
};

/** How many times each option or prize has come up, by id. */
export type Won = Record<string, number>;

export type Result = { option: Option; prize?: Prize };

export const DEFAULT_OPTIONS: Option[] = [
  {
    id: "retry",
    label: "Təkrar cəhd",
    chance: 20,
    limit: null,
    confetti: false,
  },
  {
    id: "money",
    label: "Pul uduşu",
    chance: 5,
    limit: null,
    confetti: true,
    prizes: [
      { id: "azn20", label: "20 AZN", limit: 2 },
      { id: "azn15", label: "15 AZN", limit: 4 },
      { id: "azn10", label: "10 AZN", limit: 5 },
    ],
  },
  {
    id: "ticket",
    label: "Office Runner Ticket",
    chance: 30,
    limit: null,
    confetti: true,
  },
  {
    id: "timer",
    label: "Timer Oyunu",
    chance: 15,
    limit: null,
    confetti: true,
  },
  { id: "blank", label: "Boşluq", chance: 30, limit: null, confetti: false },
];

export const COLORS: Record<string, { background: string; color: string }> = {
  retry: { background: "#ff007f", color: "#f8fafc" },
  money: { background: "#00f5d4", color: "#0b0914" },
  ticket: { background: "#9b5de5", color: "#f8fafc" },
  timer: { background: "#fee440", color: "#0b0914" },
  blank: { background: "#00bbf9", color: "#0b0914" },
};

function parseJson(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

export function parseOptions(value: string): Option[] {
  const saved = parseJson(value);
  if (!Array.isArray(saved)) return DEFAULT_OPTIONS;
  return DEFAULT_OPTIONS.map((option) => ({
    ...option,
    ...saved.find((s) => s?.id === option.id),
  }));
}

export function parseWon(value: string): Won {
  const saved = parseJson(value);
  return saved && typeof saved === "object" ? (saved as Won) : {};
}

function left(item: { id: string; limit: number | null }, won: Won) {
  if (item.limit === null) return Infinity;
  return Math.max(0, item.limit - (won[item.id] ?? 0));
}

function prizesLeft(option: Option, won: Won) {
  return (option.prizes ?? []).filter((prize) => left(prize, won) > 0);
}

/** The wheel's slices in order: only what can still be won. */
export function buildSlices(options: Option[], won: Won): Result[] {
  const available = options.filter((option) => {
    if (option.chance <= 0) return false;
    return option.prizes
      ? prizesLeft(option, won).length > 0
      : left(option, won) > 0;
  });
  // Enough rounds for every remaining prize to have its own slice.
  const rounds = Math.max(
    REPEATS,
    ...available.map((option) => prizesLeft(option, won).length),
  );
  return Array.from({ length: rounds }, (_, round) =>
    available.map((option) => {
      const prizes = prizesLeft(option, won);
      return { option, prize: prizes[round % prizes.length] };
    }),
  ).flat();
}

function pickWeighted<T>(items: T[], weight: (item: T) => number): T {
  let point = Math.random() * items.reduce((sum, i) => sum + weight(i), 0);
  return items.find((item) => (point -= weight(item)) < 0) ?? items[0];
}

/** Picks the winning slice and returns its index. */
export function draw(slices: Result[], won: Won): number {
  const options = [...new Set(slices.map((slice) => slice.option))];
  const option = pickWeighted(options, (o) => o.chance);
  // Like drawing from a bag: every remaining prize is equally likely.
  const prize = option.prizes
    ? pickWeighted(prizesLeft(option, won), (p) => left(p, won))
    : undefined;

  const matching = slices.filter(
    (slice) => slice.option === option && slice.prize === prize,
  );
  return slices.indexOf(matching[Math.floor(Math.random() * matching.length)]);
}

export function labelOf({ option, prize }: Result) {
  return prize?.label ?? option.label;
}
