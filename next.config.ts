import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const isProduction = process.env.NODE_ENV === "production";

/**
 * Baseline Content-Security-Policy.
 *
 * `'unsafe-inline'` is still required because every page embeds inline JSON-LD
 * and Next.js injects inline bootstrap scripts; moving to a nonce + strict
 * policy means threading a nonce into every JSON-LD block first. Even so this
 * policy blocks third-party scripts, framing, plugins and exfiltration to
 * unknown origins.
 *
 * Allowed external origins, each for a concrete feature:
 *   - res.cloudinary.com / api.cloudinary.com: product, promotion and payment
 *     images, and the signed direct upload from the admin
 *   - unpkg.com: Leaflet marker icons
 *   - *.tile.openstreetmap.org: the checkout delivery map
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isProduction ? "" : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://res.cloudinary.com https://unpkg.com https://*.tile.openstreetmap.org",
  "font-src 'self' data:",
  "connect-src 'self' https://api.cloudinary.com https://res.cloudinary.com",
  "media-src 'self' https://res.cloudinary.com",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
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
    if (isProduction) {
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
