"use client";

import { useEffect, useMemo, useState } from "react";
import { calculateDelivery, type DeliverySettings } from "@/lib/distance";
import { useSavedPin } from "@/lib/savedPin";

/** The slice of `/api/store-config` the delivery widgets need. */
export interface StoreConfig {
  store: { lat: number; lng: number };
  delivery: DeliverySettings;
}

// One fetch per page load, shared by the checker, the cart and checkout. The
// endpoint is dynamic but the payload only changes when the owner edits
// settings, so caching it for the session is safe.
let cache: StoreConfig | null = null;
let inflight: Promise<StoreConfig | null> | null = null;

function loadConfig(): Promise<StoreConfig | null> {
  if (cache) return Promise.resolve(cache);
  if (!inflight) {
    inflight = fetch("/api/store-config")
      .then((response) => (response.ok ? response.json() : null))
      .then((data: StoreConfig | null) => {
        cache = data ? { store: data.store, delivery: data.delivery } : null;
        inflight = null;
        return cache;
      })
      .catch(() => {
        inflight = null;
        return null;
      });
  }
  return inflight;
}

/** Store coordinates and delivery settings, or null while loading/failed. */
export function useStoreConfig(): StoreConfig | null {
  const [config, setConfig] = useState<StoreConfig | null>(cache);

  useEffect(() => {
    let alive = true;
    loadConfig().then((next) => {
      if (alive) setConfig(next);
    });
    return () => {
      alive = false;
    };
  }, []);

  return config;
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

  return { config, pin, quote };
}
