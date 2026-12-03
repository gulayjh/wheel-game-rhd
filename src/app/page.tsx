import { cookies } from "next/headers";
import { Suspense } from "react";
import { Backdrop } from "./backdrop";
import { HIDE_LABELS_COOKIE, SETTINGS_COOKIE, WON_COOKIE } from "./wheel";
import { WheelGame } from "./wheel-game";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center overflow-clip px-5 py-6">
      <Backdrop />
      <Suspense fallback={null}>
        <SavedGame />
      </Suspense>
      <footer className="pointer-events-none fixed inset-x-0 bottom-2 text-center text-xs text-muted">
        Rəqəmsal Həllər Departamenti
      </footer>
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
