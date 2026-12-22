import { v } from "convex/values"
import { mutation, query } from "./_generated/server"
import { requireAdmin, requireAuth } from "./auth"
import { rateLimiter } from "./rateLimiter"

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const { user } = await requireAdmin(ctx)
    await rateLimiter.limit(ctx, "generateUploadUrl", {
      key: String(user._id),
      throws: true,
    })
    return await ctx.storage.generateUploadUrl()
  },
})

export const generateAvatarUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await requireAuth(ctx)
    await rateLimiter.limit(ctx, "generateUploadUrl", {
      key: String(user._id),
      throws: true,
    })
    return await ctx.storage.generateUploadUrl()
  },
})

export const resolveAvatarUrl = mutation({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, args) => {
    await requireAuth(ctx)
    return await ctx.storage.getUrl(args.storageId)
  },
})

export const getUrl = query({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, args) => {
    return await ctx.storage.getUrl(args.storageId)
  },
})

export const resolveUploadedUrl = mutation({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    return await ctx.storage.getUrl(args.storageId)
  },
})

export const deleteFile = mutation({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    await ctx.storage.delete(args.storageId)
  },
})
