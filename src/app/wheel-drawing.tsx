import type { Ref } from "react";
import { OptionIcon } from "./option-icon";
import type { Slice } from "./wheel";

// The wheel is drawn in a 1000-unit square centred on 0,0. Slice 0 is centred
// on the pointer, at 3 o'clock, so the winning text reads horizontally.
const RADIUS = 450;
const PEGS_AT = 477;
const ICONS_AT = 403;
const LABEL_END = 358;
/** Where the SPIN button ends. */
const LABEL_START = 135;

function point(radius: number, degrees: number) {
  const radians = (degrees * Math.PI) / 180;
  // Rounded so the server and browser render identical markup.
  return {
    x: (radius * Math.cos(radians)).toFixed(2),
    y: (radius * Math.sin(radians)).toFixed(2),
  };
}

/** Breaks a label into the lines that let its text be largest in a slice. */
function fitLabel(label: string, spread: number) {
  const words = label.split(" ");
  const layouts = [
    [label],
    ...words
      .slice(1)
      .map((_, i) => [
        words.slice(0, i + 1).join(" "),
        words.slice(i + 1).join(" "),
      ]),
    ...(words.length === 3 ? [words] : []),
  ];

  const fits = layouts.map((lines) => {
    const length = Math.max(...lines.map((line) => line.length)) * 0.56;
    const fontSize = Math.min(
      44,
      (LABEL_END - LABEL_START) / length,
      // The inner end of the text is where the slice is narrowest.
      (LABEL_END * spread - 10) / (length * spread + lines.length / 2),
    );
    // Extra lines have to be clearly worth it.
    return { lines, fontSize, score: fontSize * 0.87 ** lines.length };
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
  // How much half a slice widens per unit of distance from the centre.
  const spread = Math.tan(((angle / 2) * Math.PI) / 180);
  const iconRadius = Math.min(35, ICONS_AT * spread * 0.7);

  const wedge = (i: number) => {
    const start = point(RADIUS, (i - 0.5) * angle);
    const end = point(RADIUS, (i + 0.5) * angle);
    return `M0 0L${start.x} ${start.y}A${RADIUS} ${RADIUS} 0 0 1 ${end.x} ${end.y}Z`;
  };
  const dimmed = (i: number) =>
    winner === undefined || winner === i ? 1 : 0.35;

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="absolute inset-0 will-change-transform"
    >
      <svg viewBox="-500 -500 1000 1000" className="absolute size-full">
        <defs>
          {/* The shadow the raised rim casts on the slices. */}
          <radialGradient id="rim-shadow">
            <stop offset="0.84" stopColor="#000" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.3" />
          </radialGradient>
        </defs>

        <circle r="500" fill="#ff007f" />
        <circle r="460" fill="#b8005c" />
        <circle r={RADIUS} fill="#fff" />

        {slices.map((slice, i) => {
          const { id, icon, label } = slice.option;
          const { lines, fontSize } = fitLabel(label, spread);
          return (
            <g key={i} opacity={dimmed(i)}>
              <path
                d={wedge(i)}
                style={{
                  fill: `var(--${id}-background, ${slice.color.background})`,
                }}
                data-option={id}
              />
              <g transform={`rotate(${(i * angle).toFixed(2)})`}>
                <circle
                  cx={ICONS_AT}
                  r={iconRadius.toFixed(1)}
                  fill="#fff"
                  opacity="0.45"
                />
                <OptionIcon
                  icon={icon}
                  x={(ICONS_AT - iconRadius * 0.62).toFixed(1)}
                  y={(-iconRadius * 0.62).toFixed(1)}
                  width={(iconRadius * 1.24).toFixed(1)}
                  height={(iconRadius * 1.24).toFixed(1)}
                  stroke="#3a3a3c"
                />
                {!hideLabels && (
                  <g
                    textAnchor="end"
                    className="font-display"
                    fontWeight="800"
                    fontSize={fontSize.toFixed(1)}
                    style={{ fill: `var(--${id}-text, ${slice.color.color})` }}
                  >
                    {lines.map((line, n) => (
                      <text
                        key={n}
                        x={LABEL_END}
                        y={((n - (lines.length - 1) / 2) * fontSize).toFixed(1)}
                        dy="0.35em"
                      >
                        {line}
                      </text>
                    ))}
                  </g>
                )}
              </g>
            </g>
          );
        })}
        <circle r={RADIUS} fill="url(#rim-shadow)" />

        {winner !== undefined && (
          <path
            d={wedge(winner)}
            fill="none"
            stroke="#fff"
            strokeWidth="10"
            strokeLinejoin="round"
            className="winner-outline"
          />
        )}
      </svg>

      {/* Separate layer, so the pulsing lights don't repaint the whole wheel. */}
      <svg
        viewBox="-500 -500 1000 1000"
        className="absolute size-full will-change-transform"
      >
        {slices.map((_, i) => {
          const { x, y } = point(PEGS_AT, (i + 0.5) * angle);
          return (
            <g key={i}>
              <circle cx={x} cy={y} r="11" fill="#fff" />
              <circle
                cx={x}
                cy={y}
                r="20"
                fill="#fff3a8"
                className="peg-glow"
                style={{
                  animationDelay: `${Math.round((i / slices.length) * 900)}ms`,
                }}
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
