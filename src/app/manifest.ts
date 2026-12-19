import type { MetadataRoute } from "next";

/**
 * Installable-app metadata.
 *
 * A grocery shop is a repeat purchase: an icon on the home screen is a direct
 * re-order path that skips the browser and the search engine. Icons are the
 * same artwork as the site favicon so the install prompt matches the brand.
 *
 * The description deliberately avoids a distance: this file is generated at
 * build time, and a radius quoted here would go stale the moment the owner
 * changes the delivery settings.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kalki Store — Fresh Grocery Delivery",
    short_name: "Kalki Store",
    description:
      "Fresh groceries, household and personal care delivered from our shop in Machhegaun, Kathmandu.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ecfdf5",
    theme_color: "#ffffff",
    lang: "en",
    dir: "ltr",
    categories: ["shopping", "food"],
    icons: [
      { src: "/images/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/images/brand/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/images/brand/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
