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

/**
 * Canonical hostnames, derived from APP_URL (the same setting metadata and
 * canonical tags use). `headers()` is baked into the standalone build's route
 * manifest, so this is read when the image is built: changing APP_URL requires
 * a rebuild, not just a restart.
 *
 * The fallback is the production domain, so a build that forgot APP_URL still
 * keeps every preview host out of the index rather than leaking one in.
 */
const canonicalHosts: string[] = (() => {
  const raw =
    process.env.APP_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? "https://kalkistore.live";
  let hostname = "kalkistore.live";
  try {
    hostname = new URL(raw).hostname.toLowerCase();
  } catch {
    // Keep the production fallback if APP_URL is malformed.
  }
  const bare = hostname.replace(/^www\./, "");
  return [bare, `www.${bare}`];
})();

/** path-to-regexp treats these as literals, but escape the dots anyway. */
function escapeHost(host: string): string {
  return host.replace(/\./g, "\\.");
}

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
  async redirects() {
    const [apex, www] = canonicalHosts;
    if (!apex || !www) return [];

    // Keep one canonical URL: www goes straight to the apex over HTTPS.
    // Redirects run before headers/proxy, so admin and shop links share one
    // origin and the 308 is cached by browsers and search engines.
    return [
      {
        source: "/:path*",
        has: [{ type: "host" as const, value: escapeHost(www) }],
        destination: `https://${apex}/:path*`,
        permanent: true,
      },
    ];
  },
  async headers() {
    const base = [...securityHeaders];
    if (isProduction) {
      base.push({
        key: "Strict-Transport-Security",
        value: "max-age=31536000; includeSubDomains",
      });
    }

    return [
      {
        // Staging guard: every hostname that is not the canonical domain
        // (Azure's *.azurewebsites.net, Railway's *.up.railway.app, a LAN IP)
        // is a preview. Without this a test deploy or a platform migration is
        // indexed as duplicate content and competes with kalkistore.live.
        // Keyed on the request host rather than a list of platform names, so a
        // new host can never be forgotten.
        source: "/:path*",
        missing: canonicalHosts.map((host) => ({
          type: "host" as const,
          value: escapeHost(host),
        })),
        headers: base.concat({
          key: "X-Robots-Tag",
          value: "noindex, nofollow",
        }),
      },
      ...canonicalHosts.map((host) => ({
        source: "/:path*",
        has: [{ type: "host" as const, value: escapeHost(host) }],
        headers: base,
      })),
    ];
  },
};

export default withNextIntl(nextConfig);
