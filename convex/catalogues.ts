import { ShardedCounter } from "@convex-dev/sharded-counter"
import { v } from "convex/values"
import { components } from "./_generated/api"
import { mutation, query } from "./_generated/server"
import { requireAdmin } from "./auth"
import { rateLimiter } from "./rateLimiter"
import { catalogueStatusValidator, categorySlugValidator } from "./schema"

export const catalogueDownloads = new ShardedCounter<string>(
  components.shardedCounter,
  { defaultShards: 8 }
)

export const list = query({
  args: {},
  handler: async (ctx) => {
    const items = await ctx.db.query("catalogues").order("desc").collect()
    return Promise.all(
      items.map(async (item) => {
        const sharded = await catalogueDownloads.count(ctx, String(item._id))
        return {
          ...item,
          downloads: item.downloads + Math.round(sharded),
          fileUrl: item.storageId
            ? ((await ctx.storage.getUrl(item.storageId)) ?? item.fileUrl)
            : item.fileUrl,
        }
      })
    )
  },
})

export const listPublished = query({
  args: {},
  handler: async (ctx) => {
    const items = await ctx.db
      .query("catalogues")
      .withIndex("by_status", (q) => q.eq("status", "Published"))
      .collect()
    return Promise.all(
      items.map(async (item) => {
        const sharded = await catalogueDownloads.count(ctx, String(item._id))
        return {
          ...item,
          downloads: item.downloads + Math.round(sharded),
          fileUrl: item.storageId
            ? ((await ctx.storage.getUrl(item.storageId)) ?? item.fileUrl)
            : item.fileUrl,
        }
      })
    )
  },
})

export const create = mutation({
  args: {
    title: v.string(),
    categoryScope: v.string(),
    categorySlug: v.optional(categorySlugValidator),
    edition: v.string(),
    version: v.string(),
    fileSize: v.string(),
    pageCount: v.number(),
    downloads: v.number(),
    description: v.string(),
    previewImage: v.string(),
    status: catalogueStatusValidator,
    updatedAt: v.string(),
    storageId: v.optional(v.id("_storage")),
    fileUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    const fileUrl = args.storageId
      ? ((await ctx.storage.getUrl(args.storageId)) ?? args.fileUrl)
      : args.fileUrl
    return ctx.db.insert("catalogues", { ...args, fileUrl })
  },
})

export const update = mutation({
  args: {
    id: v.id("catalogues"),
    title: v.optional(v.string()),
    categoryScope: v.optional(v.string()),
    categorySlug: v.optional(categorySlugValidator),
    edition: v.optional(v.string()),
    version: v.optional(v.string()),
    fileSize: v.optional(v.string()),
    pageCount: v.optional(v.number()),
    downloads: v.optional(v.number()),
    description: v.optional(v.string()),
    previewImage: v.optional(v.string()),
    status: v.optional(catalogueStatusValidator),
    updatedAt: v.optional(v.string()),
    storageId: v.optional(v.id("_storage")),
    fileUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    const { id, ...patch } = args
    const existing = await ctx.db.get(id)
    if (!existing) {
      throw new Error("Catalogue not found.")
    }

    if (
      patch.storageId &&
      existing.storageId &&
      existing.storageId !== patch.storageId
    ) {
      await ctx.storage.delete(existing.storageId).catch(() => {})
    }

    const fileUrl = patch.storageId
      ? ((await ctx.storage.getUrl(patch.storageId)) ?? patch.fileUrl)
      : patch.fileUrl
    await ctx.db.patch(id, {
      ...patch,
      ...(fileUrl !== undefined ? { fileUrl } : {}),
    })
  },
})

export const remove = mutation({
  args: { id: v.id("catalogues") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    const existing = await ctx.db.get(args.id)
    if (!existing) {
      throw new Error("Catalogue not found.")
    }
    if (existing.storageId) {
      await ctx.storage.delete(existing.storageId).catch(() => {})
    }
    await catalogueDownloads.reset(ctx, String(args.id))
    await ctx.db.delete(args.id)
  },
})

export const incrementDownload = mutation({
  args: { id: v.id("catalogues") },
  handler: async (ctx, args) => {
    await rateLimiter.limit(ctx, "incrementDownload", {
      key: String(args.id),
      throws: true,
    })
    const catalogue = await ctx.db.get(args.id)
    if (!catalogue) {
      throw new Error("Catalogue not found")
    }
    await catalogueDownloads.inc(ctx, String(args.id))
  },
})
