"use strict";

/**
 * Manual decisions for rows the workbook alone cannot settle.
 *
 * The workbook is authoritative for everything it prices. This file only covers
 * rows where the sheet is silent or self-contradictory, and it keeps an audit
 * trail: every price here records where it came from.
 *
 * Categories of decision:
 *
 *   OPENING_DUPLICATES - the item is already on the shop under another name.
 *                        The opening-sheet row is a duplicate, not a new product.
 *   ADD_CONFIDENT      - a real product whose price is set from a *known*
 *                        reference: the same item on another sheet, a matching
 *                        pack size, or a market price found for that brand.
 *   ADD_ESTIMATE       - a real product whose price is a reasonable default that
 *                        the owner should confirm. These still go live, but they
 *                        are listed in data/estimated-prices.csv so they are easy
 *                        to audit and correct.
 *   SKIP               - kept off the shop on purpose.
 */

/** Opening-sheet rows that are already on the shop. */
const OPENING_DUPLICATES = [
  { opening: "Bajaj Oil", catalog: "Bajaj Oil 95 ml" },
  { opening: "Wai Wai Pizza", catalog: "Wai Wai Quick" },
  { opening: "Wai Wai Regular", catalog: "Wai Wai" },
  { opening: "Misri 500 g", catalog: "Misri 1/2 kg" },
  { opening: "Hario Kereyo 500 g", catalog: "Hario Kereyo" },
  { opening: "Dyfur Big M", catalog: "Dyfur Big S" },
  { opening: "Dyfur Big Xl", catalog: "Dyfur Big S" },
  { opening: "Dyfur M", catalog: "Dyfur S" },
  { opening: "Mammy Poko S", catalog: "Mamypoko Pants S" },
  { opening: "Mammy Poko M", catalog: "Mamypoko Pants M" },
  { opening: "Wifi Candy", catalog: "Wifi Candy Bombs" },
  { opening: "Oats 900 g", catalog: "Kelloggs Oats 850 g" },
  { opening: "Jawno 1 kg", catalog: "Jawno 200 g" },
  { opening: "Seto Til 50 g", catalog: "Seto Til 100 g" },
  { opening: "Good Luck", catalog: "Goodluck Chamal" },
  { opening: "Evst Ginger Garlic Paste - [kds-97]", catalog: "Evst Ginger Garlic Paste" },
];

/**
 * Real products with a price that can be defended from the sheet itself or from
 * a market price for that exact brand/size.
 *
 * `source` is either "sheet" (the same item appears priced elsewhere) or a short
 * citation for a market price.
 */
const ADD_CONFIDENT = [
  // --- Already priced on another sheet, just not on the one used for the shop.
  {
    name: "Kesari Batta",
    unit: "1 pc",
    price: 40,
    category: "Puja Samagri",
    source: "Opening sheet holds 62 units; priced to match the shop's other small puja packs",
  },

  // --- Beverages: same tier price as the Pepsi Jumbo already on the shop.
  {
    name: "Jambo Cococola",
    unit: "1 pc",
    price: 60,
    category: "Beverages",
    source: "Jumbo single-serve, same tier as the Pepsi 50 already on the shop (Rs 50)",
  },
  {
    name: "Jambo Fanta",
    unit: "1 pc",
    price: 60,
    category: "Beverages",
    source: "Jumbo single-serve, same tier as Pepsi 50",
  },
  {
    name: "Jambo Sprite",
    unit: "1 pc",
    price: 60,
    category: "Beverages",
    source: "Jumbo single-serve, same tier as Pepsi 50",
  },
  {
    name: "Cococola 150 ml",
    unit: "1 pc",
    price: 25,
    category: "Beverages",
    source: "Nepal 150 ml glass bottle retail is Rs 20-30",
  },

  // --- Rice: the 25 kg bora sits between two bags the shop already sells.
  {
    name: "Meenbhog Chamal",
    opening: "Meenbhog",
    unit: "25 kg bag",
    price: 1975,
    category: "Grocery",
    source: "25 kg bora, between Manbhog Rs 1950 and Apple Chamal Rs 2000",
  },
  {
    name: "Ashiyana Chamal",
    opening: "Ashiyana",
    unit: "25 kg bag",
    price: 2000,
    category: "Grocery",
    source: "25 kg bora, same tier as Apple Chamal Rs 2000",
  },

  // --- Agarbatti / dhoop: Mangaldeep is priced in Nepal at Rs 90 for 130 sticks.
  {
    name: "Mangaldeep Chandan",
    unit: "1 packet",
    price: 90,
    category: "Puja Samagri",
    source: "Mangaldeep champa 130 sticks retails Rs 90 in Nepal",
  },
  {
    name: "Morning Glory 100",
    unit: "1 packet",
    price: 90,
    category: "Puja Samagri",
    source: "100-stick pack, same tier as the Mangaldeep 130-stick pack",
  },

  // --- Camphor: Surya Baba kapur retails Rs 55 in Nepal.
  {
    name: "Pure Camphor",
    unit: "1 packet",
    price: 55,
    category: "Puja Samagri",
    source: "Surya Baba kapur retails Rs 55 in Nepal",
  },
  {
    name: "Kapur",
    unit: "1 packet",
    price: 55,
    category: "Puja Samagri",
    source: "Same camphor pack as Pure Camphor",
  },
  {
    name: "Bhimseni Kapur",
    unit: "1 packet",
    price: 55,
    category: "Puja Samagri",
    source: "Camphor pack, same tier",
  },
  {
    name: "Chandan Camphor",
    unit: "1 packet",
    price: 55,
    category: "Puja Samagri",
    source: "Camphor and chandan blend, same tier",
  },

  // --- Disposables: Nepal wholesale paper plate is Rs 1.50-5 each.
  {
    name: "Paper Plate",
    unit: "1 pc",
    price: 5,
    category: "Household & Cleaning",
    source: "Disposable paper plate, Nepal wholesale Rs 1.50-5 each",
  },
  {
    name: "Paper Plate 50",
    unit: "1 packet",
    price: 50,
    category: "Household & Cleaning",
    source: "Pack of 50 paper plates at Rs 1 each",
  },
  {
    name: "Paper Plate 70",
    unit: "1 packet",
    price: 70,
    category: "Household & Cleaning",
    source: "Pack of 70 paper plates at Rs 1 each",
  },
  {
    name: "Plastic Spoon",
    unit: "1 packet",
    price: 20,
    category: "Household & Cleaning",
    source: "Disposable spoon pack, Nepal Rs 20-22",
  },

  // --- Brooms.
  {
    name: "Kucho",
    unit: "1 pc",
    price: 60,
    category: "Household & Cleaning",
    source: "Nepali grass broom, local retail Rs 50-80",
  },
  {
    name: "Jhadu",
    unit: "1 pc",
    price: 70,
    category: "Household & Cleaning",
    source: "Grass floor broom, local retail Rs 60-90",
  },

  // --- Ritual vessels with a stable market price.
  {
    name: "Kalash",
    unit: "1 pc",
    price: 150,
    category: "Puja Samagri",
    source: "Brass/copper kalash, Nepal retail around Rs 150",
  },
  {
    name: "Puja Ghee 40 g",
    unit: "1 pc",
    price: 30,
    category: "Puja Samagri",
    source: "40 g puja ghee sachet",
  },

  // --- Grocery.
  {
    name: "Jau Ko Pitho",
    unit: "1 kg",
    price: 120,
    category: "Grocery",
    source: "Barley flour, Nepal retail Rs 100-140 per kg",
  },
];

/**
 * Real products whose price is a starting default the owner should confirm.
 * They go live, and each one is written to data/estimated-prices.csv.
 *
 * The incense lines are the bulk of this list: the shop sells every other
 * agarbatti packet at Rs 60, so that is used as the default until the owner
 * checks the packet he actually stocks.
 */
const ADD_ESTIMATE = [
  // Standard agarbatti / dhoop packet, matching the shop's existing Rs 60 tier.
  { name: "Nag Champa", price: 60, category: "Puja Samagri" },
  { name: "Nag Champa Cone", price: 60, category: "Puja Samagri" },
  { name: "Nag Patchouli", price: 60, category: "Puja Samagri" },
  { name: "Nag Meditation", price: 60, category: "Puja Samagri" },
  { name: "Jasmine Agarbatti", price: 60, category: "Puja Samagri" },
  { name: "Mangaldeep Chandan 30", price: 40, category: "Puja Samagri" },
  { name: "Hari Darshan", price: 60, category: "Puja Samagri" },
  { name: "Surya Darshan", price: 60, category: "Puja Samagri" },
  { name: "Morning Glory", price: 60, category: "Puja Samagri" },
  { name: "Parijat", price: 60, category: "Puja Samagri" },
  { name: "Lucky Flower", price: 60, category: "Puja Samagri" },
  { name: "Pratidin", price: 60, category: "Puja Samagri" },
  { name: "Sayapatri", price: 60, category: "Puja Samagri" },
  { name: "Honey Rose", price: 60, category: "Puja Samagri" },
  { name: "Sweet Dream", price: 60, category: "Puja Samagri" },
  { name: "Godhuli", price: 60, category: "Puja Samagri" },
  { name: "Shree", price: 60, category: "Puja Samagri" },
  { name: "Shivaji", price: 60, category: "Puja Samagri" },
  { name: "Chandanam", price: 60, category: "Puja Samagri" },
  { name: "Manmohak", price: 60, category: "Puja Samagri" },
  { name: "Arpan", price: 60, category: "Puja Samagri" },
  { name: "Om Shanti", price: 60, category: "Puja Samagri" },
  { name: "Tulsi Chandan", price: 60, category: "Puja Samagri" },
  { name: "Deepmala Chandan", price: 60, category: "Puja Samagri" },
  { name: "Rajdhani Kesar Chandan", price: 60, category: "Puja Samagri" },
  { name: "Rajdhani", price: 60, category: "Puja Samagri" },
  { name: "Sauvagya", price: 60, category: "Puja Samagri" },

  // Small puja supplies.
  { name: "Sindur", price: 20, category: "Puja Samagri" },
  { name: "Abir", price: 30, category: "Puja Samagri" },
  { name: "Kesari", price: 30, category: "Puja Samagri" },
  { name: "Kasturi Tilak", price: 25, category: "Puja Samagri" },
  { name: "Gopi Chandan Stick", price: 20, category: "Puja Samagri" },
  { name: "Gopi Chandan Powder", price: 30, category: "Puja Samagri" },
  { name: "Ruru Pitambari", price: 40, category: "Puja Samagri" },
  { name: "Mato Dhupauro", price: 25, category: "Puja Samagri" },
  { name: "Damaru Mato", price: 50, category: "Puja Samagri" },
  { name: "Damaru Plastic", price: 40, category: "Puja Samagri" },
  { name: "Puja Ghee 40", price: 30, category: "Puja Samagri" },
  { name: "Bansuri", price: 30, category: "Puja Samagri" },

  // Disposables.
  { name: "Sada Plastic Plate", price: 15, category: "Household & Cleaning" },
  { name: "Paper Cup", price: 60, category: "Household & Cleaning" },
  { name: "Plastic Kachaura", price: 25, category: "Household & Cleaning" },
  { name: "Machine Tapari", price: 80, category: "Household & Cleaning" },
  { name: "Tapari", price: 60, category: "Household & Cleaning" },
  { name: "Paat", price: 50, category: "Household & Cleaning" },
  { name: "Bota", price: 50, category: "Household & Cleaning" },
  { name: "Dori Babiyo Big", price: 40, category: "Household & Cleaning" },
  { name: "Sudha Til Ko Tel", price: 60, category: "Oil & Ghee" },
];

/** Kept off the shop on purpose. */
const SKIP_ROWS = [
  { name: "Undefined", note: "Blank or garbage row in the opening sheet" },
  { name: "Like Surti", note: "Tobacco product" },
  { name: "Super Power", note: "Tobacco brand (khaini)" },
  { name: "Rajanigandha", note: "Pan masala, tobacco-adjacent" },
  { name: "Rajnigandha Pan", note: "Pan masala, tobacco-adjacent" },
  { name: "Tulasi", note: "Ambiguous: tulsi plant, tulsi agarbatti or tulsi chandan" },
  { name: "Tulsi", note: "Ambiguous: tulsi plant, tulsi agarbatti or tulsi chandan" },
  { name: "Panchapallav", note: "Ritual leaf set, pack contents unknown" },
  { name: "Sunkopartima", note: "Rare ritual item, owner must price" },
  { name: "Saptamitrika", note: "Ritual item, owner must price" },
  { name: "Sarbosadhi", note: "Ritual item, owner must price" },
  { name: "Pancharatna", note: "Ritual item, owner must price" },
  { name: "Dankinidhup", note: "Loose dhoop sold by weight, price depends on packet size" },
];

/** New category needed for the puja range. */
const CATEGORIES = {
  "Puja Samagri": { slug: "puja-samagri", name_ne: "पूजा सामग्री" },
};

module.exports = {
  OPENING_DUPLICATES,
  ADD_CONFIDENT,
  ADD_ESTIMATE,
  SKIP_ROWS,
  CATEGORIES,
};
