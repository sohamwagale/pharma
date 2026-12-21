import { v } from "convex/values"
import { mutation, query, type MutationCtx } from "./_generated/server"
import { requireAdmin, requireAuth } from "./auth"
import { enquiryStatusValidator } from "./schema"
import { cleanEmail, cleanString } from "./validators"

const ENQUIRY_COUNTER_KEY = "enquiries"
const ENQUIRY_COUNTER_BASE = 843

async function nextEnquirySequence(ctx: MutationCtx): Promise<number> {
  const existing = await ctx.db
    .query("counters")
    .withIndex("by_key", (q) => q.eq("key", ENQUIRY_COUNTER_KEY))
    .unique()

  if (existing) {
    const next = existing.value + 1
    await ctx.db.patch(existing._id, { value: next })
    return next
  }

  const count = (await ctx.db.query("enquiries").collect()).length
  const next = ENQUIRY_COUNTER_BASE + count + 1
  await ctx.db.insert("counters", {
    key: ENQUIRY_COUNTER_KEY,
    value: next,
  })
  return next
}

export const list = query({
  args: {
    status: v.optional(enquiryStatusValidator),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    if (args.status) {
      return ctx.db
        .query("enquiries")
        .withIndex("by_status", (q) => q.eq("status", args.status!))
        .order("desc")
        .collect()
    }
    return ctx.db.query("enquiries").order("desc").collect()
  },
})

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireAuth(ctx)
    const targetEmail = user.email.trim().toLowerCase()
    return ctx.db
      .query("enquiries")
      .withIndex("by_email", (q) => q.eq("email", targetEmail))
      .order("desc")
      .collect()
  },
})

export const getById = query({
  args: { id: v.id("enquiries") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    return ctx.db.get(args.id)
  },
})

export const submit = mutation({
  args: {
    institutionName: v.string(),
    institutionType: v.string(),
    contactPerson: v.string(),
    contactRole: v.string(),
    email: v.string(),
    phone: v.string(),
    deliveryRegion: v.string(),
    targetDelivery: v.string(),
    primaryCategory: v.string(),
    estimatedVolume: v.string(),
    notes: v.string(),
    lineItems: v.array(
      v.object({
        sku: v.string(),
        productName: v.string(),
        quantity: v.string(),
      })
    ),
  },
  handler: async (ctx, args) => {
    if (args.lineItems.length > 100) {
      throw new Error("A single enquiry cannot exceed 100 line items.")
    }

    const sanitized = {
      institutionName: cleanString(args.institutionName, "Institution name", {
        max: 200,
      }),
      institutionType: cleanString(args.institutionType, "Institution type", {
        max: 120,
      }),
      contactPerson: cleanString(args.contactPerson, "Contact person", {
        max: 150,
      }),
      contactRole: cleanString(args.contactRole, "Contact role", {
        max: 150,
        allowEmpty: true,
      }),
      email: cleanEmail(args.email),
      phone: cleanString(args.phone, "Phone", { max: 40, allowEmpty: true }),
      deliveryRegion: cleanString(args.deliveryRegion, "Delivery region", {
        max: 200,
      }),
      targetDelivery: cleanString(args.targetDelivery, "Target delivery", {
        max: 120,
        allowEmpty: true,
      }),
      primaryCategory: cleanString(args.primaryCategory, "Primary category", {
        max: 120,
      }),
      estimatedVolume: cleanString(args.estimatedVolume, "Estimated volume", {
        max: 120,
        allowEmpty: true,
      }),
      notes: cleanString(args.notes, "Notes", { max: 3000, allowEmpty: true }),
      lineItems: args.lineItems.map((item) => ({
        sku: cleanString(item.sku, "Line item SKU", { max: 64 }),
        productName: cleanString(item.productName, "Line item product name", {
          max: 200,
        }),
        quantity: cleanString(item.quantity, "Line item quantity", { max: 80 }),
      })),
    }

    const seq = await nextEnquirySequence(ctx)
    const year = new Date().getFullYear()
    const referenceCode = `ENQ-${year}-${String(seq).padStart(4, "0")}`
    const submittedAt = new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })

    const id = await ctx.db.insert("enquiries", {
      ...sanitized,
      referenceCode,
      status: "New",
      submittedAt,
      internalNote: "",
    })

    return { id, referenceCode }
  },
})

export const updateStatus = mutation({
  args: {
    id: v.id("enquiries"),
    status: enquiryStatusValidator,
    internalNote: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    const existing = await ctx.db.get(args.id)
    if (!existing) {
      throw new Error("Enquiry not found.")
    }
    const patch: { status: typeof args.status; internalNote?: string } = {
      status: args.status,
    }
    if (args.internalNote !== undefined) {
      patch.internalNote = cleanString(args.internalNote, "Internal note", {
        max: 2000,
        allowEmpty: true,
      })
    }
    await ctx.db.patch(args.id, patch)
  },
})

export const remove = mutation({
  args: { id: v.id("enquiries") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    await ctx.db.delete(args.id)
  },
})
