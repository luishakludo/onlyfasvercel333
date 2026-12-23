import { z } from "zod"

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9][a-z0-9-]{1,39}$/, "Use só letras minúsculas, números e hífen (2 a 40 caracteres).")

const price = z.coerce.number().min(0.5).max(10000)

const offerPrice = z.object({
  usd: price,
  brl: price,
  oldUsd: z.coerce.number().min(0).max(10000).optional(),
})

const currencyAmount = z.coerce.number().min(0.01).max(1_000_000_000)

const downsellPrice = z.object({
  usd: price,
  oldUsd: z.coerce.number().min(0).max(10000),
})

export const destinationSchema = z
  .string()
  .trim()
  .max(500)
  .refine((value) => {
    if (value.startsWith("/") && !value.startsWith("//")) return true
    try {
      return new URL(value).protocol === "https:"
    } catch {
      return false
    }
  }, "Use um link https:// ou um caminho interno começando com /.")

const telegramOrHttps = z
  .string()
  .trim()
  .max(500)
  .refine((value) => {
    try {
      return new URL(value).protocol === "https:"
    } catch {
      return false
    }
  }, "Use um link https://.")

const mediaUrl = z
  .string()
  .trim()
  .max(1000)
  .refine((value) => {
    if (value === "") return true
    if (value.startsWith("/") && !value.startsWith("//")) return true
    try {
      return new URL(value).protocol === "https:"
    } catch {
      return false
    }
  }, "Use um link https:// ou um caminho interno começando com /.")

const mediaSchema = z.object({
  coverImage: mediaUrl.optional(),
  profileImage: mediaUrl.optional(),
  vipDownsellImage: mediaUrl.optional(),
  basicDownsellVideo: mediaUrl.optional(),
  offerImages: z.object({ vip: mediaUrl.optional(), basic: mediaUrl.optional(), exclusive: mediaUrl.optional() }).optional(),
})

const creatorSchema = z.object({
  name: z.string().trim().max(60).optional(),
  handle: z
    .string()
    .trim()
    .max(40)
    .regex(/^[A-Za-z0-9._]*$/, "Use só letras, números, ponto e underline.")
    .optional(),
  bio: z.string().max(2000).optional(),
})

export const salesPageSchema = z.object({
  slug: slugSchema,
  name: z.string().trim().min(1).max(60),
  active: z.boolean(),
  builtin: z.boolean(),
  template: z.enum(["priv-en5", "priv-en6", "priv-en8", "priv-en9"]),
  design: z.enum(["classic", "inpriv"]).optional(),
  look: z.enum(["page", "page2", "page3"]).optional(),
  media: mediaSchema.optional(),
  creator: creatorSchema.optional(),
  prices: z.object({ vip: offerPrice, basic: offerPrice, exclusive: offerPrice }),
  currencyPrices: z
    .record(
      z.string().regex(/^[A-Z]{3}$/),
      z.object({ vip: currencyAmount.optional(), basic: currencyAmount.optional(), exclusive: currencyAmount.optional() }),
    )
    .optional(),
  downsells: z
    .object({ vip: downsellPrice, basic: downsellPrice, exclusive: downsellPrice, exit: downsellPrice })
    .optional(),
  deliveryLink: telegramOrHttps,
  deliveryLinkBasic: telegramOrHttps,
})

export const redirectorSchema = z.object({
  slug: slugSchema,
  name: z.string().trim().min(1).max(60),
  active: z.boolean(),
  builtin: z.boolean(),
  brUrl: destinationSchema,
  intlUrl: destinationSchema,
})

export const adminConfigSchema = z.object({
  pages: z.array(salesPageSchema).max(200),
  redirectors: z.array(redirectorSchema).max(200),
})
