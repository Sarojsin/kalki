"use client";

import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import {
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Send,
} from "lucide-react";
import { SITE_CONTACT, SITE_NAME } from "@/lib/seo";
import { LOCAL_AREAS } from "@/lib/localAreas";

export default function Footer({
  whatsapp,
  telegram,
  phone,
  email,
  address,
  mapsUrl,
  facebookUrl,
  instagramUrl,
  radiusKm,
}: {
  whatsapp?: string | null;
  telegram?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  mapsUrl?: string | null;
  facebookUrl?: string | null;
  instagramUrl?: string | null;
  /** Live delivery radius from settings; the layout reads it once. */
  radiusKm: number;
}) {
  const t = useTranslations("footer");
  const chat = useTranslations("chat");
  const locale = useLocale();
  const year = new Date().getFullYear();

  // Admin-editable store profile wins; the constants are only a fallback.
  const contactPhone = phone || SITE_CONTACT.phone;
  const contactEmail = email || SITE_CONTACT.email;
  const contactAddress = address || SITE_CONTACT.addressLine;

  return (
    <footer className="mt-12 border-t border-gray-200 bg-gray-50">
      <div className="mx-auto grid max-w-[1188px] gap-8 px-4 py-10 sm:px-8 md:grid-cols-2 md:px-12 lg:grid-cols-4">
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
          <p className="mt-3 max-w-xs text-sm text-gray-500">
            {t("tagline", { radius: radiusKm })}
          </p>
          {(facebookUrl || instagramUrl) && (
            <div className="mt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-600">
                {t("followUs")}
              </p>
              <div className="flex flex-wrap items-center gap-3 text-sm">
                {facebookUrl && (
                  <a
                    href={facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-1 text-gray-600 hover:text-emerald-700"
                  >
                    Facebook
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                {instagramUrl && (
                  <a
                    href={instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-1 text-gray-600 hover:text-emerald-700"
                  >
                    Instagram
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          )}
        </div>

        <nav aria-label={t("pages")} className="text-sm">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-600">
            {t("pages")}
          </p>
          <ul className="space-y-1 text-gray-600">
            <li>
              <Link href="/about" className="inline-flex min-h-11 items-center hover:text-emerald-700">
                {t("about")}
              </Link>
            </li>
            <li>
              <Link href="/delivery" className="inline-flex min-h-11 items-center hover:text-emerald-700">
                {t("delivery")}
              </Link>
            </li>
            <li>
              {/* The <li> is the table cell here, so the anchor needs its own
                  height too - a 26px-wide "FAQ" was the only sub-44px link
                  left after the rest of the footer was fixed. */}
              <Link
                href="/faq"
                className="inline-flex min-h-11 min-w-11 items-center hover:text-emerald-700"
              >
                {t("faq")}
              </Link>
            </li>
            <li>
              <Link href="/contact" className="inline-flex min-h-11 items-center hover:text-emerald-700">
                {t("contact")}
              </Link>
            </li>
            <li>
              <Link href="/policies" className="inline-flex min-h-11 items-center hover:text-emerald-700">
                {t("policies")}
              </Link>
            </li>
            <li>
              <Link href="/developed" className="inline-flex min-h-11 items-center hover:text-emerald-700">
                {t("developer")}
              </Link>
            </li>
          </ul>
        </nav>

        <nav aria-label={t("areas")} className="text-sm">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-600">
            {t("areas")}
          </p>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-1 text-gray-600">
            {LOCAL_AREAS.map((area) => (
              <li key={area.slug}>
                <Link
                  href={`/grocery-delivery/${area.slug}`}
                  className="inline-flex min-h-11 items-center hover:text-emerald-700"
                >
                  {locale === "ne" ? area.name_ne : area.name_en}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="text-sm text-gray-600">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-600">
            {t("contact")}
          </p>
          <ul className="space-y-2">
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                {contactAddress}
                {mapsUrl && (
                  <>
                    {" "}
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-1 font-medium text-emerald-700 hover:text-emerald-800"
                    >
                      <Navigation className="h-3.5 w-3.5" />
                      {t("directions")}
                    </a>
                  </>
                )}
              </span>
            </li>
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4 shrink-0 text-emerald-600" />
              {contactPhone}
            </li>
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0 text-emerald-600" />
              <a
                href={`mailto:${contactEmail}`}
                className="inline-flex min-h-11 items-center break-all hover:text-emerald-700"
              >
                {contactEmail}
              </a>
            </li>
            {whatsapp && (
              <li className="flex items-center gap-2">
                <MessageCircle className="h-4 w-4 shrink-0 text-emerald-600" />
                <a
                  href={whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center hover:text-emerald-700"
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
                  className="inline-flex min-h-11 items-center hover:text-sky-700"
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
