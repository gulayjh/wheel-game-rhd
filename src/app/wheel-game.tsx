"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent } from "react";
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

/** How fast a drag has to end to spin the wheel, in degrees per millisecond. */
const THROW_SPEED = 0.08;

/**
 * Slows down smoothly to a stop. A thrown wheel is already moving, otherwise it
 * has to pick up speed first.
 */
function ease(progress: number, thrown: boolean) {
  return 1 - (1 - progress ** (thrown ? 1 : 1.3)) ** 3;
}

/** The mouse or finger's angle around the middle of the wheel. */
function dragAngle(event: PointerEvent<HTMLElement>) {
  const { left, top, width, height } =
    event.currentTarget.getBoundingClientRect();
  const x = event.clientX - left - width / 2;
  const y = event.clientY - top - height / 2;
  return (Math.atan2(y, x) * 180) / Math.PI;
}

/** The pointer's angle after a peg knocks it: it wobbles, then settles. */
function pointerSwing(msSinceKnock: number) {
  if (msSinceKnock > 800) return 0;
  return -12 * Math.exp(-msSinceKnock / 90) * Math.cos(msSinceKnock / 25);
}

/** Gives every slice the colour of the one `shift` places after it. */
function shiftColors(stage: HTMLElement, slices: Slice[], shift: number) {
  slices.forEach((_, i) => {
    // Without these properties, slices have their own colours.
    const shifted = shift ? slices[(i + shift) % slices.length].color : null;
    const { background = null, color = null } = shifted ?? {};
    stage.style.setProperty(`--slice-${i}-background`, background);
    stage.style.setProperty(`--slice-${i}-text`, color);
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
  const drag = useRef<{ angle: number; time: number; speed: number }>(null);
  const wheelRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef<SVGSVGElement>(null);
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

  function startDrag(event: PointerEvent<HTMLElement>) {
    if (result || soldOut || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { angle: dragAngle(event), time: event.timeStamp, speed: 0 };
  }

  function moveDrag(event: PointerEvent<HTMLElement>) {
    const last = drag.current;
    if (!last) return;
    const angle = dragAngle(event);
    // The shorter way round, for when the angle jumps from 180 to -180.
    const turned = ((angle - last.angle + 540) % 360) - 180;
    const speed = turned / Math.max(1, event.timeStamp - last.time);
    drag.current = {
      angle,
      time: event.timeStamp,
      speed: (last.speed + speed) / 2,
    };
    rotation.current += turned;
    wheelRef.current!.style.transform = `rotate(${rotation.current}deg)`;
  }

  function endDrag(event: PointerEvent<HTMLElement>) {
    const last = drag.current;
    drag.current = null;
    // Holding still before letting go isn't a throw.
    if (!last || event.timeStamp - last.time > 80) return;
    if (Math.abs(last.speed) >= THROW_SPEED) {
      spin(last.speed < 0 ? -1 : 1, true);
    }
  }

  /** Spins clockwise for direction 1, anticlockwise for -1. */
  function spin(direction: 1 | -1 = 1, thrown = false) {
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
    const offCentre = direction * (0.05 + Math.random() * 0.35);
    const stopAt = -(index + offCentre) * sliceAngle;
    const tooFar = Math.min(12, sliceAngle * 0.5);
    const from = rotation.current;
    const toStop = (direction * (stopAt - from)) % 360;
    const distance = FULL_TURNS * 360 + ((toStop + 360) % 360);

    const still = prefersStill();
    const spinMs = still ? 1 : SPIN_MS;
    const turnBackMs = still ? 1 : TURN_BACK_MS;
    const startedAt = performance.now();
    const dividersPassed = (angle: number) =>
      Math.floor(angle / sliceAngle + 0.5);
    let passed = dividersPassed(from);
    let knockedAt = -Infinity;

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
      const turned =
        (distance + tooFar) * ease(spun, thrown) -
        (tooFar * (1 - Math.cos(Math.PI * turnedBack))) / 2;
      const angle = from + direction * turned;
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
        knockedAt = now;
        if (!still && readCookie(MUTED_COOKIE) !== "1") playTick();
      }
      if (!still) {
        pointerRef.current!.style.rotate = `${direction * pointerSwing(now - knockedAt)}deg`;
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
        className={`wheel-stage relative aspect-square w-full max-w-[min(56rem,calc(100dvh-5rem))] ${spinning ? "is-spinning" : ""}`}
      >
        <h1 className="sr-only">Şans çarxı</h1>
        {landed && (
          <div
            aria-hidden="true"
            style={{ color: landed.color.background }}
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
        {/* Catches the mouse or finger, so the wheel can be thrown. */}
        <div
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={() => (drag.current = null)}
          className={`absolute inset-[4%] touch-none rounded-full select-none ${result || soldOut ? "" : "cursor-grab active:cursor-grabbing"}`}
        />

        <svg
          ref={pointerRef}
          viewBox="0 0 52 40"
          aria-hidden="true"
          className="pointer"
        >
          <path
            d="M49 7V33L36 37 3 20 36 3Z"
            fill="#00f5d4"
            stroke="#f8fafc"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <circle
            cx="38"
            cy="20"
            r="5"
            fill="#0b0914"
            stroke="#ff007f"
            strokeWidth="2"
          />
        </svg>

        <button
          type="button"
          onClick={() => spin()}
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
              className="mt-6 text-4xl font-bold text-balance wrap-anywhere sm:text-5xl"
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
