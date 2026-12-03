"use client";

import Link from "next/link";
import { useState, type ComponentProps, type FormEvent } from "react";
import { ICON_NAMES, ICONS, OptionIcon } from "../option-icon";
import { useCookie, writeCookie } from "../use-cookie";
import {
  countLeft,
  DEFAULT_OPTIONS,
  HIDE_LABELS_COOKIE,
  MAX_OPTIONS,
  PALETTE,
  parseOptions,
  parseWon,
  SETTINGS_COOKIE,
  WON_COOKIE,
  type Option,
} from "../wheel";

// Browsers drop cookies over 4 KB, so text lengths are capped.
const MAX_LABEL = 24;

// The count stays as text while it's being typed.
type Draft = Omit<Option, "count"> & { count: string };

function toDraft(option: Option): Draft {
  return { ...option, count: String(option.count) };
}

function fromDraft(draft: Draft): Option {
  return { ...draft, label: draft.label.trim(), count: Number(draft.count) };
}

function newDraft(drafts: Draft[]): Draft {
  let number = 1;
  while (drafts.some((d) => d.label === `SLOT ${number}`)) number++;
  return {
    id: Math.random().toString(36).slice(2, 8),
    label: `SLOT ${number}`,
    icon: ICON_NAMES[drafts.length],
    count: "5",
    confetti: true,
  };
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
  /** The slot whose icon is being chosen. */
  const [choosing, setChoosing] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const left = drafts.map((draft) => countLeft(fromDraft(draft), won));
  const totalLeft = left.reduce((sum, n) => sum + n, 0);

  function change(next: Draft[]) {
    setDrafts(next);
    setSaved(false);
  }

  function update(id: string, changes: Partial<Draft>) {
    change(drafts.map((d) => (d.id === id ? { ...d, ...changes } : d)));
  }

  function save(event: FormEvent) {
    event.preventDefault();
    writeCookie(SETTINGS_COOKIE, JSON.stringify(drafts.map(fromDraft)));
    writeCookie(HIDE_LABELS_COOKIE, showLabels ? "0" : "1");
    setSaved(true);
  }

  /** Makes everything winnable again without touching the slots themselves. */
  function resetWon() {
    if (confirm("Çıxmış uduşlar yenidən oyuna qaytarılsın?")) {
      writeCookie(WON_COOKIE, "");
    }
  }

  /** Puts every slot, text, checkbox and count back to its default. */
  function resetAll() {
    if (
      !confirm(
        "Bütün slotlar, mətnlər və sayğaclar ilkin vəziyyətə qaytarılsın? Əlavə etdiyiniz slotlar silinəcək.",
      )
    ) {
      return;
    }
    writeCookie(SETTINGS_COOKIE, "");
    writeCookie(HIDE_LABELS_COOKIE, "");
    writeCookie(WON_COOKIE, "");
    change(DEFAULT_OPTIONS.map(toDraft));
    setShowLabels(true);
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
        Say uduşun neçə dəfə çıxa biləcəyini göstərir. Şans qalan saylardan
        hesablanır. Sayı bitən slot çarxda görünmür.
      </p>

      <Checkbox
        label="Mətnləri çarxda göstər"
        checked={showLabels}
        onChange={(checked) => {
          setShowLabels(checked);
          setSaved(false);
        }}
      />

      {drafts.map((draft, i) => (
        <fieldset key={draft.id} className="mt-4 border-t border-muted/30 pt-4">
          <legend className="sr-only">{draft.label}</legend>
          <div className="grid grid-cols-[2.75rem_1fr_4rem_3rem] items-end gap-3 sm:grid-cols-[2.75rem_1fr_6rem_4rem_3rem] sm:gap-4">
            <button
              type="button"
              aria-label={`İkonu dəyiş: ${ICONS[draft.icon].name}`}
              aria-expanded={choosing === draft.id}
              onClick={() =>
                setChoosing(choosing === draft.id ? null : draft.id)
              }
              style={PALETTE[i]}
              className="grid size-11 cursor-pointer place-items-center rounded-full"
            >
              <OptionIcon icon={draft.icon} />
            </button>
            <Field
              className="col-span-3 sm:col-span-1"
              label="Mətn"
              required
              maxLength={MAX_LABEL}
              value={draft.label}
              onChange={(e) => update(draft.id, { label: e.target.value })}
            />
            <Field
              className="col-span-2 sm:col-span-1"
              label="Say"
              type="number"
              required
              min={0}
              max={99999}
              value={draft.count}
              onChange={(e) => update(draft.id, { count: e.target.value })}
            />
            <Info
              label="Şans"
              value={`${totalLeft ? Math.round((left[i] / totalLeft) * 1000) / 10 : 0}%`}
            />
            <Info label="Çıxıb" value={won[draft.id] ?? 0} />
          </div>

          {choosing === draft.id && (
            <div className="mt-3 flex flex-wrap gap-2">
              {ICON_NAMES.map((icon) => (
                <button
                  key={icon}
                  type="button"
                  title={ICONS[icon].name}
                  aria-label={ICONS[icon].name}
                  aria-pressed={icon === draft.icon}
                  onClick={() => {
                    update(draft.id, { icon });
                    setChoosing(null);
                  }}
                  className="grid size-11 cursor-pointer place-items-center rounded-lg bg-surface hover:bg-foreground hover:text-page aria-pressed:bg-accent aria-pressed:text-white"
                >
                  <OptionIcon icon={icon} />
                </button>
              ))}
            </div>
          )}

          <div className="mt-1 flex items-center justify-between">
            <Checkbox
              label="Konfeti"
              checked={draft.confetti}
              onChange={(confetti) => update(draft.id, { confetti })}
            />
            {drafts.length > 1 && (
              <button
                type="button"
                aria-label={`Sil: ${draft.label}`}
                onClick={() => change(drafts.filter((d) => d.id !== draft.id))}
                className="cursor-pointer py-2 underline underline-offset-4 hover:no-underline"
              >
                Sil
              </button>
            )}
          </div>
        </fieldset>
      ))}

      {drafts.length < MAX_OPTIONS && (
        <button
          type="button"
          onClick={() => change([...drafts, newDraft(drafts)])}
          className="mt-4 w-full cursor-pointer rounded-xl border-2 border-dashed border-muted py-3 font-bold hover:bg-surface"
        >
          Slot əlavə et
        </button>
      )}

      <div className="mt-8 flex flex-wrap gap-x-8 border-t border-muted/30 pt-4">
        <button
          type="button"
          onClick={resetWon}
          className="cursor-pointer py-2 underline underline-offset-4 hover:no-underline"
        >
          Çıxmış uduşları qaytar
        </button>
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
          {saved && "Yadda saxlanıldı"}
        </p>
        <button
          type="submit"
          className="shrink-0 cursor-pointer rounded-xl bg-accent px-6 py-3 font-bold text-white hover:bg-foreground hover:text-page"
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
    <label className="flex w-fit cursor-pointer items-center gap-3 py-2">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="size-5 accent-accent"
      />
      {label}
    </label>
  );
}

function Field({
  label,
  className = "",
  ...input
}: { label: string } & ComponentProps<"input">) {
  return (
    <label className={`flex min-w-0 flex-col gap-1 ${className}`}>
      <span className="text-sm">{label}</span>
      <input
        {...input}
        className="h-11 w-full rounded-lg border border-muted bg-surface px-3"
      />
    </label>
  );
}

function Info({ label, value }: { label: string; value: string | number }) {
  return (
    <p className="flex flex-col gap-1">
      <span className="text-sm">{label}</span>
      <span className="flex h-11 items-center font-bold tabular-nums">
        {value}
      </span>
    </p>
  );
}
