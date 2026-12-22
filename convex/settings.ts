import { v } from "convex/values"
import { mutation, query, type MutationCtx } from "./_generated/server"
import { requireAdmin } from "./auth"

const DEFAULT_KEY = "default"

export const DEFAULT_APP_SETTINGS = {
  key: DEFAULT_KEY,
  legalName: "Lumera Medical Pvt. Ltd.",
  brandName: "Lumera Medical",
  tendersEmail: "tenders@lumera-medical.com",
  hotline: "+1 (800) 555-0194",
  headquartersAddress:
    "4800 Medical Logistics Parkway, Suite 300, Columbus, OH 43215",
  operatingHours: "Mon–Fri · 08:00–18:00 EST",
  defaultCurrency: "USD",
  isoCertNumber: "ISO 13485:2016 · QMS-44821",
  isoCertExpiry: "2028-12-31",
  defaultReorderLevel: 100,
  expiryWarningDays: 120,
  warehouseZones: [
    "Zone A · Syringes & Cleanroom",
    "Zone B · CSSD Sterilization",
    "Zone C · Disposables & PPE",
    "Zone D · Hospital Linen",
    "Zone E · Surgical Vault",
  ],
  autoReserveOnQuote: false,
  quoteSlaHours: 48,
  rfqPrefix: "ENQ",
  allowedUnits: ["Cases", "Boxes", "Packs", "Units", "Pallets"],
  institutionTypes: [
    "Hospital / Medical Center",
    "Pharmaceutical Manufacturer",
    "Clinic / Nursing Home",
    "Medical Equipment Distributor",
  ],
  adminAlertEmails: ["tenders@lumera-medical.com"],
  alertOnNewRfq: true,
  alertOnLowStock: true,
  alertOnExpiringLot: true,
  webhookUrl: "",
  requireAdmin2FA: false,
  updatedAt: "2026-12-22T00:00:00.000Z",
}

export async function logAudit(
  ctx: MutationCtx,
  input: {
    actorId: string
    actorEmail: string
    actorRole: string
    action: string
    entityType: string
    entityId?: string
    summary: string
    metadata?: Record<string, unknown>
  }
) {
  await ctx.db.insert("auditLogs", {
    actorId: input.actorId,
    actorEmail: input.actorEmail,
    actorRole: input.actorRole,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId,
    summary: input.summary,
    metadata: input.metadata ? JSON.stringify(input.metadata) : undefined,
    createdAt: new Date().toISOString(),
  })
}

export const getPublic = query({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db
      .query("appSettings")
      .withIndex("by_key", (q) => q.eq("key", DEFAULT_KEY))
      .unique()
    const s = existing ?? DEFAULT_APP_SETTINGS
    return {
      brandName: s.brandName,
      legalName: s.legalName,
      tendersEmail: s.tendersEmail,
      hotline: s.hotline,
      headquartersAddress: s.headquartersAddress,
      operatingHours: s.operatingHours,
      defaultCurrency: s.defaultCurrency,
      isoCertNumber: s.isoCertNumber,
      isoCertExpiry: s.isoCertExpiry,
      defaultReorderLevel: s.defaultReorderLevel,
      expiryWarningDays: s.expiryWarningDays,
      quoteSlaHours: s.quoteSlaHours,
      allowedUnits: s.allowedUnits,
      institutionTypes: s.institutionTypes,
    }
  },
})

export const getAdmin = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx)
    const existing = await ctx.db
      .query("appSettings")
      .withIndex("by_key", (q) => q.eq("key", DEFAULT_KEY))
      .unique()
    return existing ?? DEFAULT_APP_SETTINGS
  },
})

export const update = mutation({
  args: {
    legalName: v.optional(v.string()),
    brandName: v.optional(v.string()),
    tendersEmail: v.optional(v.string()),
    hotline: v.optional(v.string()),
    headquartersAddress: v.optional(v.string()),
    operatingHours: v.optional(v.string()),
    defaultCurrency: v.optional(v.string()),
    isoCertNumber: v.optional(v.string()),
    isoCertExpiry: v.optional(v.string()),
    defaultReorderLevel: v.optional(v.number()),
    expiryWarningDays: v.optional(v.number()),
    warehouseZones: v.optional(v.array(v.string())),
    autoReserveOnQuote: v.optional(v.boolean()),
    quoteSlaHours: v.optional(v.number()),
    rfqPrefix: v.optional(v.string()),
    allowedUnits: v.optional(v.array(v.string())),
    institutionTypes: v.optional(v.array(v.string())),
    adminAlertEmails: v.optional(v.array(v.string())),
    alertOnNewRfq: v.optional(v.boolean()),
    alertOnLowStock: v.optional(v.boolean()),
    alertOnExpiringLot: v.optional(v.boolean()),
    webhookUrl: v.optional(v.string()),
    requireAdmin2FA: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const { user, role } = await requireAdmin(ctx)
    const existing = await ctx.db
      .query("appSettings")
      .withIndex("by_key", (q) => q.eq("key", DEFAULT_KEY))
      .unique()

    const now = new Date().toISOString()
    if (existing) {
      await ctx.db.patch(existing._id, { ...args, updatedAt: now })
    } else {
      await ctx.db.insert("appSettings", {
        ...DEFAULT_APP_SETTINGS,
        ...args,
        updatedAt: now,
      })
    }

    await logAudit(ctx, {
      actorId: String(user._id),
      actorEmail: user.email,
      actorRole: role,
      action: "settings.update",
      entityType: "appSettings",
      entityId: DEFAULT_KEY,
      summary: `Updated system settings (${Object.keys(args).join(", ")})`,
    })
  },
})

export const listAuditLogs = query({
  args: {
    entityType: v.optional(v.string()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    const rows = args.entityType
      ? await ctx.db
          .query("auditLogs")
          .withIndex("by_entity", (q) => q.eq("entityType", args.entityType!))
          .order("desc")
          .collect()
      : await ctx.db.query("auditLogs").order("desc").collect()
    return rows.slice(0, args.limit ?? 100)
  },
})

export const getSystemHealth = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx)
    const [products, categories, catalogues, enquiries, messages, users, logs] =
      await Promise.all([
        ctx.db.query("products").collect(),
        ctx.db.query("categories").collect(),
        ctx.db.query("catalogues").collect(),
        ctx.db.query("enquiries").collect(),
        ctx.db.query("contactMessages").collect(),
        ctx.db.query("userProfiles").collect(),
        ctx.db.query("auditLogs").collect(),
      ])
    return {
      products: products.length,
      categories: categories.length,
      catalogues: catalogues.length,
      enquiries: enquiries.length,
      messages: messages.length,
      users: users.length,
      auditLogs: logs.length,
      checkedAt: new Date().toISOString(),
    }
  },
})
