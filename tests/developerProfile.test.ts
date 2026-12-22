import { describe, expect, it } from "vitest";
import { personJsonLd } from "@/lib/seo";
import { DEFAULT_DEVELOPER_PROFILE } from "@/lib/settings";
import { developerProfileSchema } from "@/lib/validation";
import en from "../messages/en.json";
import ne from "../messages/ne.json";

describe("developerProfileSchema", () => {
  it("defaults every field to an empty string", () => {
    const parsed = developerProfileSchema.parse({});
    expect(parsed).toEqual(DEFAULT_DEVELOPER_PROFILE);
    for (const value of Object.values(parsed)) expect(value).toBe("");
  });

  it("accepts a filled profile and trims whitespace", () => {
    const parsed = developerProfileSchema.parse({
      name: "  Saroj  ",
      role: "Full-stack developer",
      email: "saroj@example.com",
      website: "https://example.com",
      github: "https://github.com/saroj",
    });
    expect(parsed.name).toBe("Saroj");
    expect(parsed.email).toBe("saroj@example.com");
    expect(parsed.bio).toBe("");
  });

  it("rejects an invalid email", () => {
    const result = developerProfileSchema.safeParse({ email: "not-an-email" });
    expect(result.success).toBe(false);
  });

  it("caps long text fields", () => {
    const result = developerProfileSchema.safeParse({ bio: "x".repeat(1201) });
    expect(result.success).toBe(false);
  });
});

describe("personJsonLd", () => {
  const pageUrl = "https://kalkistore.live/developed";

  it("omits empty fields", () => {
    const data = personJsonLd({ name: "Saroj" }, pageUrl) as Record<
      string,
      unknown
    >;
    expect(data["@type"]).toBe("Person");
    expect(data.name).toBe("Saroj");
    expect(data.url).toBe(pageUrl);
    for (const key of [
      "jobTitle",
      "description",
      "image",
      "email",
      "homeLocation",
      "sameAs",
    ]) {
      expect(data[key], key).toBeUndefined();
    }
  });

  it("includes the fields that are set and absolutizes the photo", () => {
    const data = personJsonLd(
      {
        name: "Saroj",
        role: "Developer",
        bio: "Builds things.",
        photoUrl: "/images/me.jpg",
        location: "Kathmandu",
        email: "saroj@example.com",
        website: "https://example.com",
        socials: ["https://github.com/saroj", ""],
      },
      pageUrl
    ) as unknown as {
      jobTitle: string;
      image: string;
      url: string;
      email: string;
      homeLocation: { name: string };
      sameAs: string[];
    };
    expect(data.jobTitle).toBe("Developer");
    expect(data.image).toBe("https://kalkistore.live/images/me.jpg");
    expect(data.url).toBe("https://example.com");
    expect(data.email).toBe("saroj@example.com");
    expect(data.homeLocation.name).toBe("Kathmandu");
    expect(data.sameAs).toEqual(["https://github.com/saroj"]);
  });
});

describe("developed page messages", () => {
  it("has the footer link and page copy in both locales", () => {
    for (const messages of [en, ne]) {
      expect(messages.footer.developer).toBeTruthy();
      expect(messages.developed.title).toBeTruthy();
      expect(messages.developed.metaDescription).toBeTruthy();
      expect(messages.developed.intro).toBeTruthy();
      expect(messages.developed.empty).toBeTruthy();
    }
  });
});
