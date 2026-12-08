"use client";

import { useTranslations } from "next-intl";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { Mail, MapPin, MessageCircle, Phone, Send } from "lucide-react";
import { SITE_CONTACT, SITE_NAME } from "@/lib/seo";

export default function Footer({
  whatsapp,
  telegram,
}: {
  whatsapp?: string | null;
  telegram?: string | null;
}) {
  const t = useTranslations("footer");
  const chat = useTranslations("chat");
  const year = new Date().getFullYear();

  return (
    <footer className="mt-12 border-t border-gray-200 bg-gray-50">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-2">
            <Image
              src="/images/brand/logo.jpeg"
              alt=""
              width={32}
              height={32}
              className="h-8 w-8 rounded object-cover"
            />
            <span className="text-sm font-bold tracking-tight text-gray-900">
              {SITE_NAME}
            </span>
          </div>
          <p className="mt-3 max-w-xs text-sm text-gray-500">{t("tagline")}</p>
        </div>

        <nav aria-label={t("pages")} className="text-sm">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-400">
            {t("pages")}
          </p>
          <ul className="space-y-2 text-gray-600">
            <li>
              <Link href="/about" className="hover:text-emerald-700">
                {t("about")}
              </Link>
            </li>
            <li>
              <Link href="/delivery" className="hover:text-emerald-700">
                {t("delivery")}
              </Link>
            </li>
            <li>
              <Link href="/faq" className="hover:text-emerald-700">
                {t("faq")}
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-emerald-700">
                {t("contact")}
              </Link>
            </li>
            <li>
              <Link href="/policies" className="hover:text-emerald-700">
                {t("policies")}
              </Link>
            </li>
          </ul>
        </nav>

        <div className="text-sm text-gray-600">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-400">
            {t("contact")}
          </p>
          <ul className="space-y-2">
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              {SITE_CONTACT.addressLine}
            </li>
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4 shrink-0 text-emerald-600" />
              {SITE_CONTACT.phone}
            </li>
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0 text-emerald-600" />
              {SITE_CONTACT.email}
            </li>
            {whatsapp && (
              <li className="flex items-center gap-2">
                <MessageCircle className="h-4 w-4 shrink-0 text-emerald-600" />
                <a
                  href={whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-emerald-700"
                >
                  {chat("whatsapp")}
                </a>
              </li>
            )}
            {telegram && (
              <li className="flex items-center gap-2">
                <Send className="h-4 w-4 shrink-0 text-sky-600" />
                <a
                  href={telegram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-sky-700"
                >
                  {chat("telegram")}
                </a>
              </li>
            )}
          </ul>
        </div>
      </div>

      <div className="border-t border-gray-200 py-4 text-center text-xs text-gray-500">
        © {year} {SITE_NAME}. {t("rights")}
      </div>
    </footer>
  );
}
