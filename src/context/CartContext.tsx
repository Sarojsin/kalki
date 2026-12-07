"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export interface CartItem {
  productId: string;
  name_en: string;
  name_ne: string;
  unit: string;
  price: number;
  imageUrl?: string;
  qty: number;
  lineTotal: number;
}

export type CartInput = Omit<CartItem, "lineTotal" | "qty"> & { qty?: number };

interface CartContextType {
  items: CartItem[];
  hydrated: boolean;
  addItem: (item: CartInput) => void;
  removeItem: (productId: string) => void;
  updateQty: (productId: string, qty: number) => void;
  clear: () => void;
  itemsTotal: number;
  itemCount: number;
}

const STORAGE_KEY = "kalki_cart_v1";
const MAX_QTY = 99;

const CartContext = createContext<CartContextType | undefined>(undefined);

function normalise(items: unknown): CartItem[] {
  if (!Array.isArray(items)) return [];
  return items
    .filter((item): item is CartItem => {
      if (!item || typeof item !== "object") return false;
      const candidate = item as Partial<CartItem>;
      return (
        typeof candidate.productId === "string" &&
        typeof candidate.price === "number" &&
        typeof candidate.qty === "number" &&
        candidate.qty > 0
      );
    })
    .map((item) => ({
      ...item,
      qty: Math.min(MAX_QTY, Math.max(1, Math.floor(item.qty))),
      lineTotal: item.price * Math.min(MAX_QTY, Math.max(1, Math.floor(item.qty))),
    }));
}

function readStorage(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? normalise(JSON.parse(raw)) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  // Load once on mount so server-rendered markup and the first client render
  // match (empty cart), then hydrate from localStorage.
  useEffect(() => {
    setItems(readStorage());
    setHydrated(true);
  }, []);

  // Persist only after hydration. This effect runs in the same commit as the
  // load above, so it must key off the `hydrated` state rather than a ref:
  // on the first commit `items` is still [], and writing that would wipe a
  // saved cart on every full page load.
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Storage full or disabled — the in-memory cart still works.
    }
  }, [items, hydrated]);

  // Keep multiple tabs in sync.
  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key !== STORAGE_KEY) return;
      setItems(readStorage());
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const addItem = useCallback((item: CartInput) => {
    const qty = Math.min(MAX_QTY, Math.max(1, item.qty ?? 1));
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === item.productId);
      if (existing) {
        const nextQty = Math.min(MAX_QTY, existing.qty + qty);
        return prev.map((i) =>
          i.productId === item.productId
            ? { ...i, qty: nextQty, lineTotal: i.price * nextQty }
            : i
        );
      }
      return [
        ...prev,
        { ...item, qty, lineTotal: item.price * qty },
      ];
    });
  }, []);

  const removeItem = useCallback((productId: string) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const updateQty = useCallback((productId: string, qty: number) => {
    if (qty <= 0) {
      setItems((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    const nextQty = Math.min(MAX_QTY, Math.floor(qty));
    setItems((prev) =>
      prev.map((i) =>
        i.productId === productId
          ? { ...i, qty: nextQty, lineTotal: i.price * nextQty }
          : i
      )
    );
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const itemsTotal = useMemo(
    () => items.reduce((sum, i) => sum + i.lineTotal, 0),
    [items]
  );
  const itemCount = useMemo(
    () => items.reduce((sum, i) => sum + i.qty, 0),
    [items]
  );

  const value = useMemo(
    () => ({
      items,
      hydrated,
      addItem,
      removeItem,
      updateQty,
      clear,
      itemsTotal,
      itemCount,
    }),
    [items, hydrated, addItem, removeItem, updateQty, clear, itemsTotal, itemCount]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
