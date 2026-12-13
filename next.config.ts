import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(self)",
  },
];

const nextConfig: NextConfig = {
  // Emit a self-contained server bundle for Docker/App Service (see Dockerfile).
  output: "standalone",
  // Allow Cloudflare quick-tunnel hostnames to load dev assets / HMR.
  allowedDevOrigins: ["*.trycloudflare.com"],
  // Store coordinates are public (they render on the delivery map).
  env: {
    STORE_LAT: process.env.STORE_LAT,
    STORE_LNG: process.env.STORE_LNG,
  },
  reactCompiler: true,
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    const base = [...securityHeaders];
    if (process.env.NODE_ENV === "production") {
      base.push({
        key: "Strict-Transport-Security",
        value: "max-age=31536000; includeSubDomains",
      });
    }

    const azureHost = ".*\\.azurewebsites\\.net";

    return [
      {
        // Staging hostname: keep search engines away so the preview never
        // competes with kalkistore.com.np as duplicate content.
        source: "/:path*",
        has: [{ type: "host", value: azureHost }],
        headers: base.concat({
          key: "X-Robots-Tag",
          value: "noindex, nofollow",
        }),
      },
      {
        source: "/:path*",
        missing: [{ type: "host", value: azureHost }],
        headers: base,
      },
    ];
  },
};

export default withNextIntl(nextConfig);
