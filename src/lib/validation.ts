import { z } from "zod";

/** Nepali mobile: optional +977 / 977 prefix, then 9XXXXXXXXX (10 digits). */
const NEPALI_PHONE = /^(?:\+?977[\s-]?)?(?:9[6-9]\d{8})$/;

export const phoneSchema = z
  .string()
  .trim()
  .transform((value) => value.replace(/[\s-]/g, ""))
  .refine((value) => NEPALI_PHONE.test(value), {
    message: "Enter a valid Nepali mobile number (98XXXXXXXX)",
  });

export const objectIdSchema = z
  .string()
  .regex(/^[a-f0-9]{24}$/i, "Invalid id");

export const orderItemInputSchema = z.object({
  productId: objectIdSchema,
  qty: z.number().int().min(1).max(99),
  // Sale products live in their own collection. "product" is the default so
  // carts saved before sales existed keep working unchanged.
  kind: z.enum(["product", "sale"]).optional().default("product"),
});

export const createOrderSchema = z.object({
  customer: z.object({
    name: z.string().trim().min(2).max(80),
    phone: phoneSchema,
    note: z.string().trim().max(500).optional().default(""),
    address: z.string().trim().min(3).max(200),
  }),
  items: z.array(orderItemInputSchema).min(1).max(50),
  location: z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
  }),
  paymentMethod: z.enum(["cod", "qr"]),
  idempotencyKey: z.string().min(8).max(64).optional(),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export const paymentProofSchema = z.object({
  transactionId: z.string().trim().min(3).max(64).optional(),
  screenshotUrl: z.string().trim().url().max(500).optional(),
});

export const loginSchema = z.object({
  email: z.email().max(120),
  password: z.string().min(8).max(200),
});

export const productInputSchema = z.object({
  name_en: z.string().trim().min(1).max(120),
  name_ne: z.string().trim().max(120).optional().default(""),
  description_en: z.string().trim().max(1000).optional().default(""),
  description_ne: z.string().trim().max(1000).optional().default(""),
  categoryId: objectIdSchema.nullable().optional(),
  price: z.number().int().min(0).max(1_000_000),
  unit: z.string().trim().min(1).max(40),
  imageUrl: z.string().trim().max(500).optional().default(""),
  inStock: z.boolean().optional().default(true),
  stockCount: z.number().int().min(0).nullable().optional().default(null),
  featured: z.boolean().optional().default(false),
  sortOrder: z.number().int().min(0).max(100_000).optional().default(0),
  active: z.boolean().optional().default(true),
});

export const categoryInputSchema = z.object({
  name_en: z.string().trim().min(1).max(80),
  name_ne: z.string().trim().max(80).optional().default(""),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(60)
    .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers and hyphens"),
  imageUrl: z.string().trim().max(500).optional().default(""),
  sortOrder: z.number().int().min(0).max(100_000).optional().default(0),
  active: z.boolean().optional().default(true),
});

export const promotionInputSchema = z.object({
  mediaType: z.enum(["video", "image"]),
  mediaUrl: z.string().trim().url().max(500),
  posterUrl: z.string().trim().max(500).optional().default(""),
  caption_en: z.string().trim().max(200).optional().default(""),
  caption_ne: z.string().trim().max(200).optional().default(""),
  active: z.boolean().optional().default(true),
  sortOrder: z.number().int().min(0).max(100_000).optional().default(0),
});

// Sale products are a standalone collection: they are not part of the normal
// product catalogue and never appear in product shelves.
const saleDateString = z
  .string()
  .trim()
  .refine((value) => Number.isFinite(Date.parse(value)), {
    message: "Invalid date",
  });

const saleFieldShapes = {
  name_en: z.string().trim().min(1).max(120),
  name_ne: z.string().trim().max(120),
  unit: z.string().trim().min(1).max(40),
  imageUrl: z.string().trim().max(500),
  originalPrice: z.number().int().min(1).max(1_000_000),
  salePrice: z.number().int().min(0).max(1_000_000),
  saleEndsAt: saleDateString,
  inStock: z.boolean(),
  active: z.boolean(),
  sortOrder: z.number().int().min(0).max(100_000),
};

export const saleInputSchema = z
  .object({
    name_en: saleFieldShapes.name_en,
    name_ne: saleFieldShapes.name_ne.optional().default(""),
    unit: saleFieldShapes.unit,
    imageUrl: saleFieldShapes.imageUrl.optional().default(""),
    originalPrice: saleFieldShapes.originalPrice,
    salePrice: saleFieldShapes.salePrice,
    saleEndsAt: saleFieldShapes.saleEndsAt,
    inStock: saleFieldShapes.inStock.optional().default(true),
    active: saleFieldShapes.active.optional().default(true),
    sortOrder: saleFieldShapes.sortOrder.optional().default(0),
  })
  .refine((value) => value.salePrice < value.originalPrice, {
    message: "Sale price must be lower than the original price",
    path: ["salePrice"],
  })
  .refine((value) => Date.parse(value.saleEndsAt) > Date.now(), {
    message: "The sale must end in the future",
    path: ["saleEndsAt"],
  });

// No defaults here: a partial update must only carry the fields the admin
// actually sent (e.g. toggling `active` must not reset prices).
export const saleUpdateSchema = z.object(saleFieldShapes).partial();

export const deliveryTierSchema = z.object({
  upToKm: z.number().gt(0, "Distance must be greater than 0").max(100),
  fee: z.number().int().min(0).max(10_000),
});

const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM (24h)");

const dayHoursSchema = z
  .object({
    open: timeSchema,
    close: timeSchema,
    closed: z.boolean(),
  })
  .refine((d) => d.closed || d.close > d.open, {
    message: "Closing time must be after opening time (no overnight hours)",
  });

export const deliverySettingsSchema = z
  .object({
    maxRadiusKm: z.number().min(0.5).max(100),
    tiers: z.array(deliveryTierSchema).min(1).max(12),
    freeDeliveryAbove: z.number().int().min(0).max(1_000_000).nullable(),
    // Centre of the delivery radius. Null means "use the deployment's
    // STORE_LAT/STORE_LNG", so an existing database keeps working.
    storeLat: z.number().min(-90).max(90).nullable().optional().default(null),
    storeLng: z.number().min(-180).max(180).nullable().optional().default(null),
    manuallyClosed: z.boolean().optional().default(false),
    storeHours: z.object({
      timezone: z.literal("Asia/Kathmandu"),
      days: z.object({
        mon: dayHoursSchema,
        tue: dayHoursSchema,
        wed: dayHoursSchema,
        thu: dayHoursSchema,
        fri: dayHoursSchema,
        sat: dayHoursSchema,
        sun: dayHoursSchema,
      }),
    }),
  })
  .refine(
    // Two tiers ending at the same distance make the fee order ambiguous; the
    // first one would silently win in `tierFor`.
    (value) => {
      const seen = new Set<number>();
      for (const tier of value.tiers) {
        const key = Math.round(tier.upToKm * 100) / 100;
        if (seen.has(key)) return false;
        seen.add(key);
      }
      return true;
    },
    {
      message: "Delivery tiers must have different distances",
      path: ["tiers"],
    }
  )
  .refine(
    (value) => {
      const sorted = [...value.tiers].sort((a, b) => a.upToKm - b.upToKm);
      const last = sorted[sorted.length - 1];
      return last ? last.upToKm >= value.maxRadiusKm : false;
    },
    {
      message: "The last delivery tier must cover the maximum radius",
      path: ["tiers"],
    }
  )
  .refine(
    // Half a coordinate pair would be silently ignored by the resolver, so
    // reject it instead: set both fields or clear both.
    (value) =>
      (value.storeLat === null || value.storeLat === undefined) ===
      (value.storeLng === null || value.storeLng === undefined),
    {
      message: "Set both latitude and longitude, or clear both",
      path: ["storeLat"],
    }
  );

export const paymentSettingsSchema = z.object({
  codEnabled: z.boolean(),
  paymentQrs: z
    .array(
      z.object({
        _id: z.string().optional(),
        label_en: z.string().trim().min(1).max(60),
        label_ne: z.string().trim().max(60).optional().default(""),
        imageUrl: z.string().trim().url().max(500),
        accountDetails: z.string().trim().max(300).optional().default(""),
        active: z.boolean().optional().default(true),
        sortOrder: z.number().int().min(0).max(10_000).optional().default(0),
      })
    )
    .max(10),
});

export const notificationSettingsSchema = z.object({
  ownerAlertEmail: z
    .union([z.email().max(120), z.literal("")])
    .optional()
    .default(""),
  telegramEnabled: z.boolean(),
  developerTelegramEnabled: z.boolean().optional().default(true),
  developerTelegramChatId: z.string().trim().max(64).optional().default(""),
  ownerTelegramChatId: z.string().trim().max(64).optional().default(""),
  telegramBotToken: z.string().trim().max(200).optional().default(""),
  deliveryTelegramEnabled: z.boolean().optional().default(true),
  deliveryTelegramChatId: z.string().trim().max(64).optional().default(""),
  emailEnabled: z.boolean(),
});

export const storeProfileSchema = z.object({
  shopName: z.string().trim().min(1).max(120),
  phone: z.string().trim().max(30).optional().default(""),
  email: z
    .union([z.email().max(120), z.literal("")])
    .optional()
    .default(""),
  address: z.string().trim().max(200).optional().default(""),
  panVat: z.string().trim().max(30).optional().default(""),
  whatsapp: z.string().trim().max(30).optional().default(""),
  telegram: z.string().trim().max(60).optional().default(""),
  googleMapsUrl: z.string().trim().max(500).optional().default(""),
  facebookUrl: z.string().trim().max(300).optional().default(""),
  instagramUrl: z.string().trim().max(300).optional().default(""),
});

export type DeliverySettingsInput = z.infer<typeof deliverySettingsSchema>;
export type PaymentSettingsInput = z.infer<typeof paymentSettingsSchema>;
export type NotificationSettingsInput = z.infer<
  typeof notificationSettingsSchema
>;
export type StoreProfileInput = z.infer<typeof storeProfileSchema>;

/**
 * Personal profile of the person who built the site, shown on /developed and
 * editable from the admin panel. Every field is optional so the page only
 * renders what the owner actually fills in.
 */
export const developerProfileSchema = z.object({
  name: z.string().trim().max(120).optional().default(""),
  role: z.string().trim().max(120).optional().default(""),
  bio: z.string().trim().max(1200).optional().default(""),
  bio_ne: z.string().trim().max(1200).optional().default(""),
  photoUrl: z.string().trim().max(500).optional().default(""),
  location: z.string().trim().max(120).optional().default(""),
  email: z
    .union([z.email().max(120), z.literal("")])
    .optional()
    .default(""),
  phone: z.string().trim().max(30).optional().default(""),
  website: z.string().trim().max(300).optional().default(""),
  github: z.string().trim().max(300).optional().default(""),
  linkedin: z.string().trim().max(300).optional().default(""),
  facebook: z.string().trim().max(300).optional().default(""),
  instagram: z.string().trim().max(300).optional().default(""),
});

export type DeveloperProfileInput = z.infer<typeof developerProfileSchema>;
