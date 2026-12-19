import { describe, expect, it } from "vitest";
import { isLpgProduct } from "@/lib/lpg";
import { FAQ_KEYS } from "@/lib/faqKeys";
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

describe("FAQ copy", () => {
  const keys = Object.keys(en.faq.items).sort();

  it("keeps the visible order in sync with the translations", () => {
    expect([...FAQ_KEYS].sort()).toEqual(keys);
  });

  it("has the same keys in both languages", () => {
    expect(Object.keys(ne.faq.items).sort()).toEqual(keys);
  });

  it("does not claim delivery across the whole city", () => {
    for (const locale of [en, ne]) {
      expect(locale.faq.items.deliveryArea.a).toContain("{radius}");
      expect(locale.faq.items.deliveryArea.a).not.toMatch(/8\s*km/);
      expect(locale.faq.items.lpg.a).toContain("{radius}");
    }
    expect(en.faq.items.deliveryArea.a).not.toContain("across Kathmandu");
    expect(ne.faq.items.deliveryArea.a).not.toContain("काठमाडौंभरि");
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
