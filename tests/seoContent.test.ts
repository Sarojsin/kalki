import { describe, expect, it } from "vitest";
import { CATEGORY_CONTENT, fillRadius } from "@/lib/categoryContent";
import { LOCAL_AREAS, getLocalArea } from "@/lib/localAreas";
import { categorySeo } from "@/lib/seo";

const HOUSEHOLD_CATEGORIES = [
  "gas",
  "rice",
  "grocery",
  "oil-ghee",
  "household-cleaning",
  "spices-masala",
  "personal-care",
  "hair-care",
  "snacks",
  "beverages",
  "biscuit",
  "chocolate-sweets",
  "noodles",
  "packaged-food",
  "sauces-condiments",
  "puja-samagri",
];

describe("category landing content", () => {
  it("covers every household category", () => {
    for (const slug of HOUSEHOLD_CATEGORIES) {
      expect(CATEGORY_CONTENT[slug], slug).toBeDefined();
    }
  });

  it("has unique English and Nepali copy for every category", () => {
    for (const [slug, content] of Object.entries(CATEGORY_CONTENT)) {
      expect(content.slug, slug).toBe(slug);
      expect(content.intro_en.length, slug).toBeGreaterThanOrEqual(2);
      expect(content.intro_ne.length, slug).toBeGreaterThanOrEqual(2);
      expect(content.faqs_en.length, slug).toBeGreaterThanOrEqual(3);
      expect(content.faqs_ne.length, slug).toBe(content.faqs_en.length);
      expect(content.description_en, slug).toContain("Kathmandu");
      expect(content.description_en, slug).toContain("Lalitpur");
      expect(content.title_en, slug).toContain("Kathmandu");
      expect(content.title_en, slug).toContain("Lalitpur");
    }
  });

  it("only uses the radius placeholder and fills it", () => {
    for (const [slug, content] of Object.entries(CATEGORY_CONTENT)) {
      const strings = [
        content.heading_en,
        content.heading_ne,
        content.title_en,
        content.title_ne,
        content.description_en,
        content.description_ne,
        ...content.intro_en,
        ...content.intro_ne,
        ...content.faqs_en.flatMap((faq) => [faq.q, faq.a]),
        ...content.faqs_ne.flatMap((faq) => [faq.q, faq.a]),
      ];
      for (const text of strings) {
        const placeholders = text.match(/\{[^}]+\}/g) ?? [];
        for (const placeholder of placeholders) {
          expect(placeholder, `${slug}: ${text}`).toBe("{radius}");
        }
        expect(fillRadius(text, 14), slug).not.toContain("{radius}");
      }
    }
  });

  it("produces bounded SEO titles and descriptions through categorySeo", () => {
    for (const [slug, content] of Object.entries(CATEGORY_CONTENT)) {
      const en = categorySeo({ name_en: slug, slug }, "en", 14);
      expect(en.title.length, slug).toBeLessThanOrEqual(60);
      expect(en.description.length, slug).toBeLessThanOrEqual(155);
      expect(en.title, slug).toContain("Kathmandu");
      expect(en.title, slug).toContain("Lalitpur");
      expect(en.description, slug).toContain("14");
      expect(en.description, slug).not.toContain("{radius}");

      const ne = categorySeo({ name_en: slug, name_ne: content.heading_ne, slug }, "ne", 14);
      expect(ne.title.length, slug).toBeLessThanOrEqual(60);
      expect(ne.description.length, slug).toBeLessThanOrEqual(155);
      expect(ne.title, slug).toContain("काठमाडौं");
      expect(ne.description, slug).not.toContain("{radius}");
    }
  });
});

describe("local delivery areas", () => {
  it("has at least 16 unique areas with both locales", () => {
    expect(LOCAL_AREAS.length).toBeGreaterThanOrEqual(16);
    expect(new Set(LOCAL_AREAS.map((area) => area.slug)).size).toBe(
      LOCAL_AREAS.length
    );
    expect(new Set(LOCAL_AREAS.map((area) => area.title_en)).size).toBe(
      LOCAL_AREAS.length
    );
    for (const area of LOCAL_AREAS) {
      expect(getLocalArea(area.slug), area.slug).toBe(area);
      expect(area.name_en, area.slug).toBeTruthy();
      expect(area.name_ne, area.slug).toBeTruthy();
      expect(area.intro_en.length, area.slug).toBeGreaterThanOrEqual(2);
      expect(area.intro_ne.length, area.slug).toBeGreaterThanOrEqual(2);
      expect(area.landmarks_en.length, area.slug).toBeGreaterThanOrEqual(3);
      expect(area.landmarks_ne.length, area.slug).toBe(
        area.landmarks_en.length
      );
      expect(area.faqs_en.length, area.slug).toBeGreaterThanOrEqual(3);
      expect(area.faqs_ne.length, area.slug).toBe(area.faqs_en.length);
    }
  });

  it("does not claim areas outside the 14 km delivery radius", () => {
    const outside = /Godawari|Budhanilkantha|Bhaktapur|गोदावरी|बुढानीलकण्ठ|भक्तपुर/i;
    for (const area of LOCAL_AREAS) {
      const copy = [
        area.name_en,
        area.name_ne,
        area.title_en,
        area.title_ne,
        area.description_en,
        area.description_ne,
        ...area.intro_en,
        ...area.intro_ne,
        ...area.faqs_en.flatMap((faq) => [faq.q, faq.a]),
        ...area.faqs_ne.flatMap((faq) => [faq.q, faq.a]),
      ].join(" ");
      expect(copy, area.slug).not.toMatch(outside);
    }
  });

  it("fills every radius placeholder in area copy", () => {
    for (const area of LOCAL_AREAS) {
      const strings = [
        area.title_en,
        area.title_ne,
        area.description_en,
        area.description_ne,
        ...area.intro_en,
        ...area.intro_ne,
        ...area.faqs_en.flatMap((faq) => [faq.q, faq.a]),
        ...area.faqs_ne.flatMap((faq) => [faq.q, faq.a]),
      ];
      for (const text of strings) {
        const placeholders = text.match(/\{[^}]+\}/g) ?? [];
        for (const placeholder of placeholders) {
          expect(placeholder, `${area.slug}: ${text}`).toBe("{radius}");
        }
        expect(fillRadius(text, 14), area.slug).not.toContain("{radius}");
      }
    }
  });

  it("includes the main Kathmandu and Lalitpur neighbourhoods", () => {
    const slugs = LOCAL_AREAS.map((area) => area.slug);
    for (const expected of [
      "machhegaun",
      "kirtipur",
      "chobhar",
      "balambu",
      "kalanki",
      "thankot",
      "chandragiri",
      "balkhu",
      "kalimati",
      "swayambhu",
      "jawalakhel",
      "lagankhel",
      "kupondole",
      "baneshwor",
      "koteshwor",
      "chabahil",
    ]) {
      expect(slugs, expected).toContain(expected);
    }
  });
});
