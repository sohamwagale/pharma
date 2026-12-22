import { v } from "convex/values"
import { mutation, query } from "./_generated/server"
import { requireAuth } from "./auth"
import { rateLimiter } from "./rateLimiter"

const optionsValidator = v.object({
  groupByCategory: v.boolean(),
  includeCover: v.boolean(),
  includeSummaryTable: v.boolean(),
  includeImages: v.boolean(),
  includeFullSpecs: v.boolean(),
  includeApplications: v.boolean(),
  includeQuantities: v.boolean(),
  includeApprovalPage: v.boolean(),
  pageSize: v.union(v.literal("A4"), v.literal("LETTER")),
  note: v.optional(v.string()),
})

const itemValidator = v.object({
  sku: v.string(),
  productName: v.string(),
  variantLabel: v.optional(v.string()),
  categoryName: v.string(),
  quantity: v.string(),
  unit: v.string(),
})

function makeShareToken(): string {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")
}

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireAuth(ctx)
    const rows = await ctx.db
      .query("customCatalogues")
      .withIndex("by_owner", (q) => q.eq("ownerUserId", String(user._id)))
      .order("desc")
      .collect()

    return Promise.all(
      rows.map(async (row) => ({
        ...row,
        fileUrl: row.storageId
          ? ((await ctx.storage.getUrl(row.storageId)) ?? row.fileUrl)
          : row.fileUrl,
      }))
    )
  },
})

export const getByShareToken = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const doc = await ctx.db
      .query("customCatalogues")
      .withIndex("by_shareToken", (q) => q.eq("shareToken", args.token))
      .unique()

    if (!doc || !doc.isPublicShare) return null

    const fileUrl = doc.storageId
      ? ((await ctx.storage.getUrl(doc.storageId)) ?? doc.fileUrl)
      : doc.fileUrl

    return {
      _id: doc._id,
      referenceCode: doc.referenceCode,
      title: doc.title,
      preparedFor: doc.preparedFor,
      options: doc.options,
      itemsSnapshot: doc.itemsSnapshot,
      fileUrl,
      fileSizeBytes: doc.fileSizeBytes,
      createdAt: doc.createdAt,
    }
  },
})

export const create = mutation({
  args: {
    title: v.string(),
    preparedFor: v.string(),
    enquiryId: v.optional(v.id("enquiries")),
    isPublicShare: v.boolean(),
    options: optionsValidator,
    itemsSnapshot: v.array(itemValidator),
    storageId: v.optional(v.id("_storage")),
    fileSizeBytes: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx)
    const userId = String(user._id)

    await rateLimiter.limit(ctx, "createCustomCatalogue", {
      key: userId,
      throws: true,
    })

    const counterKey = `custom_catalogue_${new Date().getFullYear()}`
    const existingCounter = await ctx.db
      .query("counters")
      .withIndex("by_key", (q) => q.eq("key", counterKey))
      .unique()

    const nextNum = (existingCounter?.value ?? 0) + 1
    if (existingCounter) {
      await ctx.db.patch(existingCounter._id, { value: nextNum })
    } else {
      await ctx.db.insert("counters", { key: counterKey, value: nextNum })
    }

    const referenceCode = `CAT-${new Date().getFullYear()}-${String(nextNum).padStart(4, "0")}`
    const shareToken = makeShareToken()
    const fileUrl = args.storageId
      ? ((await ctx.storage.getUrl(args.storageId)) ?? undefined)
      : undefined
    const now = new Date().toISOString()

    const id = await ctx.db.insert("customCatalogues", {
      referenceCode,
      title: args.title.trim(),
      ownerUserId: userId,
      ownerEmail: user.email,
      preparedFor: args.preparedFor.trim(),
      enquiryId: args.enquiryId,
      shareToken,
      isPublicShare: args.isPublicShare,
      options: args.options,
      itemsSnapshot: args.itemsSnapshot,
      storageId: args.storageId,
      fileUrl,
      fileSizeBytes: args.fileSizeBytes,
      createdAt: now,
      updatedAt: now,
    })

    return { id, referenceCode, shareToken, fileUrl }
  },
})

export const toggleShare = mutation({
  args: {
    id: v.id("customCatalogues"),
    isPublicShare: v.boolean(),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx)
    const doc = await ctx.db.get(args.id)
    if (!doc || doc.ownerUserId !== String(user._id)) {
      throw new Error("Custom catalogue not found.")
    }
    await ctx.db.patch(args.id, {
      isPublicShare: args.isPublicShare,
      updatedAt: new Date().toISOString(),
    })
  },
})

export const remove = mutation({
  args: { id: v.id("customCatalogues") },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx)
    const doc = await ctx.db.get(args.id)
    if (!doc || doc.ownerUserId !== String(user._id)) {
      throw new Error("Custom catalogue not found.")
    }
    if (doc.storageId) {
      await ctx.storage.delete(doc.storageId).catch(() => {})
    }
    await ctx.db.delete(args.id)
  },
})
