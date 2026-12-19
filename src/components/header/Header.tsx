"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Menu, X, ShoppingCart, Search, Home, Store } from "lucide-react";
import { useCart } from "@/context/CartContext";
import LanguageSwitcher from "./LanguageSwitcher";
import HeaderSearch from "./HeaderSearch";
import DeliveryStatusButton from "@/components/delivery/DeliveryStatusButton";

/** Phone-sized icon button: 44px hit area, the minimum comfortable tap target. */
const iconButton =
  "flex h-11 w-11 items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100";

export default function Header() {
  const t = useTranslations("nav");
  const { itemCount } = useCart();
  const [open, setOpen] = useState(false);

  // Lock the page behind the drawer: on a phone the list is long enough that a
  // stray scroll would move the shop underneath the menu.
  useEffect(() => {
    if (!open) return;

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white pt-[var(--safe-top)]">
      <div className="mx-auto flex max-w-[1188px] items-center justify-between gap-3 px-4 py-2 sm:px-8 md:px-12">
        <Link
          href="/"
          aria-label="Kalki Store"
          className="flex min-h-11 min-w-0 shrink items-center gap-2"
        >
          <Image
            src="/images/brand/logo.jpeg"
            alt=""
            width={32}
            height={32}
            className="h-8 w-8 shrink-0 rounded object-cover"
          />
          <span className="hidden truncate text-sm font-bold tracking-tight text-gray-900 sm:inline">
            Kalki Store
          </span>
        </Link>

        <HeaderSearch />

        <nav className="hidden items-center gap-1 md:flex">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-gray-700 hover:bg-gray-100"
          >
            {t("home")}
          </Link>
          <Link
            href="/search"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-gray-700 hover:bg-gray-100"
          >
            <Search className="h-4 w-4" />
            {t("shop")}
          </Link>
        </nav>

        <div className="flex shrink-0 items-center gap-1">
          {/* Desktop: full label, right before the language switcher. */}
          <div className="hidden lg:block">
            <DeliveryStatusButton variant="pill" />
          </div>
          {/* Tablet: the label does not fit beside the language pill at 768. */}
          <div className="hidden md:block lg:hidden">
            <DeliveryStatusButton variant="icon" />
          </div>

          <div className="hidden md:block">
            <LanguageSwitcher />
          </div>

          <Link href="/cart" className={`relative ${iconButton}`} aria-label={t("cart")}>
            <ShoppingCart className="h-5 w-5" />
            {itemCount > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-700 px-1 text-[11px] font-semibold text-white">
                {itemCount}
              </span>
            )}
          </Link>

          <button
            onClick={() => setOpen(true)}
            className={`${iconButton} md:hidden`}
            aria-label={t("openMenu")}
            aria-expanded={open}
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/50 md:hidden" onClick={() => setOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t("menu")}
            className="absolute inset-y-0 left-0 flex w-[85%] max-w-xs flex-col bg-white pt-[var(--safe-top)] pb-[var(--safe-bottom)]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
              <span className="text-lg font-bold">{t("menu")}</span>
              <button
                onClick={() => setOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-700"
                aria-label={t("closeMenu")}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-2 py-3">
              <Link
                href="/"
                onClick={() => setOpen(false)}
                className="flex min-h-12 items-center gap-3 rounded-lg px-3 text-sm font-medium text-gray-700 hover:bg-gray-100"
              >
                <Home className="h-4 w-4" /> {t("home")}
              </Link>
              <Link
                href="/search"
                onClick={() => setOpen(false)}
                className="flex min-h-12 items-center gap-3 rounded-lg px-3 text-sm font-medium text-gray-700 hover:bg-gray-100"
              >
                <Store className="h-4 w-4" /> {t("shop")}
              </Link>
              <Link
                href="/cart"
                onClick={() => setOpen(false)}
                className="flex min-h-12 items-center gap-3 rounded-lg px-3 text-sm font-medium text-gray-700 hover:bg-gray-100"
              >
                <ShoppingCart className="h-4 w-4" /> {t("cart")}
              </Link>
              {/* The header button is icon-only on a phone, so the drawer
                  carries the label - and closes itself before opening the
                  dialog, since two stacked modals would trap focus. */}
              <div onClick={() => setOpen(false)}>
                <DeliveryStatusButton variant="drawer" />
              </div>
            </nav>
            <div className="border-t border-gray-200 p-3">
              <LanguageSwitcher />
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
