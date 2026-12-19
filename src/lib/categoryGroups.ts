export type CategoryGroupId = "staples" | "snacks" | "home" | "more";

export interface CategoryGroupDefinition {
  id: CategoryGroupId;
  labelKey: "groupStaples" | "groupSnacks" | "groupHome" | "groupMore";
  slugs: string[];
}

/**
 * Aisle order for the phone category sheet. Unknown/new categories fall into
 * "More" so nothing disappears while the catalogue grows.
 */
export const CATEGORY_GROUPS: CategoryGroupDefinition[] = [
  {
    id: "staples",
    labelKey: "groupStaples",
    slugs: [
      "rice",
      "oil-ghee",
      "grocery",
      "spices-masala",
      "packaged-food",
      "sauces-condiments",
    ],
  },
  {
    id: "snacks",
    labelKey: "groupSnacks",
    slugs: ["noodles", "snacks", "biscuit", "chocolate-sweets", "beverages"],
  },
  {
    id: "home",
    labelKey: "groupHome",
    slugs: [
      "household-cleaning",
      "personal-care",
      "hair-care",
      "puja-samagri",
      "gas",
    ],
  },
  {
    id: "more",
    labelKey: "groupMore",
    slugs: [],
  },
];

/** Staple shelves are listed first on the home page too. */
export const CATEGORY_PRIORITY = [
  ...CATEGORY_GROUPS[0].slugs,
  ...CATEGORY_GROUPS[1].slugs,
  ...CATEGORY_GROUPS[2].slugs,
];

export function categoryGroupFor(slug: string): CategoryGroupId {
  for (const group of CATEGORY_GROUPS) {
    if (group.slugs.includes(slug)) return group.id;
  }
  return "more";
}
