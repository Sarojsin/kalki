"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export type CatalogView = "grid" | "list";

interface CatalogViewContextValue {
  view: CatalogView;
  setView: (view: CatalogView) => void;
  toggleView: () => void;
}

const STORAGE_KEY = "kalki_catalog_view_v1";
const CatalogViewContext = createContext<CatalogViewContextValue | undefined>(
  undefined
);

// `useSyncExternalStore` keeps the server render and first client render on
// "grid" (so hydration matches), then immediately picks up the saved choice.
// It also lets every collection on the page react to one shared preference.
const listeners = new Set<() => void>();
let memoryFallback: CatalogView = "grid";

function readStoredView(): CatalogView {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "list" ? "list" : "grid";
  } catch {
    return memoryFallback;
  }
}

function subscribe(onStoreChange: () => void) {
  listeners.add(onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    listeners.delete(onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

function getServerSnapshot(): CatalogView {
  return "grid";
}

/**
 * Shared by every vertical product collection. Keeping the preference here
 * means a customer who picks Quick list on the home page sees the same view on
 * search and category pages, and every collection on the current page updates
 * together.
 */
export function CatalogViewProvider({ children }: { children: ReactNode }) {
  const view = useSyncExternalStore(subscribe, readStoredView, getServerSnapshot);

  const setView = useCallback((next: CatalogView) => {
    memoryFallback = next;
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Storage disabled: the in-memory fallback still updates this page.
    }
    listeners.forEach((listener) => listener());
  }, []);

  const toggleView = useCallback(() => {
    setView(readStoredView() === "grid" ? "list" : "grid");
  }, [setView]);

  const value = useMemo(
    () => ({ view, setView, toggleView }),
    [setView, toggleView, view]
  );

  return (
    <CatalogViewContext.Provider value={value}>
      {children}
    </CatalogViewContext.Provider>
  );
}

export function useCatalogView() {
  const context = useContext(CatalogViewContext);
  if (!context) {
    throw new Error("useCatalogView must be used inside CatalogViewProvider");
  }
  return context;
}
