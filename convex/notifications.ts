import { v } from "convex/values"
import { mutation, query, type MutationCtx } from "./_generated/server"
import { authComponent, isAdminCaller, requireAdmin, requireAuth } from "./auth"

export async function pushBuyerNotification(
  ctx: MutationCtx,
  args: {
    email: string
    title: string
    body: string
    link: string
    entityType?: "enquiry" | "order"
    referenceCode?: string
  }
) {
  await ctx.db.insert("notifications", {
    recipientEmail: args.email.trim().toLowerCase(),
    recipientRole: "buyer",
    title: args.title,
    body: args.body,
    link: args.link,
    entityType: args.entityType,
    referenceCode: args.referenceCode,
    read: false,
    createdAt: new Date().toISOString(),
  })
}

export async function pushAdminNotification(
  ctx: MutationCtx,
  args: {
    title: string
    body: string
    link: string
    entityType?: "enquiry" | "order"
    referenceCode?: string
  }
) {
  await ctx.db.insert("notifications", {
    recipientRole: "admin",
    title: args.title,
    body: args.body,
    link: args.link,
    entityType: args.entityType,
    referenceCode: args.referenceCode,
    read: false,
    createdAt: new Date().toISOString(),
  })
}

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx)
    if (!user) return []
    const email = user.email.trim().toLowerCase()
    const buyerItems = await ctx.db
      .query("notifications")
      .withIndex("by_email", (q) => q.eq("recipientEmail", email))
      .order("desc")
      .take(40)

    return buyerItems
  },
})

export const listAdmin = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx)
    return ctx.db
      .query("notifications")
      .withIndex("by_role", (q) => q.eq("recipientRole", "admin"))
      .order("desc")
      .take(40)
  },
})

export const markRead = mutation({
  args: { id: v.id("notifications") },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx)
    const notif = await ctx.db.get(args.id)
    if (!notif) return

    if (notif.recipientRole === "admin") {
      const admin = await isAdminCaller(ctx)
      if (!admin) throw new Error("Forbidden")
    } else if (
      notif.recipientEmail &&
      notif.recipientEmail !== user.email.trim().toLowerCase()
    ) {
      throw new Error("Forbidden")
    }

    await ctx.db.patch(args.id, { read: true })
  },
})

export const dismiss = mutation({
  args: { id: v.id("notifications") },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx)
    const notif = await ctx.db.get(args.id)
    if (!notif) return

    if (notif.recipientRole === "admin") {
      const admin = await isAdminCaller(ctx)
      if (!admin) throw new Error("Forbidden")
    } else if (
      notif.recipientEmail &&
      notif.recipientEmail !== user.email.trim().toLowerCase()
    ) {
      throw new Error("Forbidden")
    }

    await ctx.db.delete(args.id)
  },
})

export const dismissAll = mutation({
  args: { scope: v.union(v.literal("buyer"), v.literal("admin")) },
  handler: async (ctx, args) => {
    if (args.scope === "admin") {
      await requireAdmin(ctx)
      const items = await ctx.db
        .query("notifications")
        .withIndex("by_role", (q) => q.eq("recipientRole", "admin"))
        .collect()
      for (const item of items) {
        await ctx.db.delete(item._id)
      }
      return
    }

    const user = await requireAuth(ctx)
    const email = user.email.trim().toLowerCase()
    const items = await ctx.db
      .query("notifications")
      .withIndex("by_email", (q) => q.eq("recipientEmail", email))
      .collect()
    for (const item of items) {
      await ctx.db.delete(item._id)
    }
  },
})

export const markAllRead = mutation({
  args: { scope: v.union(v.literal("buyer"), v.literal("admin")) },
  handler: async (ctx, args) => {
    if (args.scope === "admin") {
      await requireAdmin(ctx)
      const items = await ctx.db
        .query("notifications")
        .withIndex("by_role", (q) => q.eq("recipientRole", "admin"))
        .collect()
      for (const item of items) {
        if (!item.read) await ctx.db.patch(item._id, { read: true })
      }
      return
    }

    const user = await requireAuth(ctx)
    const email = user.email.trim().toLowerCase()
    const items = await ctx.db
      .query("notifications")
      .withIndex("by_email", (q) => q.eq("recipientEmail", email))
      .collect()
    for (const item of items) {
      if (!item.read) await ctx.db.patch(item._id, { read: true })
    }
  },
})
