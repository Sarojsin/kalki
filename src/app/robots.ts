import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

// APP_URL is a runtime app setting, so this must not be baked at build time.
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  // While the site runs on the free Azure hostname it is a staging preview:
  // let crawlers in and Google would index a duplicate of kalkistore.com.np.
  const isStagingHost = /\.azurewebsites\.net$/i.test(new URL(SITE_URL).hostname);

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
