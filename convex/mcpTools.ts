import { vMcpUser } from "@convex-dev/mcp"
import { ConvexError, v } from "convex/values"
import { internal } from "./_generated/api"
import {
  internalMutation,
  internalQuery,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server"
import { enquiriesByStatus } from "./aggregates"
import { authComponent, getUserProfile } from "./auth"
import { pushAdminNotification, pushBuyerNotification } from "./notifications"
import { rateLimiter } from "./rateLimiter"
import { enquiryStatusValidator, orderStatusValidator } from "./schema"
import { recordStatusEvent } from "./timeline"
import { cleanString } from "./validators"

const DEFAULT_LIMIT = 20
const MAX_LIMIT = 100
const ENQUIRY_COUNTER_KEY = "enquiries"
const ENQUIRY_COUNTER_BASE = 843

function clampLimit(limit?: number): number {
  if (limit === undefined || !Number.isFinite(limit)) return DEFAULT_LIMIT
  return Math.max(1, Math.min(MAX_LIMIT, Math.floor(limit)))
}

async function resolveMcpActor(
  ctx: QueryCtx | MutationCtx,
  userId: string
): Promise<{ userId: string; email: string; name: string }> {
  const user = await authComponent.getAnyUserById(ctx, userId)
  if (!user) {
    throw new ConvexError("Authenticated user account was not found.")
  }
  const profile = await getUserProfile(ctx, userId)
  if (profile && profile.isActive === false) {
    throw new ConvexError("Account suspended. Contact an administrator.")
  }
  const email = user.email.trim().toLowerCase()
  const name = profile?.name || user.name || email.split("@")[0] || "Buyer"
  return { userId, email, name }
}

function assertScope(scopes: string[], required: string) {
  if (!scopes.includes(required)) {
    throw new ConvexError(`Missing required scope: ${required}`)
  }
}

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

  const next = ENQUIRY_COUNTER_BASE + 1
  await ctx.db.insert("counters", { key: ENQUIRY_COUNTER_KEY, value: next })
  return next
}

export const searchProductsForMcp = internalQuery({
  args: {
    user: vMcpUser(v.string()),
    query: v.optional(v.string()),
    categorySlug: v.optional(v.string()),
    directBuyableOnly: v.optional(v.boolean()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    assertScope(args.user.scopes, "catalog:read")
    await resolveMcpActor(ctx, args.user.userId)
    const limit = clampLimit(args.limit)

    const q = args.query?.trim()
    const matches = q
      ? await ctx.db
          .query("products")
          .withSearchIndex("search_products", (s) => {
            let expr = s.search("name", q).eq("status", "Active")
            if (args.categorySlug) {
              expr = expr.eq("categorySlug", args.categorySlug)
            }
            if (args.directBuyableOnly) {
              expr = expr.eq("isDirectBuyable", true)
            }
            return expr
          })
          .take(limit)
      : args.categorySlug
        ? (
            await ctx.db
              .query("products")
              .withIndex("by_category", (qIdx) =>
                qIdx.eq("categorySlug", args.categorySlug!)
              )
              .take(limit * 2)
          )
            .filter(
              (p) =>
                p.status === "Active" &&
                (!args.directBuyableOnly || p.isDirectBuyable)
            )
            .slice(0, limit)
        : (
            await ctx.db
              .query("products")
              .withIndex("by_status", (qIdx) => qIdx.eq("status", "Active"))
              .take(limit * 2)
          )
            .filter((p) => !args.directBuyableOnly || p.isDirectBuyable)
            .slice(0, limit)

    return {
      products: matches.map((p) => ({
        id: String(p._id),
        slug: p.slug,
        sku: p.sku,
        name: p.name,
        categoryName: p.categoryName,
        moq: p.moq,
        packSize: p.packSize,
        price: p.price ?? null,
        currency: p.currency ?? "USD",
        isDirectBuyable: Boolean(p.isDirectBuyable),
        inStock:
          p.stockQuantity === undefined ? null : p.stockQuantity > 0,
      })),
      totalMatched: matches.length,
    }
  },
})

export const getProductForMcp = internalQuery({
  args: {
    user: vMcpUser(v.string()),
    slug: v.optional(v.string()),
    sku: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    assertScope(args.user.scopes, "catalog:read")
    await resolveMcpActor(ctx, args.user.userId)

    const slug = args.slug?.trim()
    const sku = args.sku?.trim()
    if (!slug && !sku) {
      throw new ConvexError(
        "Provide either `slug` or `sku`. Use `search_products` to find one."
      )
    }

    const product = slug
      ? await ctx.db
          .query("products")
          .withIndex("by_slug", (q) => q.eq("slug", slug))
          .unique()
      : await ctx.db
          .query("products")
          .withIndex("by_sku", (q) => q.eq("sku", sku!))
          .unique()

    if (!product || product.status !== "Active") {
      throw new ConvexError(
        `No active product found for ${slug ? `slug "${slug}"` : `SKU "${sku}"`}. Call search_products to browse available items.`
      )
    }

    return {
      id: String(product._id),
      slug: product.slug,
      sku: product.sku,
      name: product.name,
      categoryName: product.categoryName,
      subcategory: product.subcategory,
      complianceBadge: product.complianceBadge,
      sterilizationMethod: product.sterilizationMethod,
      description: product.fullDescription.slice(0, 2000),
      moq: product.moq,
      packSize: product.packSize,
      price: product.price ?? null,
      currency: product.currency ?? "USD",
      isDirectBuyable: Boolean(product.isDirectBuyable),
      variants: product.variants.map((vr) => ({
        id: vr.id,
        label: vr.label,
        sku: vr.sku,
      })),
      specifications: product.specifications.map((sp) => ({
        label: sp.label,
        value: sp.value,
      })),
      clinicalApplications: product.clinicalApplications,
    }
  },
})

export const listCategoriesForMcp = internalQuery({
  args: {
    user: vMcpUser(v.string()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    assertScope(args.user.scopes, "catalog:read")
    await resolveMcpActor(ctx, args.user.userId)
    const limit = clampLimit(args.limit)

    const items = await ctx.db
      .query("categories")
      .withIndex("by_status", (q) => q.eq("status", "Published"))
      .collect()

    items.sort((a, b) => a.order - b.order)

    return {
      categories: items.slice(0, limit).map((c) => ({
        slug: c.slug,
        name: c.name,
        shortName: c.shortName,
        tagline: c.tagline,
        skuCount: c.skuCount,
        subcategories: c.subcategories,
      })),
    }
  },
})

export const listCataloguesForMcp = internalQuery({
  args: {
    user: vMcpUser(v.string()),
    categorySlug: v.optional(v.string()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    assertScope(args.user.scopes, "catalog:read")
    await resolveMcpActor(ctx, args.user.userId)
    const limit = clampLimit(args.limit)

    const items = await ctx.db
      .query("catalogues")
      .withIndex("by_status", (q) => q.eq("status", "Published"))
      .collect()

    const filtered = args.categorySlug
      ? items.filter((c) => c.categorySlug === args.categorySlug)
      : items

    return {
      catalogues: await Promise.all(
        filtered.slice(0, limit).map(async (c) => ({
          id: String(c._id),
          title: c.title,
          categoryScope: c.categoryScope,
          edition: c.edition,
          version: c.version,
          pageCount: c.pageCount,
          fileSize: c.fileSize,
          fileUrl: c.storageId
            ? (await ctx.storage.getUrl(c.storageId)) ?? c.fileUrl ?? null
            : c.fileUrl ?? null,
        }))
      ),
    }
  },
})

export const listMyEnquiriesForMcp = internalQuery({
  args: {
    user: vMcpUser(v.string()),
    status: v.optional(enquiryStatusValidator),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    assertScope(args.user.scopes, "enquiries:read")
    const actor = await resolveMcpActor(ctx, args.user.userId)
    const limit = clampLimit(args.limit)

    const items = await ctx.db
      .query("enquiries")
      .withIndex("by_email", (q) => q.eq("email", actor.email))
      .order("desc")
      .collect()

    const filtered = args.status
      ? items.filter((e) => e.status === args.status)
      : items

    return {
      enquiries: filtered.slice(0, limit).map((e) => ({
        id: String(e._id),
        referenceCode: e.referenceCode,
        status: e.status,
        institutionName: e.institutionName,
        primaryCategory: e.primaryCategory,
        quoteNumber: e.quoteNumber ?? null,
        quoteStatus: e.quoteStatus ?? null,
        quoteTotal: e.quoteTotal ?? null,
        submittedAt: e.submittedAt,
        itemCount: e.lineItems.length,
      })),
    }
  },
})

export const getEnquiryForMcp = internalQuery({
  args: {
    user: vMcpUser(v.string()),
    id: v.string(),
  },
  handler: async (ctx, args) => {
    assertScope(args.user.scopes, "enquiries:read")
    const actor = await resolveMcpActor(ctx, args.user.userId)

    const enquiryId = ctx.db.normalizeId("enquiries", args.id)
    if (!enquiryId) {
      throw new ConvexError(
        `No enquiry with id "${args.id}". Call list_my_enquiries to find valid IDs.`
      )
    }

    const enquiry = await ctx.db.get("enquiries", enquiryId)
    if (!enquiry || enquiry.email !== actor.email) {
      throw new ConvexError(`No enquiry with id "${args.id}".`)
    }

    return {
      id: String(enquiry._id),
      referenceCode: enquiry.referenceCode,
      status: enquiry.status,
      institutionName: enquiry.institutionName,
      institutionType: enquiry.institutionType,
      deliveryRegion: enquiry.deliveryRegion,
      targetDelivery: enquiry.targetDelivery,
      primaryCategory: enquiry.primaryCategory,
      estimatedVolume: enquiry.estimatedVolume,
      submittedAt: enquiry.submittedAt,
      notes: enquiry.notes,
      lineItems: enquiry.lineItems,
      quoteNumber: enquiry.quoteNumber ?? null,
      quoteStatus: enquiry.quoteStatus ?? null,
      quoteLineItems: enquiry.quoteLineItems ?? [],
      quoteSubtotal: enquiry.quoteSubtotal ?? null,
      quoteDiscount: enquiry.quoteDiscount ?? null,
      quoteFreight: enquiry.quoteFreight ?? null,
      quoteTotal: enquiry.quoteTotal ?? null,
      quoteValidUntil: enquiry.quoteValidUntil ?? null,
      quoteTerms: enquiry.quoteTerms ?? null,
      convertedOrderNumber: enquiry.convertedOrderNumber ?? null,
    }
  },
})

export const submitEnquiryForMcp = internalMutation({
  args: {
    user: vMcpUser(v.string()),
    institutionName: v.string(),
    institutionType: v.string(),
    contactPerson: v.optional(v.string()),
    contactRole: v.optional(v.string()),
    phone: v.optional(v.string()),
    deliveryRegion: v.string(),
    targetDelivery: v.optional(v.string()),
    primaryCategory: v.string(),
    estimatedVolume: v.optional(v.string()),
    notes: v.optional(v.string()),
    lineItems: v.array(
      v.object({
        sku: v.string(),
        productName: v.string(),
        quantity: v.string(),
      })
    ),
  },
  handler: async (ctx, args) => {
    assertScope(args.user.scopes, "enquiries:write")
    const actor = await resolveMcpActor(ctx, args.user.userId)

    if (args.lineItems.length === 0) {
      throw new ConvexError("Include at least one line item in the enquiry.")
    }
    if (args.lineItems.length > 100) {
      throw new ConvexError("A single enquiry cannot exceed 100 line items.")
    }

    const sanitized = {
      institutionName: cleanString(args.institutionName, "Institution name", {
        max: 200,
      }),
      institutionType: cleanString(args.institutionType, "Institution type", {
        max: 120,
      }),
      contactPerson: cleanString(
        args.contactPerson ?? actor.name,
        "Contact person",
        { max: 150 }
      ),
      contactRole: cleanString(args.contactRole ?? "", "Contact role", {
        max: 150,
        allowEmpty: true,
      }),
      email: actor.email,
      phone: cleanString(args.phone ?? "", "Phone", {
        max: 40,
        allowEmpty: true,
      }),
      deliveryRegion: cleanString(args.deliveryRegion, "Delivery region", {
        max: 200,
      }),
      targetDelivery: cleanString(
        args.targetDelivery ?? "",
        "Target delivery",
        { max: 120, allowEmpty: true }
      ),
      primaryCategory: cleanString(args.primaryCategory, "Primary category", {
        max: 120,
      }),
      estimatedVolume: cleanString(
        args.estimatedVolume ?? "",
        "Estimated volume",
        { max: 120, allowEmpty: true }
      ),
      notes: cleanString(args.notes ?? "", "Notes", {
        max: 3000,
        allowEmpty: true,
      }),
      lineItems: args.lineItems.map((item) => ({
        sku: cleanString(item.sku, "Line item SKU", { max: 64 }),
        productName: cleanString(item.productName, "Line item product name", {
          max: 200,
        }),
        quantity: cleanString(item.quantity, "Line item quantity", { max: 80 }),
      })),
    }

    const seq = await nextEnquirySequence(ctx)
    await rateLimiter.limit(ctx, "enquirySubmit", {
      key: actor.email,
      throws: true,
    })
    await rateLimiter.limit(ctx, "enquirySubmitGlobal", { throws: true })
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

    const createdEnquiry = await ctx.db.get("enquiries", id)
    if (createdEnquiry) {
      await enquiriesByStatus.insertIfDoesNotExist(ctx, createdEnquiry)
    }

    await recordStatusEvent(ctx, {
      entityType: "enquiry",
      entityId: id,
      referenceCode,
      status: "New",
      note: `Enquiry submitted via MCP agent by ${sanitized.institutionName} (${sanitized.lineItems.length} item(s)).`,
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

    return {
      id: String(id),
      referenceCode,
      status: "New" as const,
    }
  },
})

export const listMyOrdersForMcp = internalQuery({
  args: {
    user: vMcpUser(v.string()),
    status: v.optional(orderStatusValidator),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    assertScope(args.user.scopes, "orders:read")
    const actor = await resolveMcpActor(ctx, args.user.userId)
    const limit = clampLimit(args.limit)

    const [byEmail, byUserId] = await Promise.all([
      ctx.db
        .query("orders")
        .withIndex("by_email", (q) => q.eq("customerEmail", actor.email))
        .order("desc")
        .collect(),
      ctx.db
        .query("orders")
        .withIndex("by_userId", (q) => q.eq("userId", actor.userId))
        .order("desc")
        .collect(),
    ])

    const seen = new Set<string>()
    const merged = [...byEmail, ...byUserId]
      .filter((o) => {
        const key = String(o._id)
        if (seen.has(key)) return false
        seen.add(key)
        return true
      })
      .filter((o) => (args.status ? o.status === args.status : true))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))

    return {
      orders: merged.slice(0, limit).map((o) => ({
        id: String(o._id),
        orderNumber: o.orderNumber,
        orderType: o.orderType,
        status: o.status,
        paymentStatus: o.paymentStatus,
        totalAmount: o.totalAmount,
        currency: o.currency,
        createdAt: o.createdAt,
        trackingNumber: o.trackingNumber ?? null,
      })),
    }
  },
})

export const getOrderForMcp = internalQuery({
  args: {
    user: vMcpUser(v.string()),
    id: v.string(),
  },
  handler: async (ctx, args) => {
    assertScope(args.user.scopes, "orders:read")
    const actor = await resolveMcpActor(ctx, args.user.userId)

    const orderId = ctx.db.normalizeId("orders", args.id)
    if (!orderId) {
      throw new ConvexError(
        `No order with id "${args.id}". Call list_my_orders to find valid IDs.`
      )
    }

    const order = await ctx.db.get("orders", orderId)
    if (
      !order ||
      (order.userId !== actor.userId && order.customerEmail !== actor.email)
    ) {
      throw new ConvexError(`No order with id "${args.id}".`)
    }

    return {
      id: String(order._id),
      orderNumber: order.orderNumber,
      orderType: order.orderType,
      status: order.status,
      paymentStatus: order.paymentStatus,
      poNumber: order.poNumber ?? null,
      items: order.items.map((item) => ({
        sku: item.sku,
        name: item.name,
        variantLabel: item.variantLabel ?? null,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        lineTotal: item.lineTotal,
      })),
      subtotal: order.subtotal,
      taxAmount: order.taxAmount,
      shippingAmount: order.shippingAmount,
      totalAmount: order.totalAmount,
      currency: order.currency,
      carrier: order.carrier ?? null,
      trackingNumber: order.trackingNumber ?? null,
      trackingUrl: order.trackingUrl ?? null,
      estimatedDelivery: order.estimatedDelivery ?? null,
      createdAt: order.createdAt,
    }
  },
})
