import { v } from "convex/values"
import { internal } from "./_generated/api"
import { mutation, query, type MutationCtx } from "./_generated/server"
import { enquiriesByStatus } from "./aggregates"
import { authComponent, requireAdmin, requireAuth } from "./auth"
import { pushAdminNotification, pushBuyerNotification } from "./notifications"
import { rateLimiter } from "./rateLimiter"
import { enquiryStatusValidator } from "./schema"
import { recordStatusEvent } from "./timeline"
import {
  assertNonNegativeNumber,
  assertPositiveNumber,
  cleanEmail,
  cleanString,
} from "./validators"

const ENQUIRY_COUNTER_KEY = "enquiries"
const ENQUIRY_COUNTER_BASE = 843
const QUOTE_COUNTER_KEY = "quotes"
const ORDER_COUNTER_KEY = "orders"

async function nextSequence(
  ctx: MutationCtx,
  key: string,
  base: number,
  fallbackCount = 0
): Promise<number> {
  const existing = await ctx.db
    .query("counters")
    .withIndex("by_key", (q) => q.eq("key", key))
    .unique()

  if (existing) {
    const next = existing.value + 1
    await ctx.db.patch(existing._id, { value: next })
    return next
  }

  const next = base + fallbackCount + 1
  await ctx.db.insert("counters", { key, value: next })
  return next
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100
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
    const user = await authComponent.safeGetAuthUser(ctx)
    if (!user) return []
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

    const existingCount = await enquiriesByStatus.count(ctx)
    await rateLimiter.limit(ctx, "enquirySubmit", {
      key: sanitized.email,
      throws: true,
    })
    await rateLimiter.limit(ctx, "enquirySubmitGlobal", { throws: true })
    const seq = await nextSequence(
      ctx,
      ENQUIRY_COUNTER_KEY,
      ENQUIRY_COUNTER_BASE,
      existingCount
    )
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
    const createdEnquiry = await ctx.db.get(id)
    if (createdEnquiry) {
      await enquiriesByStatus.insertIfDoesNotExist(ctx, createdEnquiry)
    }

    await recordStatusEvent(ctx, {
      entityType: "enquiry",
      entityId: id,
      referenceCode,
      status: "New",
      note: `Enquiry submitted by ${sanitized.institutionName} (${sanitized.lineItems.length} item(s)).`,
      actorName: sanitized.contactPerson,
      customerVisible: true,
    })

    await pushAdminNotification(ctx, {
      title: `New RFQ: ${referenceCode}`,
      body: `${sanitized.institutionName} requested a quote for ${sanitized.primaryCategory}.`,
      link: `/admin/enquiries/${id}`,
      entityType: "enquiry",
      referenceCode,
    })

    await pushBuyerNotification(ctx, {
      email: sanitized.email,
      title: `Quote request ${referenceCode} received`,
      body: `Our procurement team is reviewing your request for ${sanitized.institutionName}.`,
      link: "/my-quotes",
      entityType: "enquiry",
      referenceCode,
    })

    await ctx.scheduler.runAfter(0, internal.email.sendTransactionalEmail, {
      to: sanitized.email,
      subject: `We received your quote request (${referenceCode})`,
      html: `<p>Hi ${sanitized.contactPerson},</p><p>Thank you for submitting enquiry <strong>${referenceCode}</strong> for ${sanitized.institutionName}. Our procurement team will review it shortly.</p>`,
    })

    return { id, referenceCode }
  },
})

export const updateStatus = mutation({
  args: {
    id: v.id("enquiries"),
    status: enquiryStatusValidator,
    internalNote: v.optional(v.string()),
    customerMessage: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { user } = await requireAdmin(ctx)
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
    const updatedEnquiry = await ctx.db.get(args.id)
    if (updatedEnquiry) {
      await enquiriesByStatus.replaceOrInsert(ctx, existing, updatedEnquiry)
    }

    if (existing.status !== args.status || args.customerMessage?.trim()) {
      await recordStatusEvent(ctx, {
        entityType: "enquiry",
        entityId: args.id,
        referenceCode: existing.referenceCode,
        status: args.status,
        note: args.customerMessage?.trim() || `Status updated to ${args.status}.`,
        actorName: user.name || user.email,
        customerVisible: true,
      })

      await pushBuyerNotification(ctx, {
        email: existing.email,
        title: `${existing.referenceCode} is now ${args.status}`,
        body:
          args.customerMessage?.trim() ||
          `Your quotation enquiry status changed from ${existing.status} to ${args.status}.`,
        link: "/my-quotes",
        entityType: "enquiry",
        referenceCode: existing.referenceCode,
      })

      await ctx.scheduler.runAfter(0, internal.email.sendTransactionalEmail, {
        to: existing.email,
        subject: `Update on ${existing.referenceCode}: ${args.status}`,
        html: `<p>Hi ${existing.contactPerson},</p><p>Your quote enquiry <strong>${existing.referenceCode}</strong> status is now <strong>${args.status}</strong>.</p>${
          args.customerMessage?.trim()
            ? `<p>${args.customerMessage.trim()}</p>`
            : ""
        }`,
      })
    }
  },
})

export const sendFormalQuote = mutation({
  args: {
    id: v.id("enquiries"),
    lineItems: v.array(
      v.object({
        sku: v.string(),
        productName: v.string(),
        quantity: v.number(),
        unitPrice: v.number(),
      })
    ),
    discount: v.optional(v.number()),
    freight: v.optional(v.number()),
    validUntil: v.string(),
    terms: v.string(),
  },
  handler: async (ctx, args) => {
    const { user } = await requireAdmin(ctx)
    const enquiry = await ctx.db.get(args.id)
    if (!enquiry) throw new Error("Enquiry not found.")
    if (args.lineItems.length === 0) {
      throw new Error("Add at least one quoted line item.")
    }

    let quoteSubtotal = 0
    const computedItems = args.lineItems.map((li) => {
      assertPositiveNumber(li.quantity, "Quantity")
      assertNonNegativeNumber(li.unitPrice, "Unit price")
      const lineTotal = roundMoney(li.quantity * li.unitPrice)
      quoteSubtotal = roundMoney(quoteSubtotal + lineTotal)
      return {
        sku: cleanString(li.sku, "SKU", { max: 64 }),
        productName: cleanString(li.productName, "Product name", { max: 200 }),
        quantity: Math.floor(li.quantity),
        unitPrice: roundMoney(li.unitPrice),
        lineTotal,
      }
    })

    const quoteDiscount = roundMoney(args.discount ?? 0)
    const quoteFreight = roundMoney(args.freight ?? 0)
    assertNonNegativeNumber(quoteDiscount, "Discount")
    assertNonNegativeNumber(quoteFreight, "Freight")

    const quoteTotal = roundMoney(
      Math.max(0, quoteSubtotal - quoteDiscount + quoteFreight)
    )
    const quoteValidUntil = cleanString(args.validUntil, "Valid until date", {
      max: 40,
    })
    const quoteTerms = cleanString(args.terms, "Payment terms", { max: 200 })

    const quoteSeq = await nextSequence(ctx, QUOTE_COUNTER_KEY, 4400)
    const quoteNumber =
      enquiry.quoteNumber ??
      `QT-${new Date().getFullYear()}-${String(quoteSeq).padStart(4, "0")}`

    await ctx.db.patch(args.id, {
      status: "Quoted",
      quoteNumber,
      quoteStatus: "Sent",
      quoteLineItems: computedItems,
      quoteSubtotal,
      quoteDiscount,
      quoteFreight,
      quoteTotal,
      quoteValidUntil,
      quoteTerms,
    })

    await recordStatusEvent(ctx, {
      entityType: "enquiry",
      entityId: args.id,
      referenceCode: enquiry.referenceCode,
      status: "Quoted",
      note: `Formal quote ${quoteNumber} sent — Total $${quoteTotal.toFixed(2)} (${quoteTerms}). Valid until ${quoteValidUntil}.`,
      actorName: user.name || user.email,
      customerVisible: true,
    })

    await pushBuyerNotification(ctx, {
      email: enquiry.email,
      title: `Formal quote ${quoteNumber} is ready`,
      body: `Total $${quoteTotal.toFixed(2)} for ${enquiry.referenceCode}. Review and accept to place your order.`,
      link: "/my-quotes",
      entityType: "enquiry",
      referenceCode: enquiry.referenceCode,
    })

    await ctx.scheduler.runAfter(0, internal.email.sendTransactionalEmail, {
      to: enquiry.email,
      subject: `Formal Quote ${quoteNumber} for ${enquiry.referenceCode}`,
      html: `<p>Hi ${enquiry.contactPerson},</p><p>Your formal quote <strong>${quoteNumber}</strong> totaling <strong>$${quoteTotal.toFixed(2)}</strong> (${quoteTerms}) is ready to review in your account portal.</p><p>Valid until: ${quoteValidUntil}</p>`,
    })

    return { quoteNumber, quoteTotal }
  },
})

export const respondToQuote = mutation({
  args: {
    id: v.id("enquiries"),
    decision: v.union(v.literal("accept"), v.literal("reject")),
    poNumber: v.optional(v.string()),
    reason: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx)
    const enquiry = await ctx.db.get(args.id)
    if (!enquiry) throw new Error("Enquiry not found.")
    if (enquiry.email.trim().toLowerCase() !== user.email.trim().toLowerCase()) {
      throw new Error("Forbidden: You do not own this quote.")
    }
    if (!enquiry.quoteNumber || enquiry.quoteStatus !== "Sent") {
      throw new Error("This enquiry does not have an active quote awaiting response.")
    }

    if (args.decision === "reject") {
      await ctx.db.patch(args.id, { quoteStatus: "Rejected" })
      await recordStatusEvent(ctx, {
        entityType: "enquiry",
        entityId: args.id,
        referenceCode: enquiry.referenceCode,
        status: "Quote Rejected",
        note: args.reason?.trim() || "Buyer declined the formal quote.",
        actorName: user.name || user.email,
        customerVisible: true,
      })
      await pushAdminNotification(ctx, {
        title: `Quote ${enquiry.quoteNumber} declined`,
        body: `${enquiry.institutionName} declined quote for ${enquiry.referenceCode}.`,
        link: `/admin/enquiries/${enquiry._id}`,
        entityType: "enquiry",
        referenceCode: enquiry.referenceCode,
      })
      return { status: "Rejected" as const }
    }

    // Accept quote & automatically convert to an Order!
    const quoteItems = enquiry.quoteLineItems ?? []
    const nowIso = new Date().toISOString()
    const orderSeq = await nextSequence(ctx, ORDER_COUNTER_KEY, 1000)
    const orderNumber = `ORD-${new Date().getFullYear()}-${String(orderSeq).padStart(4, "0")}`
    const poNumber = args.poNumber?.trim() || undefined

    const allProducts = await ctx.db.query("products").collect()
    const productBySku = new Map(allProducts.map((p) => [p.sku.toUpperCase(), p]))
    const fallbackProduct = allProducts[0]
    if (!fallbackProduct) {
      throw new Error("No products exist to link order line items.")
    }

    const orderItems = quoteItems.map((qi) => {
      const matched = productBySku.get(qi.sku.toUpperCase())
      return {
        productId: (matched ?? fallbackProduct)._id,
        sku: qi.sku,
        name: qi.productName,
        quantity: qi.quantity,
        unitPrice: qi.unitPrice,
        lineTotal: qi.lineTotal,
      }
    })

    const subtotal = roundMoney(enquiry.quoteSubtotal ?? 0)
    const shippingAmount = roundMoney(enquiry.quoteFreight ?? 0)
    const totalAmount = roundMoney(enquiry.quoteTotal ?? subtotal + shippingAmount)

    const orderId = await ctx.db.insert("orders", {
      orderNumber,
      orderType: "B2B",
      status: "Confirmed",
      paymentMethod: "Purchase Order (Net 30)",
      paymentStatus: "Invoice Issued",
      poNumber,
      userId: String(user._id),
      customerName: enquiry.contactPerson,
      customerEmail: enquiry.email,
      customerPhone: enquiry.phone || "N/A",
      organization: enquiry.institutionName,
      shippingAddress: {
        line1: enquiry.deliveryRegion,
        city: "-",
        state: "-",
        postalCode: "-",
        country: "As specified on RFQ",
      },
      items: orderItems,
      subtotal,
      taxAmount: 0,
      shippingAmount,
      totalAmount,
      currency: "USD",
      notes: `Converted from ${enquiry.referenceCode} / ${enquiry.quoteNumber}`,
      createdAt: nowIso,
      sourceEnquiryId: enquiry._id,
      sourceEnquiryRef: enquiry.referenceCode,
    })

    // Deduct stock where SKU matches an inventory-tracked product
    for (const oi of orderItems) {
      const matched = productBySku.get(oi.sku.toUpperCase())
      if (matched && typeof matched.stockQuantity === "number") {
        const deduct = Math.min(matched.stockQuantity, oi.quantity)
        const newStock = matched.stockQuantity - deduct
        await ctx.db.patch(matched._id, { stockQuantity: newStock })
        if (deduct > 0) {
          await ctx.db.insert("inventoryTransactions", {
            productId: matched._id,
            sku: matched.sku,
            productName: matched.name,
            type: "OUT",
            quantityChange: -deduct,
            previousStock: matched.stockQuantity,
            newStock,
            lotNumber: matched.lotNumber,
            reference: orderNumber,
            reason: `Quote ${enquiry.quoteNumber} accepted by ${enquiry.institutionName}`,
            performedBy: user.name || user.email,
            createdAt: nowIso,
          })
        }
      }
    }

    await ctx.db.patch(args.id, {
      quoteStatus: "Accepted",
      convertedOrderId: orderId,
      convertedOrderNumber: orderNumber,
    })

    await recordStatusEvent(ctx, {
      entityType: "enquiry",
      entityId: args.id,
      referenceCode: enquiry.referenceCode,
      status: "Quote Accepted",
      note: `Accepted${poNumber ? ` (PO: ${poNumber})` : ""}. Converted to order ${orderNumber}.`,
      actorName: user.name || user.email,
      customerVisible: true,
    })

    await recordStatusEvent(ctx, {
      entityType: "order",
      entityId: orderId,
      referenceCode: orderNumber,
      status: "Confirmed",
      note: `Created from accepted quote ${enquiry.quoteNumber} (${enquiry.referenceCode}).`,
      actorName: user.name || user.email,
      customerVisible: true,
    })

    await pushAdminNotification(ctx, {
      title: `Quote accepted → ${orderNumber}`,
      body: `${enquiry.institutionName} accepted ${enquiry.quoteNumber} ($${totalAmount.toFixed(2)}).`,
      link: "/admin/orders",
      entityType: "order",
      referenceCode: orderNumber,
    })

    return { status: "Accepted" as const, orderId, orderNumber }
  },
})

export const remove = mutation({
  args: { id: v.id("enquiries") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    const existing = await ctx.db.get(args.id)
    if (existing) {
      await enquiriesByStatus.deleteIfExists(ctx, existing)
    }
    await ctx.db.delete(args.id)
  },
})
