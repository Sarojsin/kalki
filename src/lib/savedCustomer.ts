"use client";

import { useSyncExternalStore } from "react";

/**
 * The customer's delivery details, remembered across visits.
 *
 * Repeat customers were retyping their name, phone, address and delivery
 * instructions on every order. The pin was already remembered by
 * `savedPin.ts`; this extends the same idea to the rest of the form.
 *
 * Everything stays on the device - nothing here is sent to the server beyond
 * the order itself - and it is read through `useSyncExternalStore` so the
 * checkout form can seed its fields without a second render pass.
 */
export interface SavedCustomer {
  name: string;
  phone: string;
  address: string;
  note: string;
}

const STORAGE_KEY = "kalki_customer_v1";

// Mirrors the max lengths on the checkout inputs, so a hand-edited entry can
// never smuggle a value past the client-side limits.
const LIMITS: Record<keyof SavedCustomer, number> = {
  name: 80,
  phone: 30,
  address: 200,
  note: 500,
};

const listeners = new Set<() => void>();
// `undefined` means "not read yet"; `null` means "read, nothing saved". Caching
// the read keeps getSnapshot referentially stable, which the hook requires.
let cached: SavedCustomer | null | undefined;

function emit() {
  for (const listener of listeners) listener();
}

function text(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function normalise(value: SavedCustomer): SavedCustomer {
  return {
    name: text(value.name, LIMITS.name),
    phone: text(value.phone, LIMITS.phone),
    address: text(value.address, LIMITS.address),
    note: text(value.note, LIMITS.note),
  };
}

/** True when at least one field has something worth remembering. */
function hasContent(value: SavedCustomer) {
  return Boolean(value.name || value.phone || value.address || value.note);
}

/**
 * Parses a raw storage value. Exported and free of browser APIs so it can be
 * tested directly: corrupt JSON, wrong types and empty entries all yield null.
 */
export function parseSavedCustomer(raw: string | null): SavedCustomer | null {
  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return null;
  }
  const record = parsed as Record<string, unknown>;
  const value = normalise({
    name: text(record.name, LIMITS.name),
    phone: text(record.phone, LIMITS.phone),
    address: text(record.address, LIMITS.address),
    note: text(record.note, LIMITS.note),
  });
  return hasContent(value) ? value : null;
}

/** Serialises the known fields only, dropping anything else in the object. */
export function serialiseSavedCustomer(value: SavedCustomer): string {
  return JSON.stringify(normalise(value));
}

/** The saved details, or null. Safe to call during a server render. */
export function readSavedCustomer(): SavedCustomer | null {
  if (typeof window === "undefined") return null;
  if (cached !== undefined) return cached;
  try {
    cached = parseSavedCustomer(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    cached = null;
  }
  return cached;
}

export function saveCustomer(value: SavedCustomer) {
  if (typeof window === "undefined") return;
  const next = normalise(value);
  // Never leave an all-empty entry behind: an untouched form should not
  // create storage that the "Clear" link then has to remove.
  if (!hasContent(next)) {
    clearCustomer();
    return;
  }
  if (
    cached &&
    cached.name === next.name &&
    cached.phone === next.phone &&
    cached.address === next.address &&
    cached.note === next.note
  ) {
    return;
  }
  cached = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, serialiseSavedCustomer(next));
  } catch {
    // Storage disabled: the details still work for this page via the cache.
  }
  emit();
}

export function clearCustomer() {
  cached = null;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore: nothing was stored.
    }
  }
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab can change the details while this one is open.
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

/** The saved details, or null. Renders null on the server and first paint. */
export function useSavedCustomer(): SavedCustomer | null {
  return useSyncExternalStore(
    subscribe,
    readSavedCustomer,
    () => null
  );
}
