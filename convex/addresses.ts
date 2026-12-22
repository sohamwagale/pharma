import { v } from "convex/values"
import { mutation, query } from "./_generated/server"
import { authComponent, requireAuth } from "./auth"

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx)
    if (!user) return []
    return ctx.db
      .query("savedAddresses")
      .withIndex("by_userId", (q) => q.eq("userId", String(user._id)))
      .order("desc")
      .collect()
  },
})

export const create = mutation({
  args: {
    label: v.string(),
    recipientName: v.string(),
    address: v.string(),
    region: v.string(),
    dockNotes: v.optional(v.string()),
    isDefault: v.boolean(),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx)
    const userId = String(user._id)
    const existing = await ctx.db
      .query("savedAddresses")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .collect()

    const shouldBeDefault = args.isDefault || existing.length === 0
    if (shouldBeDefault) {
      for (const addr of existing) {
        if (addr.isDefault) {
          await ctx.db.patch(addr._id, { isDefault: false })
        }
      }
    }

    return ctx.db.insert("savedAddresses", {
      userId,
      label: args.label,
      recipientName: args.recipientName,
      address: args.address,
      region: args.region,
      dockNotes: args.dockNotes,
      isDefault: shouldBeDefault,
      createdAt: new Date().toISOString(),
    })
  },
})

export const update = mutation({
  args: {
    id: v.id("savedAddresses"),
    label: v.optional(v.string()),
    recipientName: v.optional(v.string()),
    address: v.optional(v.string()),
    region: v.optional(v.string()),
    dockNotes: v.optional(v.string()),
    isDefault: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx)
    const userId = String(user._id)
    const doc = await ctx.db.get(args.id)
    if (!doc || doc.userId !== userId) {
      throw new Error("Address not found.")
    }

    if (args.isDefault) {
      const others = await ctx.db
        .query("savedAddresses")
        .withIndex("by_userId", (q) => q.eq("userId", userId))
        .collect()
      for (const addr of others) {
        if (addr._id !== args.id && addr.isDefault) {
          await ctx.db.patch(addr._id, { isDefault: false })
        }
      }
    }

    const { id, ...patch } = args
    await ctx.db.patch(id, patch)
  },
})

export const remove = mutation({
  args: { id: v.id("savedAddresses") },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx)
    const doc = await ctx.db.get(args.id)
    if (!doc || doc.userId !== String(user._id)) {
      throw new Error("Address not found.")
    }
    await ctx.db.delete(args.id)
  },
})
