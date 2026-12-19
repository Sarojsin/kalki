import { getTranslations } from "next-intl/server";
import { MessageCircle, Send } from "lucide-react";
import { telegramHref, whatsappHref } from "@/lib/chatLinks";

/**
 * Direct WhatsApp / Telegram buttons. Renders nothing when neither contact is
 * configured, so pages can include it unconditionally.
 */
export default async function ChatLinks({
  whatsapp,
  telegram,
  compact = false,
}: {
  whatsapp?: string | null;
  telegram?: string | null;
  compact?: boolean;
}) {
  const wa = whatsappHref(whatsapp);
  const tg = telegramHref(telegram);
  if (!wa && !tg) return null;

  const t = await getTranslations("chat");

  return (
    <div
      className={
        compact
          ? ""
          : "rounded-xl border border-emerald-100 bg-emerald-50/60 p-4"
      }
    >
      {!compact && (
        <>
          <p className="text-sm font-semibold text-gray-900">{t("heading")}</p>
          <p className="mt-0.5 text-xs text-gray-600">{t("hint")}</p>
        </>
      )}
      <div className={compact ? "flex flex-wrap gap-2" : "mt-3 flex flex-wrap gap-2"}>
        {wa && (
          <a
            href={wa}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-[#25D366] px-3 text-xs font-semibold text-white hover:bg-[#1ebe5b]"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            {t("whatsapp")}
          </a>
        )}
        {tg && (
          <a
            href={tg}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-[#229ED9] px-3 text-xs font-semibold text-white hover:bg-[#1d8cbe]"
          >
            <Send className="h-3.5 w-3.5" />
            {t("telegram")}
          </a>
        )}
      </div>
    </div>
  );
}
