import { z } from "zod"
import { destinationSchema } from "@/lib/admin/schema"

const countryCode = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{2}$/)

const idField = z
  .string()
  .trim()
  .max(40)
  .regex(/^[A-Za-z0-9_-]*$/, "Use só letras, números, hífen e sublinhado.")

const rulesSchema = z
  .object({
    devices: z.object({ mobile: z.boolean(), tablet: z.boolean(), desktop: z.boolean() }),
    countryMode: z.enum(["all", "allow", "block"]),
    countries: z.array(countryCode).max(300),
    blockBots: z.boolean(),
    blockAction: z.enum(["not-found", "redirect"]),
    redirectUrl: z.union([z.literal(""), destinationSchema]),
    noindex: z.boolean(),
  })
  .superRefine((rules, ctx) => {
    if (!rules.devices.mobile && !rules.devices.tablet && !rules.devices.desktop) {
      ctx.addIssue({ code: "custom", path: ["devices"], message: "Libere pelo menos um tipo de dispositivo." })
    }
    if (rules.countryMode === "allow" && rules.countries.length === 0) {
      ctx.addIssue({ code: "custom", path: ["countries"], message: "Informe ao menos um país ou escolha “Todos os países”." })
    }
    if (rules.blockAction === "redirect" && !rules.redirectUrl) {
      ctx.addIssue({ code: "custom", path: ["redirectUrl"], message: "Informe o link de destino do desvio." })
    }
  })

const policySchema = z.object({
  rulesMode: z.enum(["inherit", "custom"]),
  rules: rulesSchema,
  pixel: z.object({ facebook: idField, utmify: idField }),
  events: z.object({ initiateCheckout: z.boolean(), serverSide: z.boolean() }),
})

export const pageKeySchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9][a-z0-9/_-]{0,59}$/, "Caminho inválido.")

export const trafficConfigSchema = z.object({
  global: z.object({
    rules: rulesSchema,
    preserveParams: z.boolean(),
    forwardToExternal: z.boolean(),
  }),
  pages: z.record(pageKeySchema, policySchema),
})
