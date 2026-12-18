import { describe, expect, it } from "vitest";
import {
  absoluteUrl,
  categorySeo,
  homeSeo,
  languageAlternates,
  localBusinessJsonLd,
  productJsonLd,
  productSeo,
  truncate,
} from "@/lib/seo";

const product = {
  _id: "64b000000000000000000001",
  slug: "neela-chasma-1-pc",
  name_en: "Neela Chasma",
  name_ne: "नीलो चस्मा",
  unit: "1 pc",
  price: 250,
  inStock: true,
};

describe("truncate", () => {
  it("cuts on a word boundary and marks the cut", () => {
    const result = truncate("Buy a very long product name in Kathmandu today", 30);
    expect(result.length).toBeLessThanOrEqual(30);
    expect(result.endsWith("…")).toBe(true);
    expect(result).not.toMatch(/ …/);
  });

  it("leaves short text alone and collapses whitespace", () => {
    expect(truncate("  short   text ", 40)).toBe("short text");
  });
});

describe("absoluteUrl", () => {
  it("prefixes relative paths", () => {
    expect(absoluteUrl("/images/a.png")).toMatch(/^https?:\/\/.+\/images\/a\.png$/);
  });

  it("never double-prefixes an absolute URL", () => {
    const url = "https://res.cloudinary.com/demo/image/upload/a.webp";
    expect(absoluteUrl(url)).toBe(url);
  });
});

describe("productSeo", () => {
  it("keeps the title within 60 characters", () => {
    const seo = productSeo(
      { ...product, name_en: "A Very Long Product Name That Would Never Fit In A Title" },
      "en"
    );
    expect(seo.title.length).toBeLessThanOrEqual(60);
    expect(seo.title).toContain("Kalki Store");
  });

  it("includes the product, place and price when they fit", () => {
    const seo = productSeo(product, "en");
    expect(seo.title).toContain("Neela Chasma");
    expect(seo.title).toContain("Kathmandu");
    expect(seo.title).toContain("Rs 250");
  });

  it("uses the Nepali name for the Nepali locale", () => {
    expect(productSeo(product, "ne").title).toContain("नीलो चस्मा");
  });

  it("keeps the description within 155 characters", () => {
    const seo = productSeo(
      { ...product, description_en: "word ".repeat(80) },
      "en"
    );
    expect(seo.description.length).toBeLessThanOrEqual(155);
  });
});

describe("categorySeo", () => {
  it("targets the local query and the brand", () => {
    const seo = categorySeo({ name_en: "Spices & Masala" }, "en");
    expect(seo.title).toContain("Spices & Masala Online in Kathmandu");
    expect(seo.title.length).toBeLessThanOrEqual(60);
    expect(seo.description.length).toBeLessThanOrEqual(155);
  });
});

describe("homeSeo", () => {
  it("leads with the local intent", () => {
    expect(homeSeo("en").title).toContain("Machhegaun");
    expect(homeSeo("en").title.length).toBeLessThanOrEqual(60);
    expect(homeSeo("ne").title).toContain("मच्छेगाउँ");
  });
});

describe("localBusinessJsonLd", () => {
  it("normalises a local Nepali number to international format", () => {
    const data = localBusinessJsonLd(undefined, { phone: "9820243416" }) as {
      telephone: string;
      "@type": string;
      priceRange: string;
    };
    expect(data.telephone).toBe("+977-9820243416");
    expect(data["@type"]).toBe("GroceryStore");
    expect(data.priceRange).toBe("Rs");
  });

  it("leaves an already-international number alone", () => {
    const data = localBusinessJsonLd(undefined, { phone: "+977-9820243416" }) as {
      telephone: string;
    };
    expect(data.telephone).toBe("+977-9820243416");
  });
});

describe("languageAlternates", () => {  it("emits en-NP, ne-NP and x-default", () => {
    expect(languageAlternates("/product/x")).toEqual({
      "en-NP": "/product/x",
      "ne-NP": "/ne/product/x",
      "x-default": "/product/x",
    });
  });
});

describe("productJsonLd", () => {
  it("uses an absolute image URL and NPR pricing", () => {
    const data = productJsonLd(
      {
        ...product,
        imageUrl: "https://res.cloudinary.com/demo/a.webp",
        description_en: "Nice glasses",
      },
      "en"
    ) as {
      image: string[];
      url: string;
      offers: { priceCurrency: string; price: number; availability: string };
    };

    expect(data.image).toEqual(["https://res.cloudinary.com/demo/a.webp"]);
    expect(data.offers.priceCurrency).toBe("NPR");
    expect(data.offers.price).toBe(250);
    expect(data.offers.availability).toBe("https://schema.org/InStock");
    expect(data.url).toContain("/product/neela-chasma-1-pc");
  });

  it("marks an out-of-stock product accordingly", () => {
    const data = productJsonLd({ ...product, inStock: false }, "en") as {
      offers: { availability: string };
    };
    expect(data.offers.availability).toBe("https://schema.org/OutOfStock");
  });
});
