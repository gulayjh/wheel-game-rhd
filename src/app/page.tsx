import { cookies } from "next/headers";
import { Suspense } from "react";
import { HIDE_LABELS_COOKIE, SETTINGS_COOKIE, WON_COOKIE } from "./wheel";
import { WheelGame } from "./wheel-game";

export default function Home() {
  return (
    <main className="wheel-page flex flex-1 flex-col items-center justify-center overflow-clip px-5 py-6">
      <Suspense fallback={null}>
        <SavedGame />
      </Suspense>
    </main>
  );
}

async function SavedGame() {
  const store = await cookies();
  return (
    <WheelGame
      savedSettings={store.get(SETTINGS_COOKIE)?.value ?? ""}
      savedWon={store.get(WON_COOKIE)?.value ?? ""}
      savedHideLabels={store.get(HIDE_LABELS_COOKIE)?.value ?? ""}
    />
  );
}
