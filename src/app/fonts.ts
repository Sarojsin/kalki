import { Mukta, Noto_Sans_Devanagari } from "next/font/google";

/**
 * Fonts are self-hosted through next/font instead of a render-blocking
 * `@import` from fonts.googleapis.com: the CSS is inlined, the files are served
 * from our own origin, and no connection to Google is needed at runtime.
 *
 * Only two weights are used across the shop (regular body copy and one bold
 * heading weight). Extra weights mean extra ~60 KB woff2 downloads before the
 * first paint on a phone, so the set is deliberately narrow.
 */
export const mukta = Mukta({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-mukta",
  display: "swap",
});

/**
 * Mukta already covers Devanagari, so Noto is a fallback for glyphs Mukta
 * lacks. It is the single largest font file in the bundle (a variable font, so
 * one ~118 KB download serves every weight), which is why it is not preloaded
 * and is only bound to the page on the Nepali locale.
 */
export const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "600", "700"],
  variable: "--font-noto-devanagari",
  display: "swap",
  preload: false,
});

/** Class names that define the font CSS variables on <html>. */
export const fontClasses = `${mukta.variable} ${notoDevanagari.variable}`;

/** Same, but without pulling Noto into the critical path on English pages. */
export const latinFontClasses = mukta.variable;
