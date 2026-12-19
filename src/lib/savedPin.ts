"use client";

import { useSyncExternalStore } from "react";

/**
 * The customer's delivery pin, remembered across pages.
 *
 * Someone who checks "do we deliver to you?" on the home page should not have to
 * drop the same pin again at checkout. The pin is pure location data - no name,
 * phone or order details - so it is safe to keep on the device, and it is read
 * through `useSyncExternalStore` so the cart, the checker and checkout all see
 * the same value without a page reload.
 */
export interface SavedPin {
  lat: number;
  lng: number;
}

const STORAGE_KEY = "kalki_delivery_pin_v1";

const listeners = new Set<() => void>();
// `undefined` means "not read yet"; `null` means "read, nothing saved". Caching
// the read keeps getSnapshot referentially stable, which the hook requires.
let cached: SavedPin | null | undefined;

function emit() {
  for (const listener of listeners) listener();
}

function read(): SavedPin | null {
  if (cached !== undefined) return cached;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      cached = null;
      return cached;
    }
    const parsed = JSON.parse(raw) as Partial<SavedPin>;
    const lat = Number(parsed.lat);
    const lng = Number(parsed.lng);
    cached =
      Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
  } catch {
    cached = null;
  }
  return cached ?? null;
}

export function savePin(lat: number, lng: number) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
  // Writing the same pin again (the map reports its starting position on mount)
  // must not wake every subscriber with a new object identity.
  if (cached && cached.lat === lat && cached.lng === lng) return;
  cached = { lat, lng };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cached));
  } catch {
    // Storage disabled: the pin still works for this page via the cache.
  }
  emit();
}

export function clearPin() {
  cached = null;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore: nothing was stored.
  }
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab can change the pin while this one is open.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    cached = undefined;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** The saved pin, or null. Renders null on the server and first client paint. */
export function useSavedPin(): SavedPin | null {
  return useSyncExternalStore(
    subscribe,
    read,
    () => null
  );
}
