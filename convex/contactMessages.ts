import { v } from "convex/values"
import { mutation, query } from "./_generated/server"
import { requireAdmin } from "./auth"
import { rateLimiter } from "./rateLimiter"
import { contactMessageStatusValidator } from "./schema"
import { cleanEmail, cleanString } from "./validators"

export const list = query({
  args: {
    status: v.optional(contactMessageStatusValidator),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    if (args.status) {
      return ctx.db
        .query("contactMessages")
        .withIndex("by_status", (q) => q.eq("status", args.status!))
        .order("desc")
        .collect()
    }
    return ctx.db.query("contactMessages").order("desc").collect()
  },
})

export const submit = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    organization: v.string(),
    message: v.string(),
  },
  handler: async (ctx, args) => {
    const sanitized = {
      name: cleanString(args.name, "Name", { max: 150 }),
      email: cleanEmail(args.email),
      organization: cleanString(args.organization, "Organization", {
        max: 200,
        allowEmpty: true,
      }),
      message: cleanString(args.message, "Message", { min: 5, max: 3000 }),
    }
    await rateLimiter.limit(ctx, "contactSubmit", {
      key: sanitized.email,
      throws: true,
    })
    await rateLimiter.limit(ctx, "contactSubmitGlobal", { throws: true })
    const submittedAt = new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })
    return ctx.db.insert("contactMessages", {
      ...sanitized,
      status: "New",
      submittedAt,
    })
  },
})

export const updateStatus = mutation({
  args: {
    id: v.id("contactMessages"),
    status: contactMessageStatusValidator,
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    await ctx.db.patch(args.id, { status: args.status })
  },
})

export const remove = mutation({
  args: {
    id: v.id("contactMessages"),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    await ctx.db.delete(args.id)
  },
})
