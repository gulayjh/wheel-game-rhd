"use client";

import { useSyncExternalStore } from "react";

const CHANGE_EVENT = "cookie-change";
const ONE_YEAR = 60 * 60 * 24 * 365;

export function readCookie(name: string) {
  const entry = document.cookie
    .split("; ")
    .find((cookie) => cookie.startsWith(`${name}=`));
  return entry ? decodeURIComponent(entry.slice(name.length + 1)) : "";
}

export function writeCookie(name: string, value: string) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  // Picks up changes made in another tab.
  window.addEventListener("focus", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("focus", onChange);
  };
}

/** The cookie's live value. `initial` is what the server read for this request. */
export function useCookie(name: string, initial: string) {
  return useSyncExternalStore(
    subscribe,
    () => readCookie(name),
    () => initial,
  );
}
