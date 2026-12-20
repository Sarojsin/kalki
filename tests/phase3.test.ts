import { describe, expect, it } from "vitest";
import { isLpgProduct } from "@/lib/lpg";
import { FAQ_KEYS } from "@/lib/faqKeys";
import { resolveStoreCoords } from "@/lib/config";
import { deliverySettingsSchema } from "@/lib/validation";
import en from "../messages/en.json";
import ne from "../messages/ne.json";

describe("isLpgProduct", () => {
  it("uses the category slug when one is known", () => {
    expect(isLpgProduct({ categorySlug: "gas" })).toBe(true);
    expect(isLpgProduct({ categorySlug: "rice", name_en: "Gas Rice" })).toBe(
      false
    );
  });

  it("falls back to the product name outside a category page", () => {
    expect(isLpgProduct({ name_en: "Nepal Gas" })).toBe(true);
    expect(isLpgProduct({ name_en: "Sai Baba Gas", name_ne: "साइबाबा ग्यास" })).toBe(
      true
    );
    expect(isLpgProduct({ name_en: "Cooking Oil" })).toBe(false);
  });

  it("does not match a name that merely contains the letters", () => {
    expect(isLpgProduct({ name_en: "Gasket tape" })).toBe(false);
    expect(isLpgProduct({ name_en: "Gaslight novel" })).toBe(false);
  });

  it("matches the Nepali word for gas", () => {
    expect(isLpgProduct({ name_ne: "नेपाली ग्यास" })).toBe(true);
  });
});

describe("store coordinates", () => {
  const env = { lat: 27.6707981, lng: 85.2486751 };

  it("prefers coordinates saved in Settings over the deployment default", () => {
    expect(resolveStoreCoords(27.7, 85.3, env)).toEqual({ lat: 27.7, lng: 85.3 });
  });

  it("falls back to the deployment default when nothing is saved", () => {
    expect(resolveStoreCoords(null, null, env)).toEqual(env);
    expect(resolveStoreCoords(undefined, undefined, env)).toEqual(env);
  });

  it("never accepts half a pair or an impossible coordinate", () => {
    expect(resolveStoreCoords(27.7, null, env)).toEqual(env);
    expect(resolveStoreCoords(null, 85.3, env)).toEqual(env);
    expect(resolveStoreCoords(91, 85.3, env)).toEqual(env);
    expect(resolveStoreCoords(27.7, 181, env)).toEqual(env);
    expect(resolveStoreCoords(NaN, 85.3, env)).toEqual(env);
  });

  it("keeps the origin (0, 0) as a valid saved location", () => {
    // 0,0 is unusual but valid; unlike the env fallback it must not be
    // mistaken for "unset".
    expect(resolveStoreCoords(0, 0, env)).toEqual({ lat: 0, lng: 0 });
  });

  it("rejects a half-saved pair when the owner submits settings", () => {
    const base = {
      maxRadiusKm: 8,
      tiers: [{ upToKm: 8, fee: 100 }],
      freeDeliveryAbove: null,
      storeHours: {
        timezone: "Asia/Kathmandu" as const,
        days: Object.fromEntries(
          ["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map((day) => [
            day,
            { open: "07:00", close: "21:00", closed: false },
          ])
        ),
      },
    };
    expect(
      deliverySettingsSchema.safeParse({ ...base, storeLat: 27.7, storeLng: 85.3 })
        .success
    ).toBe(true);
    expect(
      deliverySettingsSchema.safeParse({ ...base, storeLat: 27.7, storeLng: null })
        .success
    ).toBe(false);
    expect(
      deliverySettingsSchema.safeParse({ ...base, storeLat: null, storeLng: null })
        .success
    ).toBe(true);
  });
});

describe("FAQ copy", () => {
  const keys = Object.keys(en.faq.items).sort();

  it("keeps the visible order in sync with the translations", () => {
    expect([...FAQ_KEYS].sort()).toEqual(keys);
  });

  it("has the same keys in both languages", () => {
    expect(Object.keys(ne.faq.items).sort()).toEqual(keys);
  });

  it("keeps delivery claims bounded by the live radius", () => {
    for (const locale of [en, ne]) {
      expect(locale.faq.items.deliveryArea.a).toContain("{radius}");
      expect(locale.faq.items.deliveryArea.a).not.toMatch(/8\s*km/);
      expect(locale.faq.items.lpg.a).toContain("{radius}");
    }
    // The service area is Kathmandu & Lalitpur, but always qualified by the
    // live radius from the Machhegaun shop rather than an open-ended claim.
    expect(en.faq.items.deliveryArea.a).toContain("within {radius} km");
    expect(ne.faq.items.deliveryArea.a).toContain("{radius} किमीभित्र");
  });

  it("offers every placeholder the pages pass", () => {
    const radiusKeys = [
      ["home", "heroSubtitle"],
      ["footer", "tagline"],
      ["delivery", "intro"],
      ["local", "areasIntro"],
      ["about", "location"],
      ["about", "metaDescription"],
    ] as const;
    for (const [section, key] of radiusKeys) {
      for (const locale of [en, ne] as const) {
        const value = (locale[section] as Record<string, string>)[key];
        expect(value, `${section}.${key}`).toContain("{radius}");
      }
    }
  });

  it("defines every delivery-check string the widget asks for", () => {
    const required = [
      "title",
      "subtitle",
      "subtitleGeneric",
      "useLocation",
      "locating",
      "chooseOnMap",
      "hideMap",
      "yes",
      "no",
      "detailFree",
      "detailFee",
      "detailFeeFreeAbove",
      "detailOutside",
      "locationError",
      "savedHint",
      "clear",
      "statusYes",
      "statusNo",
      "close",
    ];
    for (const locale of [en, ne] as const) {
      for (const key of required) {
        expect(
          (locale.deliveryCheck as Record<string, string>)[key],
          key
        ).toBeTruthy();
      }
    }
  });

  it("explains the LPG cylinder exchange on the card, page and cart", () => {
    for (const locale of [en, ne] as const) {
      expect(locale.product.lpgBadge).toBeTruthy();
      expect(locale.product.lpgNote).toBeTruthy();
      expect(locale.cart.lpgNote).toBeTruthy();
    }
  });
});
