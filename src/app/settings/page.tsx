import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { HIDE_LABELS_COOKIE, SETTINGS_COOKIE, WON_COOKIE } from "../wheel";
import { SettingsForm } from "./settings-form";

export const metadata: Metadata = { title: "Tənzimləmələr" };

export default function SettingsPage() {
  return (
    <main className="flex flex-1 flex-col items-center px-5 pt-8">
      <Suspense fallback={null}>
        <SavedSettings />
      </Suspense>
    </main>
  );
}

async function SavedSettings() {
  const store = await cookies();
  return (
    <SettingsForm
      savedSettings={store.get(SETTINGS_COOKIE)?.value ?? ""}
      savedWon={store.get(WON_COOKIE)?.value ?? ""}
      savedHideLabels={store.get(HIDE_LABELS_COOKIE)?.value ?? ""}
    />
  );
}
