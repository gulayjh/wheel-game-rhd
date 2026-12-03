import type { Ref } from "react";
import { OptionIcon } from "./option-icon";
import type { Slice } from "./wheel";

// The wheel is drawn in a 1000-unit square centred on 0,0. Slice 0 is centred
// on the pointer, at 3 o'clock, so the winning text reads horizontally.
const RADIUS = 478;
const ICONS_AT = 417;
const ICON_SIZE = 40;
const LABEL_END = 376;
/** Just outside the SPIN button. */
const LABEL_START = 142;
const LINE_HEIGHT = 1.05;

function rimPoint(degrees: number) {
  const radians = (degrees * Math.PI) / 180;
  // Rounded so the server and browser render identical markup.
  return {
    x: (RADIUS * Math.cos(radians)).toFixed(2),
    y: (RADIUS * Math.sin(radians)).toFixed(2),
  };
}

/** How wide bold Onest can be, in font sizes. Rounded up, so text always fits. */
function textWidth(text: string) {
  return [...text].reduce((width, char) => {
    if (/[ .,!:;'iıljIİ]/.test(char)) return width + 0.31;
    if (/[tfr1-]/.test(char)) return width + 0.4;
    if (/[mwMW%]/.test(char)) return width + 1;
    if (/[a-zçəğöşü0-9]/.test(char)) return width + 0.67;
    if (/[A-ZÇƏĞÖŞÜ]/.test(char)) return width + 0.78;
    return width + 1.4;
  }, 0);
}

/** Every way to break words into at most `max` lines. */
function lineBreaks(words: string[], max: number): string[][] {
  const oneLine = [[words.join(" ")]];
  if (max === 1) return oneLine;
  return words
    .slice(1)
    .flatMap((_, i) =>
      lineBreaks(words.slice(i + 1), max - 1).map((rest) => [
        words.slice(0, i + 1).join(" "),
        ...rest,
      ]),
    )
    .concat(oneLine);
}

/** Breaks a label into the lines that let its text be largest in a slice. */
function fitLabel(label: string, spread: number) {
  const fits = lineBreaks(label.trim().split(/\s+/), 3).map((lines) => {
    const sizes = lines.map((line, n) => {
      const width = textWidth(line);
      const fromMiddle =
        (Math.abs(n - (lines.length - 1) / 2) + 0.5) * LINE_HEIGHT;
      return Math.min(
        (LABEL_END - LABEL_START) / width,
        // Each line's inner end is where the slice is narrowest.
        (LABEL_END * spread - 6) / (width * spread + fromMiddle),
      );
    });
    const fontSize = Math.min(44, ...sizes);
    // Extra lines have to be clearly worth it.
    return { lines, fontSize, score: fontSize * 0.9 ** lines.length };
  });
  return fits.reduce((a, b) => (b.score > a.score ? b : a));
}

export function Wheel({
  ref,
  slices,
  winner,
  hideLabels,
}: {
  ref: Ref<HTMLDivElement>;
  slices: Slice[];
  winner?: number;
  hideLabels: boolean;
}) {
  const angle = 360 / slices.length;
  // How much half a slice widens per unit of distance from the centre. Slices
  // over a quarter turn have more room than any text needs.
  const spread = Math.tan((Math.min(45, angle / 2) * Math.PI) / 180);

  /** A slice's outline, or just its first part. */
  const wedge = (i: number, part = 1) => {
    const start = rimPoint((i - 0.5) * angle);
    const end = rimPoint((i - 0.5 + part) * angle);
    return `M0 0L${start.x} ${start.y}A${RADIUS} ${RADIUS} 0 0 1 ${end.x} ${end.y}Z`;
  };
  const outlines = slices.map((_, i) => wedge(i)).join("");
  const dimmed = (i: number) =>
    winner === undefined || winner === i ? 1 : 0.3;

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="absolute inset-[4%] will-change-transform"
    >
      <svg viewBox="-500 -500 1000 1000" className="absolute size-full">
        <defs>
          <radialGradient id="wheel-shade">
            <stop offset="0.2" stopColor="#0b0914" stopOpacity="0.45" />
            <stop offset="0.5" stopColor="#0b0914" stopOpacity="0" />
          </radialGradient>
          {/* The light reflected along one side of each slice. */}
          <radialGradient
            id="slice-shine"
            gradientUnits="userSpaceOnUse"
            cx="0"
            cy="0"
            r={RADIUS}
          >
            <stop offset="0.25" stopColor="#fff" stopOpacity="0.08" />
            <stop offset="1" stopColor="#fff" stopOpacity="0.38" />
          </radialGradient>
          <radialGradient id="badge-shadow">
            <stop offset="0.65" stopColor="#0b0914" stopOpacity="0.6" />
            <stop offset="1" stopColor="#0b0914" stopOpacity="0" />
          </radialGradient>
          {/* Lit from the top left and darker underneath, like a glass bead. */}
          <radialGradient id="badge" cx="0.35" cy="0.2" r="0.9">
            <stop stopColor="#fff" stopOpacity="0.55" />
            <stop offset="0.45" stopColor="#0b0914" stopOpacity="0.4" />
            <stop offset="1" stopColor="#0b0914" stopOpacity="0.85" />
          </radialGradient>
          <linearGradient id="badge-edge" x2="0" y2="1">
            <stop stopColor="#fff" />
            <stop offset="1" stopColor="#fff" stopOpacity="0.25" />
          </linearGradient>
        </defs>

        {slices.map(({ option, color }, i) => (
          <path
            key={i}
            d={wedge(i)}
            style={{
              fill: `var(--slice-${i}-background, ${color.background})`,
            }}
            opacity={dimmed(i)}
            data-option={option.id}
          />
        ))}
        <g opacity={winner === undefined ? 1 : 0.4}>
          {slices.map((_, i) => (
            <path key={i} d={wedge(i, 0.3)} fill="url(#slice-shine)" />
          ))}
          {/* Bright glass edges, with a dark gap between the slices. */}
          <path
            d={outlines}
            fill="none"
            stroke="#fff"
            strokeWidth="11"
            opacity="0.45"
          />
        </g>
        <path d={outlines} fill="none" stroke="#0b0914" strokeWidth="5" />
        <circle r={RADIUS} fill="url(#wheel-shade)" />

        {slices.map(({ option, color }, i) => {
          const { lines, fontSize } = fitLabel(option.label, spread);
          return (
            <g
              key={i}
              transform={`rotate(${(i * angle).toFixed(2)})`}
              style={{ color: `var(--slice-${i}-text, ${color.color})` }}
              opacity={dimmed(i)}
            >
              <circle cx={ICONS_AT} cy="6" r="41" fill="url(#badge-shadow)" />
              <circle
                cx={ICONS_AT}
                r="32"
                fill="url(#badge)"
                stroke="url(#badge-edge)"
                strokeWidth="3"
              />
              {/* The dark copies underneath make the icon look raised. */}
              {[4, 2, 0].map((depth) => (
                <OptionIcon
                  key={depth}
                  icon={option.icon}
                  x={ICONS_AT - ICON_SIZE / 2}
                  y={depth - ICON_SIZE / 2}
                  width={ICON_SIZE}
                  height={ICON_SIZE}
                  stroke={depth ? "#0b0914" : "#fff"}
                />
              ))}
              {!hideLabels && (
                <g
                  fill="currentColor"
                  textAnchor="end"
                  fontWeight="700"
                  fontSize={fontSize.toFixed(1)}
                >
                  {lines.map((line, n) => (
                    <text
                      key={n}
                      x={LABEL_END}
                      y={(
                        (n - (lines.length - 1) / 2) *
                        fontSize *
                        LINE_HEIGHT
                      ).toFixed(1)}
                      dy="0.35em"
                    >
                      {line}
                    </text>
                  ))}
                </g>
              )}
            </g>
          );
        })}

        {winner !== undefined && (
          <path
            d={wedge(winner)}
            fill="none"
            stroke="#f8fafc"
            strokeWidth="9"
            strokeLinejoin="round"
            className="winner-outline"
          />
        )}
      </svg>

      {/* Separate layer, so the pulsing pegs don't repaint the whole wheel. */}
      <svg
        viewBox="-500 -500 1000 1000"
        className="absolute size-full will-change-transform"
      >
        {slices.map((_, i) => {
          const { x, y } = rimPoint((i + 0.5) * angle);
          return (
            <g key={i}>
              <circle
                cx={x}
                cy={y}
                r="21"
                fill="#00f5d4"
                className="peg-glow"
                style={{
                  animationDelay: `${Math.round((i / slices.length) * 900)}ms`,
                }}
              />
              <circle
                cx={x}
                cy={y}
                r="10"
                fill="#fff"
                stroke="#0b0914"
                strokeWidth="4"
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
