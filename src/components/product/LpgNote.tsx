import { Repeat } from "lucide-react";

/**
 * "Empty cylinder exchange" marker for LPG refills.
 *
 * Gas is sold as a cylinder swap, and a customer who only reads the price can
 * reasonably expect a brand new cylinder. The mark is deliberately small - it
 * is a reminder, not a warning - and the full sentence lives on the product
 * page and in the cart.
 *
 * Presentational only: the caller passes the already-translated text, so this
 * renders in server components (product page) and client ones (cards, cart).
 */
export function LpgBadge({
  label,
  title,
  className = "",
}: {
  label: string;
  title?: string;
  className?: string;
}) {
  return (
    <span
      title={title}
      className={`absolute bottom-1 left-1 inline-flex items-center gap-0.5 rounded-full bg-emerald-800/90 px-1.5 py-0.5 text-[9px] font-semibold leading-none text-white sm:bottom-1.5 sm:left-1.5 sm:text-[10px]${
        className ? ` ${className}` : ""
      }`}
    >
      <Repeat aria-hidden="true" className="h-2.5 w-2.5" />
      {label}
    </span>
  );
}

export function LpgInlineNote({ text }: { text: string }) {
  return (
    <p className="flex items-start gap-1.5 text-xs leading-relaxed text-emerald-800">
      <Repeat aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      <span>{text}</span>
    </p>
  );
}
