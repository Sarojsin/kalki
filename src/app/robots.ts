import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { SITE_URL } from "@/lib/seo";

// APP_URL is a runtime app setting, so this must not be baked at build time.
export const dynamic = "force-dynamic";

/**
 * Any host that is not the canonical domain is a preview (Azure's
 * *.azurewebsites.net, Railway's *.up.railway.app, a LAN IP in development).
 * Comparing against the request host instead of a list of platform names means
 * moving hosts can never silently make a preview crawlable.
 */
function isCanonicalHost(host: string): boolean {
  const bare = new URL(SITE_URL).hostname.toLowerCase().replace(/^www\./, "");
  const request = host.toLowerCase().split(":")[0] ?? "";
  return request === bare || request === `www.${bare}`;
}

export default async function robots(): Promise<MetadataRoute.Robots> {
  // No host header (direct render) falls back to the configured host.
  const requestHost = (await headers()).get("host") ?? new URL(SITE_URL).hostname;
  const isStagingHost = !isCanonicalHost(requestHost);

  if (isStagingHost) {
    return {
      rules: [{ userAgent: "*", disallow: "/" }],
    };
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/api/",
          "/cart",
          "/checkout",
          "/order/",
          "/pay/",
          "/ne/admin",
          "/ne/cart",
          "/ne/checkout",
          "/ne/order/",
          "/ne/pay/",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
