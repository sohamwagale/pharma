import { v } from "convex/values"
import { mutation, query } from "./_generated/server"
import { requireAdmin } from "./auth"

const DEFAULT_KEY = "default"

export const get = query({
  args: {},
  handler: async (ctx) => {
    return ctx.db
      .query("siteContent")
      .withIndex("by_key", (q) => q.eq("key", DEFAULT_KEY))
      .unique()
  },
})

export const upsert = mutation({
  args: {
    utilityAnnouncement: v.string(),
    procurementHotline: v.string(),
    heroBadge: v.string(),
    heroHeadline: v.string(),
    heroSubheadline: v.string(),
    heroPrimaryCta: v.string(),
    heroSecondaryCta: v.string(),
    aboutHeadline: v.string(),
    aboutDescription: v.string(),
    contactEmail: v.string(),
    headquartersAddress: v.string(),
    operatingHours: v.string(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    const existing = await ctx.db
      .query("siteContent")
      .withIndex("by_key", (q) => q.eq("key", DEFAULT_KEY))
      .unique()

    if (existing) {
      await ctx.db.patch(existing._id, args)
      return existing._id
    }

    return ctx.db.insert("siteContent", {
      key: DEFAULT_KEY,
      ...args,
    })
  },
})
