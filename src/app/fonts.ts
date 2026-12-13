import { Mukta, Noto_Sans_Devanagari } from "next/font/google";

/**
 * Fonts are self-hosted through next/font instead of a render-blocking
 * `@import` from fonts.googleapis.com: the CSS is inlined, the files are served
 * from our own origin, and no connection to Google is needed at runtime.
 */
export const mukta = Mukta({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mukta",
  display: "swap",
});

export const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-devanagari",
  display: "swap",
});

/** Class names that define the font CSS variables on <html>. */
export const fontClasses = `${mukta.variable} ${notoDevanagari.variable}`;
