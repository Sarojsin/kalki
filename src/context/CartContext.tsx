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

export type CartItemKind = "product" | "sale";

export interface CartItem {
  productId: string;
  /** Sale products come from their own collection; missing means "product". */
  kind?: CartItemKind;
  name_en: string;
  name_ne: string;
  unit: string;
  price: number;
  /** Old price for a sale item, shown struck through in the cart. */
  originalPrice?: number;
  /** ISO timestamp when the sale ends (sale items only). */
  saleEndsAt?: string;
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
  /** Number of sale items dropped on the last sync because the sale ended. */
  saleNotice: number;
  dismissSaleNotice: () => void;
}

const STORAGE_KEY = "kalki_cart_v1";
const MAX_QTY = 99;

const CartContext = createContext<CartContextType | undefined>(undefined);

export function cartItemKind(item: { kind?: CartItemKind }): CartItemKind {
  return item.kind === "sale" ? "sale" : "product";
}

function sameLine(
  a: { productId: string; kind?: CartItemKind },
  b: { productId: string; kind?: CartItemKind }
): boolean {
  return a.productId === b.productId && cartItemKind(a) === cartItemKind(b);
}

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
    .map((item) => {
      const qty = Math.min(MAX_QTY, Math.max(1, Math.floor(item.qty)));
      return {
        ...item,
        qty,
        lineTotal: item.price * qty,
      };
    });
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

interface LiveSale {
  id: string;
  salePrice: number;
  endsAt: string;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [saleNotice, setSaleNotice] = useState(0);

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
      // Storage full or disabled - the in-memory cart still works.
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

  // Sale items can end while they sit in a saved cart. When the store config
  // arrives, drop ended sales (with a notice) and refresh a changed price. The
  // server re-checks everything at checkout, so this is only about the display.
  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;
    const hasSale = items.some((item) => cartItemKind(item) === "sale");
    if (!hasSale) return;

    (async () => {
      try {
        const response = await fetch("/api/store-config");
        if (!response.ok) return;
        const data = (await response.json()) as { sales?: LiveSale[] };
        if (cancelled || !Array.isArray(data.sales)) return;
        const live = new Map(data.sales.map((sale) => [sale.id, sale]));
        const now = Date.now();
        const next: CartItem[] = [];
        let removed = 0;
        let changed = false;

        for (const item of items) {
          if (cartItemKind(item) !== "sale") {
            next.push(item);
            continue;
          }
          const sale = live.get(item.productId);
          const endsAt = sale ? Date.parse(sale.endsAt) : NaN;
          if (!sale || !Number.isFinite(endsAt) || endsAt <= now) {
            removed += 1;
            changed = true;
            continue;
          }
          const price = Math.max(0, Math.round(sale.salePrice));
          if (price !== item.price) {
            changed = true;
            next.push({ ...item, price, lineTotal: price * item.qty });
          } else {
            next.push(item);
          }
        }

        if (cancelled) return;
        if (changed) setItems(next);
        if (removed > 0) setSaleNotice(removed);
      } catch {
        // Offline or the config endpoint is down; checkout still validates.
      }
    })();

    return () => {
      cancelled = true;
    };
    // Only the first hydrated cart matters for the sync; re-running on every
    // quantity change would refetch the config on each tap.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  const addItem = useCallback((item: CartInput) => {
    const qty = Math.min(MAX_QTY, Math.max(1, item.qty ?? 1));
    const kind = cartItemKind(item);
    setItems((prev) => {
      const existing = prev.find((i) => sameLine(i, { productId: item.productId, kind }));
      if (existing) {
        const nextQty = Math.min(MAX_QTY, existing.qty + qty);
        return prev.map((i) =>
          sameLine(i, { productId: item.productId, kind })
            ? { ...i, qty: nextQty, lineTotal: i.price * nextQty }
            : i
        );
      }
      return [
        ...prev,
        { ...item, kind, qty, lineTotal: item.price * qty },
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
  const dismissSaleNotice = useCallback(() => setSaleNotice(0), []);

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
      saleNotice,
      dismissSaleNotice,
    }),
    [
      items,
      hydrated,
      addItem,
      removeItem,
      updateQty,
      clear,
      itemsTotal,
      itemCount,
      saleNotice,
      dismissSaleNotice,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
