import { MessageCircle } from "lucide-react";

/**
 * Customer-side WhatsApp handoff on the order confirmation page.
 *
 * A plain anchor, not a script: nothing can be blocked by a popup blocker, the
 * same link opens the WhatsApp app on a phone, WhatsApp Web on a desktop and
 * the WhatsApp download page when neither is installed. The message is built on
 * the server from the stored order, so the customer cannot edit the totals.
 *
 * Nothing is sent automatically and nothing is recorded here: opening WhatsApp
 * proves nothing, so this component deliberately writes no state.
 */
export default function SendOrderToWhatsApp({
  href,
  label,
  hint,
  pressSend,
  unavailable,
}: {
  href: string | null;
  label: string;
  hint: string;
  pressSend: string;
  unavailable: string;
}) {
  if (!href) {
    return (
      <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        {unavailable}
      </div>
    );
  }

  return (
    <div className="mt-4 rounded-xl border border-gray-200 bg-white p-5">
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
      >
        <MessageCircle className="h-4 w-4" aria-hidden="true" />
        {label}
      </a>
      <p className="mt-2 text-xs text-gray-600">{hint}</p>
      <p className="mt-1 text-xs text-gray-500">{pressSend}</p>
    </div>
  );
}
