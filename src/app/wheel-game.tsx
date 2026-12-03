"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { burst, playTick, unlockSound } from "./effects";
import { Icon, OptionIcon } from "./option-icon";
import { readCookie, useCookie, writeCookie } from "./use-cookie";
import {
  buildSlices,
  draw,
  HIDE_LABELS_COOKIE,
  PALETTE,
  parseOptions,
  parseWon,
  SETTINGS_COOKIE,
  WON_COOKIE,
  type Slice,
} from "./wheel";
import { Wheel } from "./wheel-drawing";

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

/** Gives every slice the colour of the one `shift` places after it. */
function shiftColors(stage: HTMLElement, slices: Slice[], shift: number) {
  slices.forEach(({ option }, i) => {
    // Without these properties, slices have their own colours.
    const shifted = shift ? slices[(i + shift) % slices.length].color : null;
    const { background = null, color = null } = shifted ?? {};
    stage.style.setProperty(`--${option.id}-background`, background);
    stage.style.setProperty(`--${option.id}-text`, color);
  });
}

/** The winning slice, and the wheel as it was when the spin began. */
type Spin = Slice & { slices: Slice[]; index: number };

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
        const color = landed.color.background;
        const palette = PALETTE.flatMap((c) => [color, c.background]);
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
        slices,
        elapsed < COLOR_SHIFTS * COLOR_SHIFT_MS
          ? Math.floor(elapsed / COLOR_SHIFT_MS)
          : 0,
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
      const { id } = next.option;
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
        className={`wheel-stage relative z-10 aspect-square w-full max-w-[min(56rem,calc((100dvh-10rem)/1.11))] ${spinning ? "is-spinning" : ""}`}
      >
        {landed && (
          <div
            aria-hidden="true"
            style={{ color: landed.color.background }}
          >
            <span className="shockwave" />
            <span className="shockwave [animation-delay:180ms]" />
          </div>
        )}

        <div className="wheel-shadow" aria-hidden="true" />
        <Wheel
          ref={wheelRef}
          slices={slices}
          winner={landed?.index}
          hideLabels={hideLabels}
        />

        <svg
          viewBox="0 0 100 60"
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 -right-[5%] w-[13%] -translate-y-1/2"
        >
          <path d="M54 0H100V60H54Z" fill="#ff007f" />
          <path d="M54 52H100V60H54Z" fill="#b8005c" />
          <path d="M2 30 78 21V39Z" fill="#fff" />
          <circle cx="71" cy="30" r="3.5" fill="#3a3a3c" />
        </svg>

        <button
          type="button"
          onClick={spin}
          aria-disabled={result !== null}
          disabled={soldOut}
          className="spin-button"
        >
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="m12 2 3.1 6.3 6.9 1-5 4.8 1.2 6.9-6.2-3.2L5.800 21 7 14.100 2 9.300l6.900-1z" />
          </svg>
          SPIN
        </button>

        {soldOut && (
          <p className="absolute inset-x-0 top-[22%] text-center text-2xl font-bold">
            Uduşlar bitib
          </p>
        )}
      </div>

      <svg
        viewBox="0 0 100 14"
        aria-hidden="true"
        className="-mt-[calc(min(100vw-2.5rem,56rem,(100dvh-10rem)/1.11)*0.03)] w-full max-w-[min(56rem,calc((100dvh-10rem)/1.11))]"
      >
        <path d="M35 0H65L67 5H33Z" fill="#8f0048" />
        <path
          d="M7 5H93V8H7ZM3.500 8H96.500V11H3.500ZM0 11H100V14H0Z"
          fill="#ff007f"
        />
        <path
          d="M7 7.300H93V8H7ZM3.500 10.300H96.500V11H3.500ZM0 13.300H100V14H0Z"
          fill="#b8005c"
        />
      </svg>

      <h1 className="mt-4 font-display text-5xl leading-none font-extrabold">
        ŞANS ÇARXI
      </h1>
      <p className="mt-1 text-muted">Çarxı fırladın və uduş qazanın.</p>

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
        className={`fixed right-5 bottom-5 z-20 size-[50px] cursor-default ${result ? "invisible" : ""}`}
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
          <div className="popup-card">
            <div
              className="mx-auto grid size-24 place-items-center rounded-full"
              style={landed.color}
            >
              <OptionIcon icon={landed.option.icon} width="52" height="52" />
            </div>
            <h2
              id="result"
              className="mt-6 font-display text-5xl font-extrabold text-balance sm:text-6xl"
            >
              {landed.option.label}
            </h2>
            <button
              type="button"
              onClick={() => popupRef.current?.close()}
              className="mt-8 cursor-pointer rounded-xl bg-accent px-10 py-4 text-lg font-bold text-white transition-transform active:scale-95"
            >
              Bağla
            </button>
          </div>
        )}
      </dialog>
    </>
  );
}
