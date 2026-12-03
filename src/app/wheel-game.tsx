"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { burst, playTick, unlockSound } from "./effects";
import { readCookie, useCookie, writeCookie } from "./use-cookie";
import {
  buildSlices,
  COLORS,
  draw,
  HIDE_LABELS_COOKIE,
  labelOf,
  parseOptions,
  parseWon,
  SETTINGS_COOKIE,
  WON_COOKIE,
  type Result,
} from "./wheel";

const MUTED_COOKIE = "wheel-muted";
const SPIN_MS = 6000;
/** The wheel rolls a little too far, then takes this long to turn back. */
const TURN_BACK_MS = 1200;
const FULL_TURNS = 6;
/** One pass through the palette, over before the wheel visibly slows down. */
const COLOR_SHIFTS = 5;
const COLOR_SHIFT_MS = 450;
/** Leaves time to see the shockwave and winning slice before the popup. */
const POPUP_DELAY_MS = 1200;

function prefersStill() {
  return matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Picks up speed quickly, then slows down smoothly to a stop. */
function ease(progress: number) {
  return 1 - (1 - progress ** 1.3) ** 3;
}

/** Gives every option the palette colour `shift` places after its own. */
function shiftColors(stage: HTMLElement, shift: number) {
  const palette = Object.values(COLORS);
  Object.keys(COLORS).forEach((id, i) => {
    const { background, color } = palette[(i + shift) % palette.length];
    stage.style.setProperty(`--${id}-background`, background);
    stage.style.setProperty(`--${id}-text`, color);
  });
}

/** The winning slice, and the wheel as it was when the spin began. */
type Spin = Result & { slices: Result[]; index: number };

type Props = {
  savedSettings: string;
  savedWon: string;
  savedHideLabels: string;
};

export function WheelGame({ savedSettings, savedWon, savedHideLabels }: Props) {
  const options = parseOptions(useCookie(SETTINGS_COOKIE, savedSettings));
  const won = parseWon(useCookie(WON_COOKIE, savedWon));
  const hideLabels = useCookie(HIDE_LABELS_COOKIE, savedHideLabels) === "1";
  const muted = useCookie(MUTED_COOKIE, "") === "1";

  const [result, setResult] = useState<Spin | null>(null);
  const [spinning, setSpinning] = useState(false);
  const rotation = useRef(0);
  const wheelRef = useRef<HTMLDivElement>(null);
  const popupRef = useRef<HTMLDialogElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Used-up prizes leave the wheel once the current result is closed.
  const slices = result?.slices ?? buildSlices(options, won);
  const soldOut = slices.length === 0;
  const landed = spinning ? null : result;

  useEffect(() => {
    const popup = popupRef.current;
    const canvas = canvasRef.current;
    if (!landed || !popup || !canvas) return;

    const still = prefersStill();
    const timer = setTimeout(
      () => {
        popup.showModal();
        if (still || !landed.option.confetti) return;
        // Half the sparks take the winning colour, the rest use the palette.
        const color = COLORS[landed.option.id].background;
        const palette = Object.values(COLORS).flatMap((c) => [
          color,
          c.background,
        ]);
        burst(canvas, innerWidth / 2, innerHeight / 2, palette);
      },
      still ? 0 : POPUP_DELAY_MS,
    );
    return () => {
      clearTimeout(timer);
      popup.close();
    };
  }, [landed]);

  function spin() {
    const wheel = wheelRef.current;
    // The previous result has to be closed first.
    if (result || !wheel) return;

    const current = parseWon(readCookie(WON_COOKIE));
    const slices = buildSlices(options, current);
    if (slices.length === 0) return;

    const index = draw(slices, current);
    const next = slices[index];
    const sliceAngle = 360 / slices.length;

    // Slice 0 is centred under the pointer at rotation 0. Stop somewhere
    // inside the chosen slice, not always dead centre, and leave enough room
    // that rolling too far never reaches the next slice.
    const stopAt = -(index + 0.05 + Math.random() * 0.35) * sliceAngle;
    const tooFar = Math.min(12, sliceAngle * 0.5);
    const from = rotation.current;
    const distance = FULL_TURNS * 360 + ((((stopAt - from) % 360) + 360) % 360);

    const still = prefersStill();
    const spinMs = still ? 1 : SPIN_MS;
    const turnBackMs = still ? 1 : TURN_BACK_MS;
    const startedAt = performance.now();
    const dividersPassed = (angle: number) =>
      Math.floor(angle / sliceAngle + 0.5);
    let passed = dividersPassed(from);

    unlockSound();
    setResult({ ...next, slices, index });
    setSpinning(true);

    function frame(now: number) {
      const elapsed = Math.max(0, now - startedAt);
      const spun = Math.min(1, elapsed / spinMs);
      const turnedBack = Math.min(
        1,
        Math.max(0, elapsed - spinMs) / turnBackMs,
      );
      const angle =
        from +
        (distance + tooFar) * ease(spun) -
        (tooFar * (1 - Math.cos(Math.PI * turnedBack))) / 2;
      wheel!.style.transform = `rotate(${angle}deg)`;
      shiftColors(
        wheel!.parentElement!,
        Math.min(COLOR_SHIFTS, Math.floor(elapsed / COLOR_SHIFT_MS)),
      );

      if (dividersPassed(angle) !== passed) {
        passed = dividersPassed(angle);
        if (!still && readCookie(MUTED_COOKIE) !== "1") playTick();
      }

      if (turnedBack < 1) {
        requestAnimationFrame(frame);
        return;
      }

      rotation.current = angle % 360;
      const latest = parseWon(readCookie(WON_COOKIE));
      const id = next.prize?.id ?? next.option.id;
      writeCookie(
        WON_COOKIE,
        JSON.stringify({ ...latest, [id]: (latest[id] ?? 0) + 1 }),
      );
      setSpinning(false);
    }

    requestAnimationFrame(frame);
  }

  return (
    <>
      <div
        className={`wheel-stage relative aspect-square w-full max-w-[min(56rem,calc(100dvh-5rem))] ${spinning ? "is-spinning" : ""}`}
      >
        {landed && (
          <div
            aria-hidden="true"
            style={{ color: COLORS[landed.option.id].background }}
          >
            <span className="shockwave" />
            <span className="shockwave [animation-delay:180ms]" />
          </div>
        )}

        <div className="wheel-rim" aria-hidden="true" />
        <Wheel
          ref={wheelRef}
          slices={slices}
          winner={landed?.index}
          hideLabels={hideLabels}
        />

        <svg
          viewBox="0 0 40 52"
          aria-hidden="true"
          className="pointer-events-none absolute -top-[2%] left-1/2 w-[8%] -translate-x-1/2"
        >
          <path
            d="M7 3H33L37 16 20 49 3 16Z"
            fill="#00f5d4"
            stroke="#f8fafc"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <circle
            cx="20"
            cy="14"
            r="5"
            fill="#0b0914"
            stroke="#ff007f"
            strokeWidth="2"
          />
        </svg>

        <button
          type="button"
          onClick={spin}
          aria-disabled={result !== null}
          disabled={soldOut}
          className="spin-button"
        >
          SPIN
        </button>

        {soldOut && (
          <p className="absolute inset-x-0 top-[22%] text-center text-2xl font-bold">
            Uduşlar bitib
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={() => writeCookie(MUTED_COOKIE, muted ? "0" : "1")}
        aria-label={muted ? "Səsi aç" : "Səsi söndür"}
        className="icon-button left-5"
      >
        <Icon>
          <path d="M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6A1.4 1.4 0 0 1 5.4 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.4a1.4 1.4 0 0 1 1 .4l3.4 3.4a.7.7 0 0 0 1.2-.5z" />
          {muted ? (
            <path d="m22 9-6 6M16 9l6 6" />
          ) : (
            <path d="M16 9a5 5 0 0 1 0 6M19.4 18.4a9 9 0 0 0 0-12.8" />
          )}
        </Icon>
      </button>

      {/* Deliberately invisible: staff tap the bottom right corner. */}
      <Link
        href="/settings"
        aria-label="Tənzimləmələr"
        tabIndex={-1}
        className={`fixed right-5 bottom-5 size-[50px] cursor-default ${result ? "invisible" : ""}`}
      />

      <dialog
        ref={popupRef}
        onClose={() => setResult(null)}
        aria-labelledby="result"
        className="popup"
      >
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full"
        />
        {landed && (
          <div
            className="popup-card"
            style={{ color: COLORS[landed.option.id].background }}
          >
            <h2
              id="result"
              className="text-5xl font-bold text-balance sm:text-6xl"
            >
              {labelOf(landed)}
            </h2>
            <button
              type="button"
              onClick={() => popupRef.current?.close()}
              className="mt-10 cursor-pointer rounded-xl bg-foreground px-10 py-4 text-lg font-bold text-page transition-transform active:scale-95"
            >
              Bağla
            </button>
          </div>
        )}
      </dialog>
    </>
  );
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

// The wheel is drawn in a 1000-unit square centred on 0,0.
const RADIUS = 478;
const LABEL_END = 430;

function rimPoint(degrees: number) {
  const radians = (degrees * Math.PI) / 180;
  // Rounded so the server and browser render identical markup.
  return {
    x: (RADIUS * Math.cos(radians)).toFixed(2),
    y: (RADIUS * Math.sin(radians)).toFixed(2),
  };
}

/** Splits a long label into two lines, as evenly as its spaces allow. */
function toLines(label: string) {
  if (label.length <= 13 || !label.includes(" ")) return [label];
  const words = label.split(" ");
  const splits = words
    .slice(1)
    .map((_, i) => [
      words.slice(0, i + 1).join(" "),
      words.slice(i + 1).join(" "),
    ]);
  const longest = (lines: string[]) => Math.max(...lines.map((l) => l.length));
  return splits.reduce((a, b) => (longest(b) < longest(a) ? b : a));
}

function Wheel({
  ref,
  slices,
  winner,
  hideLabels,
}: {
  ref: Ref<HTMLDivElement>;
  slices: Result[];
  winner?: number;
  hideLabels: boolean;
}) {
  const angle = 360 / slices.length;

  const wedge = (i: number) => {
    const start = rimPoint((i - 0.5) * angle - 90);
    const end = rimPoint((i + 0.5) * angle - 90);
    return `M0 0L${start.x} ${start.y}A${RADIUS} ${RADIUS} 0 0 1 ${end.x} ${end.y}Z`;
  };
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
            <stop offset="0.2" stopColor="#0b0914" stopOpacity="0.6" />
            <stop offset="0.65" stopColor="#0b0914" stopOpacity="0" />
          </radialGradient>
        </defs>

        {slices.map(({ option }, i) => (
          <path
            key={i}
            d={wedge(i)}
            style={{
              fill: `var(--${option.id}-background, ${COLORS[option.id].background})`,
            }}
            stroke="#0b0914"
            strokeWidth="4"
            opacity={dimmed(i)}
            data-option={option.id}
          />
        ))}
        <circle r={RADIUS} fill="url(#wheel-shade)" />

        {!hideLabels &&
          slices.map((slice, i) => {
            const lines = toLines(labelOf(slice));
            const longest = Math.max(...lines.map((line) => line.length));
            const room = lines.length > 1 ? 250 : 285;
            const fontSize = Math.min(
              42,
              room / (longest * 0.59),
              // Keeps the text inside narrow slices.
              (angle * 3.8) / lines.length,
            );
            return (
              <g
                key={i}
                transform={`rotate(${(i * angle - 90).toFixed(2)})`}
                style={{
                  fill: `var(--${slice.option.id}-text, ${COLORS[slice.option.id].color})`,
                }}
                textAnchor="end"
                opacity={dimmed(i)}
              >
                {lines.map((line, n) => (
                  <text
                    key={n}
                    x={LABEL_END}
                    y={((n - (lines.length - 1) / 2) * fontSize * 1.05).toFixed(
                      1,
                    )}
                    dy="0.35em"
                    fontSize={fontSize.toFixed(1)}
                    fontWeight="700"
                  >
                    {line}
                  </text>
                ))}
              </g>
            );
          })}

        {winner !== undefined && winner < slices.length && (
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
          const { x, y } = rimPoint((i + 0.5) * angle - 90);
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
                fill="#f8fafc"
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
