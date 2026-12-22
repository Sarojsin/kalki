import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  AtSign,
  Briefcase,
  Camera,
  Code2,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";
import JsonLd from "@/components/seo/JsonLd";
import {
  absoluteUrl,
  localePath,
  openGraphFor,
  pageAlternates,
  personJsonLd,
  twitterFor,
} from "@/lib/seo";
import { getDeveloperProfile } from "@/lib/settings";

export const dynamic = "force-dynamic";

const PATH = "/developed";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "developed" });
  const title = t("title");
  const description = t("metaDescription");
  return {
    title,
    description,
    alternates: pageAlternates(locale, PATH),
    openGraph: openGraphFor({ title, description, locale, path: PATH }),
    twitter: twitterFor({ title, description }),
  };
}

export default async function DevelopedPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const isNe = locale === "ne";
  const [t, profile] = await Promise.all([
    getTranslations("developed"),
    getDeveloperProfile().catch(() => null),
  ]);

  const name = profile?.name ?? "";
  const role = profile?.role ?? "";
  const bio = (isNe && profile?.bio_ne ? profile.bio_ne : profile?.bio) ?? "";
  const location = profile?.location ?? "";
  const photoUrl = profile?.photoUrl ?? "";

  const socials = [
    { key: "website", label: t("website"), url: profile?.website, Icon: Globe },
    { key: "github", label: "GitHub", url: profile?.github, Icon: Code2 },
    { key: "linkedin", label: "LinkedIn", url: profile?.linkedin, Icon: Briefcase },
    { key: "facebook", label: "Facebook", url: profile?.facebook, Icon: AtSign },
    { key: "instagram", label: "Instagram", url: profile?.instagram, Icon: Camera },
  ].filter((entry) => Boolean(entry.url));

  const socialUrls = socials.map((entry) => entry.url as string);
  const hasAnything =
    Boolean(name || role || bio || location || photoUrl || profile?.email || profile?.phone) ||
    socials.length > 0;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      {name && (
        <JsonLd
          data={personJsonLd(
            {
              name,
              role,
              bio,
              photoUrl,
              location,
              email: profile?.email,
              website: profile?.website,
              socials: socialUrls,
            },
            absoluteUrl(localePath(locale, PATH))
          )}
        />
      )}

      <h1 className="text-3xl font-bold text-gray-900">{t("title")}</h1>
      <p className="mt-2 text-sm text-gray-600">{t("intro")}</p>

      {hasAnything ? (
        <section className="mt-6 rounded-xl border border-gray-200 bg-white p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            {photoUrl && (
              // Cloudinary URLs are not in next.config images.remotePatterns,
              // so this stays a plain img like the admin preview.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photoUrl}
                alt={name || t("title")}
                className="h-24 w-24 shrink-0 rounded-full border border-gray-200 object-cover"
              />
            )}
            <div className="min-w-0">
              {name && (
                <h2 className="text-xl font-bold text-gray-900">{name}</h2>
              )}
              {role && (
                <p className="mt-0.5 text-sm font-medium text-emerald-700">
                  {role}
                </p>
              )}
              {location && (
                <p className="mt-1 flex items-center gap-1 text-sm text-gray-500">
                  <MapPin className="h-4 w-4 shrink-0" />
                  {location}
                </p>
              )}
            </div>
          </div>

          {bio && (
            <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-gray-600">
              {bio}
            </p>
          )}

          {(profile?.email || profile?.phone) && (
            <div className="mt-5 flex flex-wrap gap-2">
              {profile.email && (
                <a
                  href={`mailto:${profile.email}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-emerald-200 px-3 text-sm text-emerald-700 hover:bg-emerald-50"
                >
                  <Mail className="h-4 w-4" />
                  {profile.email}
                </a>
              )}
              {profile.phone && (
                <a
                  href={`tel:${profile.phone}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-emerald-200 px-3 text-sm text-emerald-700 hover:bg-emerald-50"
                >
                  <Phone className="h-4 w-4" />
                  {profile.phone}
                </a>
              )}
            </div>
          )}

          {socials.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {socials.map(({ key, label, url, Icon }) => (
                <a
                  key={key}
                  href={url as string}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-gray-200 px-3 text-sm text-gray-700 hover:border-emerald-300 hover:text-emerald-700"
                >
                  <Icon className="h-4 w-4" />
                  {label}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ))}
            </div>
          )}
        </section>
      ) : (
        <p className="mt-6 rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">
          {t("empty")}
        </p>
      )}
    </div>
  );
}
