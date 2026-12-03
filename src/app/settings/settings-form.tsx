"use client";

import Link from "next/link";
import { useState, type ComponentProps, type FormEvent } from "react";
import { useCookie, writeCookie } from "../use-cookie";
import {
  COLORS,
  DEFAULT_OPTIONS,
  HIDE_LABELS_COOKIE,
  parseOptions,
  parseWon,
  SETTINGS_COOKIE,
  WON_COOKIE,
  type Option,
} from "../wheel";

// Browsers drop cookies over 4 KB, so text lengths and prize rows are capped.
const MAX_LABEL = 24;
const MAX_PRIZE_LABEL = 16;
const MAX_PRIZES = 10;

// Numbers stay as text while they're being typed.
type PrizeDraft = { id: string; label: string; limit: string };
type OptionDraft = PrizeDraft & {
  chance: string;
  confetti: boolean;
  prizes?: PrizeDraft[];
};

function toDraft(option: Option): OptionDraft {
  return {
    id: option.id,
    label: option.label,
    chance: String(option.chance),
    limit: option.limit === null ? "" : String(option.limit),
    confetti: option.confetti,
    prizes: option.prizes?.map((p) => ({ ...p, limit: String(p.limit) })),
  };
}

function fromDraft(draft: OptionDraft): Option {
  return {
    id: draft.id,
    label: draft.label.trim(),
    chance: Number(draft.chance),
    limit: draft.limit === "" ? null : Number(draft.limit),
    confetti: draft.confetti,
    prizes: draft.prizes?.map((p) => ({
      id: p.id,
      label: p.label.trim(),
      limit: Number(p.limit),
    })),
  };
}

function round(value: number) {
  return Math.round(value * 100) / 100;
}

function sumChances(drafts: OptionDraft[]) {
  return round(drafts.reduce((sum, d) => sum + Number(d.chance), 0));
}

type Props = {
  savedSettings: string;
  savedWon: string;
  savedHideLabels: string;
};

export function SettingsForm({
  savedSettings,
  savedWon,
  savedHideLabels,
}: Props) {
  const settings = useCookie(SETTINGS_COOKIE, savedSettings);
  const won = parseWon(useCookie(WON_COOKIE, savedWon));
  const [drafts, setDrafts] = useState(() =>
    parseOptions(settings).map(toDraft),
  );
  const hideLabels = useCookie(HIDE_LABELS_COOKIE, savedHideLabels);
  const [showLabels, setShowLabels] = useState(hideLabels !== "1");
  const [saved, setSaved] = useState(false);
  const [capped, setCapped] = useState(false);

  const total = sumChances(drafts);

  function update(id: string, change: Partial<OptionDraft>) {
    setDrafts(drafts.map((d) => (d.id === id ? { ...d, ...change } : d)));
    setSaved(false);
    setCapped(false);
  }

  /** Never lets the total pass 100%: another chance has to be lowered first. */
  function updateChance(id: string, value: string) {
    const room = round(100 - sumChances(drafts.filter((d) => d.id !== id)));
    const tooHigh = Number(value) > room;
    const chance = tooHigh ? String(room) : Number(value) < 0 ? "0" : value;
    update(id, { chance });
    setCapped(tooHigh);
  }

  function save(event: FormEvent) {
    event.preventDefault();
    writeCookie(SETTINGS_COOKIE, JSON.stringify(drafts.map(fromDraft)));
    writeCookie(HIDE_LABELS_COOKIE, showLabels ? "0" : "1");
    setSaved(true);
  }

  /** Puts every text, chance, limit, checkbox and count back to its default. */
  function resetAll() {
    if (
      !confirm(
        "Bütün mətnlər, tənzimləmələr və sayğaclar ilkin vəziyyətə qaytarılsın? Çıxmış uduşlar yenidən oyuna qayıdacaq.",
      )
    ) {
      return;
    }
    writeCookie(SETTINGS_COOKIE, "");
    writeCookie(HIDE_LABELS_COOKIE, "");
    writeCookie(WON_COOKIE, "");
    setDrafts(DEFAULT_OPTIONS.map(toDraft));
    setShowLabels(true);
    setSaved(false);
    setCapped(false);
  }

  return (
    <form onSubmit={save} className="w-full max-w-3xl">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <h1 className="text-3xl font-bold">Tənzimləmələr</h1>
        <Link
          href="/"
          className="py-2 underline underline-offset-4 hover:no-underline"
        >
          Çarxa qayıt
        </Link>
      </div>
      <p className="mt-2 max-w-prose">
        Limiti bitən və ya şansı 0% olan seçim çarxda görünmür.
      </p>

      <Checkbox
        label="Mətnləri çarxda göstər"
        checked={showLabels}
        onChange={(checked) => {
          setShowLabels(checked);
          setSaved(false);
        }}
      />

      {drafts.map((draft) => (
        <fieldset key={draft.id} className="mt-6 border-t border-muted/30 pt-5">
          <legend className="sr-only">{draft.label}</legend>
          <div className="grid grid-cols-[1fr_1fr_4rem] gap-4 sm:grid-cols-[1fr_7rem_7rem_4rem]">
            {draft.prizes ? (
              // The wheel shows the amounts below instead of this name.
              <p className="col-span-3 flex items-center gap-2 text-lg font-bold sm:col-span-1">
                <span
                  className="size-3.5 rounded-full"
                  style={{ background: COLORS[draft.id].background }}
                />
                {draft.label}
              </p>
            ) : (
              <Field
                className="col-span-3 sm:col-span-1"
                label="Mətn"
                swatch={COLORS[draft.id].background}
                required
                maxLength={MAX_LABEL}
                value={draft.label}
                onChange={(e) => update(draft.id, { label: e.target.value })}
              />
            )}
            <Field
              label="Şans (%)"
              type="number"
              required
              min={0}
              max={100}
              step="any"
              value={draft.chance}
              onChange={(e) => updateChance(draft.id, e.target.value)}
            />
            {!draft.prizes && (
              <>
                <Field
                  label="Limit"
                  type="number"
                  min={0}
                  max={99999}
                  placeholder="Limitsiz"
                  value={draft.limit}
                  onChange={(e) => update(draft.id, { limit: e.target.value })}
                />
                <WonCount count={won[draft.id]} />
              </>
            )}
          </div>

          <Checkbox
            label="Konfeti"
            checked={draft.confetti}
            onChange={(confetti) => update(draft.id, { confetti })}
          />

          {draft.prizes && (
            <PrizeRows
              prizes={draft.prizes}
              won={won}
              onChange={(prizes) => update(draft.id, { prizes })}
            />
          )}
        </fieldset>
      ))}

      <div className="mt-8 border-t border-muted/30 pt-4">
        <button
          type="button"
          onClick={resetAll}
          className="cursor-pointer py-2 underline underline-offset-4 hover:no-underline"
        >
          Hamısını sıfırla
        </button>
      </div>

      <div className="sticky bottom-0 mt-4 flex items-center justify-between gap-4 border-t border-muted/30 bg-page py-4">
        <p aria-live="polite" className="font-medium">
          {capped
            ? "Cəmi 100%-dən çox ola bilməz. Əvvəlcə başqa şansı azaldın."
            : total !== 100
              ? `Şansların cəmi ${total}%, ${round(100 - total)}% qalıb`
              : saved
                ? "Yadda saxlanıldı"
                : "Şansların cəmi 100%"}
        </p>
        <button
          type="submit"
          disabled={total !== 100}
          className="shrink-0 cursor-pointer rounded-xl bg-cyan px-6 py-3 font-bold text-page hover:bg-foreground disabled:cursor-default disabled:opacity-60"
        >
          Yadda saxla
        </button>
      </div>
    </form>
  );
}

function Checkbox({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="mt-3 flex w-fit cursor-pointer items-center gap-3 py-2">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="size-5 accent-cyan"
      />
      {label}
    </label>
  );
}

function PrizeRows({
  prizes,
  won,
  onChange,
}: {
  prizes: PrizeDraft[];
  won: Record<string, number>;
  onChange: (prizes: PrizeDraft[]) => void;
}) {
  function update(id: string, change: Partial<PrizeDraft>) {
    onChange(prizes.map((p) => (p.id === id ? { ...p, ...change } : p)));
  }

  function add() {
    const id = Math.random().toString(36).slice(2, 8);
    onChange([...prizes, { id, label: "", limit: "1" }]);
  }

  return (
    <div className="mt-5 flex flex-col gap-4 sm:pl-8">
      {prizes.map((prize) => (
        <div
          key={prize.id}
          className="grid grid-cols-[1fr_4.5rem_3rem_auto] gap-3 sm:grid-cols-[1fr_7rem_4rem_auto] sm:gap-4"
        >
          <Field
            label="Məbləğ"
            required
            maxLength={MAX_PRIZE_LABEL}
            value={prize.label}
            onChange={(e) => update(prize.id, { label: e.target.value })}
          />
          <Field
            label="Limit"
            type="number"
            required
            min={0}
            max={99999}
            value={prize.limit}
            onChange={(e) => update(prize.id, { limit: e.target.value })}
          />
          <WonCount count={won[prize.id]} />
          <button
            type="button"
            aria-label={`Sil: ${prize.label}`}
            onClick={() => onChange(prizes.filter((p) => p.id !== prize.id))}
            className="h-11 cursor-pointer self-end px-1 underline underline-offset-4 hover:no-underline"
          >
            Sil
          </button>
        </div>
      ))}
      {prizes.length < MAX_PRIZES && (
        <button
          type="button"
          onClick={add}
          className="cursor-pointer self-start py-2 underline underline-offset-4 hover:no-underline"
        >
          Məbləğ əlavə et
        </button>
      )}
    </div>
  );
}

function Field({
  label,
  swatch,
  className = "",
  ...input
}: { label: string; swatch?: string } & ComponentProps<"input">) {
  return (
    <label className={`flex min-w-0 flex-col gap-1 ${className}`}>
      <span className="flex items-center gap-2 text-sm">
        {swatch && (
          <span
            className="size-3.5 rounded-full"
            style={{ background: swatch }}
          />
        )}
        {label}
      </span>
      <input
        {...input}
        className="h-11 w-full rounded-lg border border-muted bg-surface px-3 placeholder:text-muted"
      />
    </label>
  );
}

function WonCount({ count = 0 }: { count?: number }) {
  return (
    <p className="flex flex-col gap-1">
      <span className="text-sm">Çıxıb</span>
      <span className="flex h-11 items-center text-lg font-bold tabular-nums">
        {count}
      </span>
    </p>
  );
}
