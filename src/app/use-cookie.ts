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
  // Cookies don't announce changes to other tabs, but a new stored value does.
  localStorage.setItem(CHANGE_EVENT, String(Math.random()));
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  // Picks up changes made in another tab.
  window.addEventListener("storage", onChange);
  window.addEventListener("focus", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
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
