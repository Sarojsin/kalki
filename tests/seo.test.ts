import { describe, expect, it } from "vitest";
import {
  absoluteUrl,
  categorySeo,
  homeSeo,
  itemListJsonLd,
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
  it("uses the hand-written landing copy for known household categories", () => {
    const seo = categorySeo({ name_en: "Gas", slug: "gas" }, "en", 14);
    expect(seo.title).toContain("LPG Gas");
    expect(seo.title).toContain("Kathmandu");
    expect(seo.title).toContain("Lalitpur");
    expect(seo.title.length).toBeLessThanOrEqual(60);
    expect(seo.description).toContain("14 km");
    expect(seo.description.length).toBeLessThanOrEqual(155);
  });

  it("falls back to a local query for unknown categories", () => {
    const seo = categorySeo({ name_en: "Spices & Masala" }, "en");
    expect(seo.title).toContain("Spices & Masala Delivery in Kathmandu");
    expect(seo.title.length).toBeLessThanOrEqual(60);
    expect(seo.description.length).toBeLessThanOrEqual(155);
  });
});

describe("homeSeo", () => {
  it("leads with Kathmandu & Lalitpur and household keywords", () => {
    const en = homeSeo("en", 14);
    expect(en.title).toContain("Kathmandu");
    expect(en.title).toContain("Lalitpur");
    expect(en.title).toContain("Grocery");
    expect(en.title.length).toBeLessThanOrEqual(60);
    expect(en.description).toContain("14 km");
    expect(en.description.length).toBeLessThanOrEqual(155);

    const ne = homeSeo("ne", 14);
    expect(ne.title).toContain("काठमाडौं");
    expect(ne.title).toContain("ललितपुर");
    expect(ne.title.length).toBeLessThanOrEqual(60);
    expect(ne.description.length).toBeLessThanOrEqual(155);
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

  it("covers Kathmandu, Lalitpur and the neighbourhood pages", () => {
    const data = localBusinessJsonLd() as {
      areaServed: { "@type": string; name: string }[];
    };
    const names = data.areaServed.map((area) => area.name);
    expect(names).toContain("Kathmandu");
    expect(names).toContain("Lalitpur");
    expect(names).toContain("Kathmandu Valley");
    expect(names).toContain("Kalanki");
    expect(names).toContain("Baneshwor");
    expect(names).toContain("Lagankhel");
    expect(names).toContain("Chabahil");
  });

  it("emits an offer catalog when categories are supplied", () => {
    const data = localBusinessJsonLd(undefined, undefined, undefined, [
      { name: "Gas", url: "https://kalkistore.live/category/gas" },
      { name: "Rice", url: "https://kalkistore.live/category/rice" },
    ]) as {
      hasOfferCatalog?: {
        "@type": string;
        itemListElement: { itemOffered: { name: string; url: string } }[];
      };
    };
    expect(data.hasOfferCatalog?.["@type"]).toBe("OfferCatalog");
    expect(data.hasOfferCatalog?.itemListElement).toHaveLength(2);
    expect(data.hasOfferCatalog?.itemListElement[0].itemOffered.name).toBe("Gas");
    expect(data.hasOfferCatalog?.itemListElement[1].itemOffered.url).toBe(
      "https://kalkistore.live/category/rice"
    );
  });
});

describe("itemListJsonLd", () => {
  it("wraps the visible products in a CollectionPage ItemList", () => {
    const data = itemListJsonLd({
      name: "LPG Gas Cylinder Delivery in Kathmandu & Lalitpur",
      description: "Gas refills",
      url: "https://kalkistore.live/category/gas",
      locale: "en",
      items: [
        { name: "Nepal Gas", url: "https://kalkistore.live/product/nepal-gas" },
        { name: "Sai Baba Gas", url: "https://kalkistore.live/product/sai-baba-gas" },
      ],
    }) as {
      "@type": string;
      mainEntity: { "@type": string; numberOfItems: number; itemListElement: { position: number; name: string }[] };
    };
    expect(data["@type"]).toBe("CollectionPage");
    expect(data.mainEntity["@type"]).toBe("ItemList");
    expect(data.mainEntity.numberOfItems).toBe(2);
    expect(data.mainEntity.itemListElement[1].position).toBe(2);
    expect(data.mainEntity.itemListElement[0].name).toBe("Nepal Gas");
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

  it("includes the category when one is supplied", () => {
    const data = productJsonLd(product, "en", "Gas") as { category?: string };
    expect(data.category).toBe("Gas");
  });
});
