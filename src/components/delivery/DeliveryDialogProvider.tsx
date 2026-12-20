"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useTranslations } from "next-intl";
import { MapPin, X } from "lucide-react";
import DeliveryCheck from "@/components/delivery/DeliveryCheck";
import { refreshConfig } from "@/hooks/useDeliveryQuote";

interface DeliveryDialogValue {
  /** Open the "Do we deliver to you?" dialog. */
  open: () => void;
}

const DeliveryDialogContext = createContext<DeliveryDialogValue | null>(null);

/**
 * One dialog instance per page.
 *
 * The header button, the product-page row and the cart row all open this same
 * dialog. A centred modal on desktop becomes a bottom sheet on a phone, where
 * a 380px popover around a draggable map would be unusable.
 *
 * Accessibility: `role="dialog"` + `aria-modal`, Escape closes, the backdrop
 * closes, body scroll is locked while open, and focus moves to the close
 * button then back to the opener on close.
 */
export function DeliveryDialogProvider({ children }: { children: ReactNode }) {
  const t = useTranslations("deliveryCheck");
  const [isOpen, setIsOpen] = useState(false);
  const openerRef = useRef<HTMLElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  const open = useCallback(() => {
    openerRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    // Refresh the radius/fee while opening: the owner may have edited pricing
    // since this tab loaded.
    void refreshConfig();
    setIsOpen(true);
  }, []);

  const close = useCallback(() => setIsOpen(false), []);

  // The owner may change the radius, fees or hours in another tab while a
  // customer has the storefront open. Re-read the live config whenever this
  // tab becomes visible again so the header badge, cart row and dialog reflect
  // it without a reload.
  useEffect(() => {
    function refreshIfVisible() {
      if (document.visibilityState === "visible") void refreshConfig();
    }
    window.addEventListener("focus", refreshIfVisible);
    document.addEventListener("visibilitychange", refreshIfVisible);
    return () => {
      window.removeEventListener("focus", refreshIfVisible);
      document.removeEventListener("visibilitychange", refreshIfVisible);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") close();
      if (event.key !== "Tab") return;
      // Simple focus trap: keep Tab inside the panel while it is open.
      const panel = closeRef.current?.closest("[role='dialog']");
      if (!panel) return;
      const focusable = panel.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length === 0) return;
      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    closeRef.current?.focus();

    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKeyDown);
      // Return focus to whatever opened the dialog.
      openerRef.current?.focus();
    };
  }, [isOpen, close]);

  const value = useMemo(() => ({ open }), [open]);

  return (
    <DeliveryDialogContext.Provider value={value}>
      {children}

      {isOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) close();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delivery-dialog-title"
            className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white shadow-xl sm:max-w-md sm:rounded-2xl"
          >
            <div className="sticky top-0 flex items-center justify-between gap-2 border-b border-gray-100 bg-white px-4 py-3">
              <h2
                id="delivery-dialog-title"
                className="flex items-center gap-2 text-base font-bold text-gray-900"
              >
                <MapPin className="h-4 w-4 shrink-0 text-emerald-600" />
                {t("title")}
              </h2>
              <button
                ref={closeRef}
                type="button"
                onClick={close}
                aria-label={t("close")}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="px-4 py-4">
              <DeliveryCheck />
            </div>
          </div>
        </div>
      )}
    </DeliveryDialogContext.Provider>
  );
}

export function useDeliveryDialog(): DeliveryDialogValue {
  const value = useContext(DeliveryDialogContext);
  if (!value) {
    throw new Error(
      "useDeliveryDialog must be used inside <DeliveryDialogProvider>"
    );
  }
  return value;
}
