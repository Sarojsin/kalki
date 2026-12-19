"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { calculateDelivery, type DeliverySettings } from "@/lib/distance";
import { useSavedPin } from "@/lib/savedPin";

/** The slice of `/api/store-config` the delivery widgets need. */
export interface StoreConfig {
  store: { lat: number; lng: number };
  delivery: DeliverySettings;
}

// One shared store per page load: the header badge, the compact rows, the
// dialog and the cart all read the same config instead of each fetching it.
// The snapshot is cached so `useSyncExternalStore` gets a stable reference;
// `refreshConfig` refetches, so an owner changing delivery pricing in admin
// shows up the next time a customer opens the checker instead of after a
// reload.
let cached: StoreConfig | null | undefined;
let inflight: Promise<StoreConfig | null> | null = null;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function fetchConfig(): Promise<StoreConfig | null> {
  if (inflight) return inflight;
  inflight = fetch("/api/store-config", { cache: "no-store" })
    .then((response) => (response.ok ? response.json() : null))
    .then((data: StoreConfig | null) => {
      cached = data ? { store: data.store, delivery: data.delivery } : null;
      inflight = null;
      emit();
      return cached;
    })
    .catch(() => {
      inflight = null;
      if (cached === undefined) cached = null;
      emit();
      return cached ?? null;
    });
  return inflight;
}

/** Re-read the live delivery pricing from the server. */
export function refreshConfig(): Promise<StoreConfig | null> {
  return fetchConfig();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): StoreConfig | null {
  if (cached === undefined) {
    // First subscriber on the client: kick off the read. `cached` becomes null
    // until the response arrives, which is the same "still loading" state.
    cached = null;
    void fetchConfig();
  }
  return cached;
}

function getServerSnapshot(): StoreConfig | null {
  return null;
}

/** Store coordinates and delivery settings, or null while loading/failed. */
export function useStoreConfig(): StoreConfig | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/**
 * The delivery answer for the saved pin and the current basket.
 *
 * `quote` is null until both the config and a pin exist, so callers can hide
 * the fee rather than show a wrong one.
 */
export function useDeliveryQuote(itemsTotal: number) {
  const config = useStoreConfig();
  const pin = useSavedPin();

  const quote = useMemo(() => {
    if (!config || !pin) return null;
    return calculateDelivery(
      pin.lat,
      pin.lng,
      itemsTotal,
      config.delivery,
      config.store.lat,
      config.store.lng
    );
  }, [config, pin, itemsTotal]);

  const refresh = useCallback(() => {
    void refreshConfig();
  }, []);

  return { config, pin, quote, refresh };
}
