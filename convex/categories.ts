import { v } from "convex/values"
import { mutation, query } from "./_generated/server"
import { requireAdmin } from "./auth"
import { categorySlugValidator, publishStatusValidator } from "./schema"

export const list = query({
  args: {},
  handler: async (ctx) => {
    return ctx.db.query("categories").withIndex("by_order").collect()
  },
})

export const listPublished = query({
  args: {},
  handler: async (ctx) => {
    const items = await ctx.db
      .query("categories")
      .withIndex("by_status", (q) => q.eq("status", "Published"))
      .collect()
    return items.sort((a, b) => a.order - b.order)
  },
})

export const getBySlug = query({
  args: { slug: categorySlugValidator },
  handler: async (ctx, args) => {
    return ctx.db
      .query("categories")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .unique()
  },
})

export const create = mutation({
  args: {
    slug: categorySlugValidator,
    name: v.string(),
    shortName: v.string(),
    tagline: v.string(),
    description: v.string(),
    image: v.string(),
    skuCount: v.number(),
    order: v.number(),
    featured: v.boolean(),
    status: publishStatusValidator,
    subcategories: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    const existing = await ctx.db
      .query("categories")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first()
    if (existing) {
      throw new Error(`Category "${args.slug}" already exists.`)
    }
    return ctx.db.insert("categories", args)
  },
})

export const update = mutation({
  args: {
    id: v.id("categories"),
    name: v.optional(v.string()),
    shortName: v.optional(v.string()),
    tagline: v.optional(v.string()),
    description: v.optional(v.string()),
    image: v.optional(v.string()),
    skuCount: v.optional(v.number()),
    order: v.optional(v.number()),
    featured: v.optional(v.boolean()),
    status: v.optional(publishStatusValidator),
    subcategories: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    const { id, ...patch } = args
    await ctx.db.patch(id, patch)
  },
})

export const remove = mutation({
  args: { id: v.id("categories") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    const category = await ctx.db.get(args.id)
    if (!category) {
      throw new Error("Category not found.")
    }
    const attachedProduct = await ctx.db
      .query("products")
      .withIndex("by_category", (q) => q.eq("categorySlug", category.slug))
      .first()
    if (attachedProduct) {
      throw new Error(
        `Cannot delete "${category.name}" while products are assigned to it. Reassign or delete those products first.`
      )
    }
    await ctx.db.delete(args.id)
  },
})
