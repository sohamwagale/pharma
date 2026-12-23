import { v } from "convex/values"
import { internal } from "./_generated/api"
import { mutation, query, type MutationCtx } from "./_generated/server"
import { ordersByStatus } from "./aggregates"
import { authComponent, requireAdmin } from "./auth"
import { pushAdminNotification, pushBuyerNotification } from "./notifications"
import { rateLimiter } from "./rateLimiter"
import {
  orderStatusValidator,
  orderTypeValidator,
  paymentMethodValidator,
  paymentStatusValidator,
} from "./schema"
import { recordStatusEvent } from "./timeline"
import { assertPositiveNumber, cleanEmail, cleanString } from "./validators"

const ORDER_COUNTER_KEY = "orders"
const TAX_RATE = 0.08
const FREE_SHIPPING_THRESHOLD = 500
const FLAT_SHIPPING_FEE = 25

async function nextOrderSequence(ctx: MutationCtx): Promise<number> {
  const existing = await ctx.db
    .query("counters")
    .withIndex("by_key", (q) => q.eq("key", ORDER_COUNTER_KEY))
    .unique()

  if (existing) {
    const next = existing.value + 1
    await ctx.db.patch(existing._id, { value: next })
    return next
  }

  const next = 1001
  await ctx.db.insert("counters", {
    key: ORDER_COUNTER_KEY,
    value: next,
  })
  return next
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100
}

export const list = query({
  args: {
    status: v.optional(orderStatusValidator),
    orderType: v.optional(orderTypeValidator),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    const items = args.status
      ? await ctx.db
          .query("orders")
          .withIndex("by_status", (q) => q.eq("status", args.status!))
          .order("desc")
          .collect()
      : args.orderType
        ? await ctx.db
            .query("orders")
            .withIndex("by_order_type", (q) =>
              q.eq("orderType", args.orderType!)
            )
            .order("desc")
            .collect()
        : await ctx.db.query("orders").order("desc").collect()

    if (args.status && args.orderType) {
      return items.filter((o) => o.orderType === args.orderType)
    }
    return items
  },
})

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx)
    if (!user) return []
    const userId = String(user._id)
    const email = user.email.trim().toLowerCase()
    const byEmail = await ctx.db
      .query("orders")
      .withIndex("by_email", (q) => q.eq("customerEmail", email))
      .order("desc")
      .collect()

    // Also include orders placed under this account's userId even if checkout email differed
    const allOrders = await ctx.db.query("orders").order("desc").collect()
    const byId = allOrders.filter(
      (o) =>
        o.userId === userId &&
        !byEmail.some((existing) => existing._id === o._id)
    )

    return [...byEmail, ...byId].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    )
  },
})

export const getById = query({
  args: { id: v.id("orders") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    return ctx.db.get(args.id)
  },
})

export const trackPublic = query({
  args: {
    orderNumber: v.string(),
    email: v.string(),
  },
  handler: async (ctx, args) => {
    const normalizedOrder = args.orderNumber.trim().toUpperCase()
    const normalizedEmail = args.email.trim().toLowerCase()
    if (!normalizedOrder || !normalizedEmail) return null

    const order = await ctx.db
      .query("orders")
      .withIndex("by_order_number", (q) => q.eq("orderNumber", normalizedOrder))
      .unique()

    if (
      !order ||
      order.customerEmail.trim().toLowerCase() !== normalizedEmail
    ) {
      return null
    }

    const events = await ctx.db
      .query("statusEvents")
      .withIndex("by_entity", (q) =>
        q.eq("entityType", "order").eq("entityId", order._id)
      )
      .order("desc")
      .collect()

    return {
      orderNumber: order.orderNumber,
      orderType: order.orderType,
      status: order.status,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      customerName: order.customerName,
      organization: order.organization,
      poNumber: order.poNumber,
      items: order.items,
      subtotal: order.subtotal,
      taxAmount: order.taxAmount,
      shippingAmount: order.shippingAmount,
      totalAmount: order.totalAmount,
      currency: order.currency,
      carrier: order.carrier,
      trackingNumber: order.trackingNumber,
      trackingUrl: order.trackingUrl,
      estimatedDelivery: order.estimatedDelivery,
      createdAt: order.createdAt,
      events: events.filter((e) => e.customerVisible),
    }
  },
})

export const placeOrder = mutation({
  args: {
    orderType: orderTypeValidator,
    paymentMethod: paymentMethodValidator,
    poNumber: v.optional(v.string()),
    customerName: v.string(),
    customerEmail: v.string(),
    customerPhone: v.string(),
    organization: v.optional(v.string()),
    shippingAddress: v.object({
      line1: v.string(),
      line2: v.optional(v.string()),
      city: v.string(),
      state: v.string(),
      postalCode: v.string(),
      country: v.string(),
    }),
    items: v.array(
      v.object({
        productId: v.id("products"),
        variantLabel: v.optional(v.string()),
        quantity: v.number(),
      })
    ),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    if (args.items.length === 0) {
      throw new Error("Your cart is empty.")
    }
    if (args.items.length > 50) {
      throw new Error("A single order cannot exceed 50 distinct line items.")
    }

    const customerName = cleanString(args.customerName, "Full name", {
      max: 150,
    })
    const customerEmail = cleanEmail(args.customerEmail)
    await rateLimiter.limit(ctx, "placeOrder", {
      key: customerEmail,
      throws: true,
    })
    const customerPhone = cleanString(args.customerPhone, "Phone number", {
      max: 40,
    })
    const organization = args.organization
      ? cleanString(args.organization, "Organization", {
          max: 200,
          allowEmpty: true,
        })
      : undefined
    const poNumber = args.poNumber
      ? cleanString(args.poNumber, "PO number", { max: 80, allowEmpty: true })
      : undefined
    const notes = args.notes
      ? cleanString(args.notes, "Order notes", { max: 2000, allowEmpty: true })
      : undefined

    const shippingAddress = {
      line1: cleanString(args.shippingAddress.line1, "Street address", {
        max: 200,
      }),
      line2: args.shippingAddress.line2
        ? cleanString(args.shippingAddress.line2, "Address line 2", {
            max: 200,
            allowEmpty: true,
          })
        : undefined,
      city: cleanString(args.shippingAddress.city, "City", { max: 120 }),
      state: cleanString(args.shippingAddress.state, "State / Province", {
        max: 120,
      }),
      postalCode: cleanString(args.shippingAddress.postalCode, "Postal code", {
        max: 32,
      }),
      country: cleanString(args.shippingAddress.country, "Country", {
        max: 120,
      }),
    }

    if (
      args.orderType === "B2B" &&
      (!organization || organization.length === 0)
    ) {
      throw new Error("Organization name is required for B2B orders.")
    }

    const maybeUser = await authComponent.safeGetAuthUser(ctx)
    const nowIso = new Date().toISOString()

    const verifiedItems: Array<{
      productId: (typeof args.items)[number]["productId"]
      sku: string
      name: string
      variantLabel?: string
      quantity: number
      unitPrice: number
      lineTotal: number
      previousStock?: number
      lotNumber?: string
    }> = []

    let subtotal = 0

    for (const item of args.items) {
      assertPositiveNumber(item.quantity, "Quantity")
      const quantity = Math.floor(item.quantity)
      if (quantity !== item.quantity) {
        throw new Error("Quantity must be a whole number.")
      }

      const product = await ctx.db.get(item.productId)
      if (!product || product.status !== "Active") {
        throw new Error("One of the products in your cart is unavailable.")
      }
      if (!product.isDirectBuyable || typeof product.price !== "number") {
        throw new Error(
          `"${product.name}" is quote-only. Please submit an RFQ instead.`
        )
      }
      if (product.expiryDate && Date.parse(product.expiryDate) < Date.now()) {
        throw new Error(
          `"${product.name}" is temporarily unavailable due to lot expiration.`
        )
      }

      if (
        typeof product.stockQuantity === "number" &&
        quantity > product.stockQuantity
      ) {
        throw new Error(
          `Insufficient stock for "${product.name}". Available: ${product.stockQuantity}.`
        )
      }

      const unitPrice = roundMoney(product.price)
      const lineTotal = roundMoney(unitPrice * quantity)
      subtotal = roundMoney(subtotal + lineTotal)

      verifiedItems.push({
        productId: product._id,
        sku: product.sku,
        name: product.name,
        variantLabel: item.variantLabel?.trim() || undefined,
        quantity,
        unitPrice,
        lineTotal,
        previousStock: product.stockQuantity,
        lotNumber: product.lotNumber,
      })
    }

    const taxAmount = roundMoney(subtotal * TAX_RATE)
    const shippingAmount =
      subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING_FEE
    const totalAmount = roundMoney(subtotal + taxAmount + shippingAmount)

    const seq = await nextOrderSequence(ctx)
    const year = new Date().getFullYear()
    const orderNumber = `ORD-${year}-${String(seq).padStart(4, "0")}`

    const paymentStatus =
      args.paymentMethod === "Purchase Order (Net 30)"
        ? "Invoice Issued"
        : "Pending"

    const orderId = await ctx.db.insert("orders", {
      orderNumber,
      orderType: args.orderType,
      status: "Pending",
      paymentMethod: args.paymentMethod,
      paymentStatus,
      poNumber: poNumber || undefined,
      userId: maybeUser ? String(maybeUser._id) : undefined,
      customerName,
      customerEmail,
      customerPhone,
      organization: organization || undefined,
      shippingAddress,
      items: verifiedItems.map(
        ({ previousStock: _ps, lotNumber: _ln, ...i }) => {
          void _ps
          void _ln
          return i
        }
      ),
      subtotal,
      taxAmount,
      shippingAmount,
      totalAmount,
      currency: "USD",
      notes: notes || undefined,
      createdAt: nowIso,
    })

    for (const line of verifiedItems) {
      if (typeof line.previousStock === "number") {
        const newStock = Math.max(0, line.previousStock - line.quantity)
        await ctx.db.patch(line.productId, { stockQuantity: newStock })
        await ctx.db.insert("inventoryTransactions", {
          productId: line.productId,
          sku: line.sku,
          productName: line.name,
          type: "OUT",
          quantityChange: -(line.previousStock - newStock),
          previousStock: line.previousStock,
          newStock,
          lotNumber: line.lotNumber,
          reference: orderNumber,
          reason: `${args.orderType} online order (${args.paymentMethod})`,
          performedBy: customerName,
          createdAt: nowIso,
        })
        const productDoc = await ctx.db.get(line.productId)
        const reorderLevel = productDoc?.reorderLevel ?? 100
        if (newStock <= reorderLevel) {
          await pushAdminNotification(ctx, {
            title:
              newStock === 0
                ? `Out of stock: ${line.sku}`
                : `Low stock alert: ${line.sku}`,
            body: `${line.name} dropped to ${newStock} units after order ${orderNumber}.`,
            link: "/admin/inventory",
          })
        }
      }
    }

    const createdOrder = await ctx.db.get(orderId)
    if (createdOrder) {
      await ordersByStatus.insertIfDoesNotExist(ctx, createdOrder)
    }

    await recordStatusEvent(ctx, {
      entityType: "order",
      entityId: orderId,
      referenceCode: orderNumber,
      status: "Pending",
      note: `${args.orderType} order placed via ${args.paymentMethod} ($${totalAmount.toFixed(2)}).`,
      actorName: customerName,
      customerVisible: true,
    })

    await pushAdminNotification(ctx, {
      title: `New ${args.orderType} order: ${orderNumber}`,
      body: `${organization || customerName} — $${totalAmount.toFixed(2)} (${verifiedItems.length} SKU(s))`,
      link: "/admin/orders",
      entityType: "order",
      referenceCode: orderNumber,
    })

    await pushBuyerNotification(ctx, {
      email: customerEmail,
      title: `Order ${orderNumber} placed`,
      body: `Total $${totalAmount.toFixed(2)}. Track live status anytime at /track.`,
      link: "/my-quotes?tab=orders",
      entityType: "order",
      referenceCode: orderNumber,
    })

    await ctx.scheduler.runAfter(0, internal.email.sendTransactionalEmail, {
      to: customerEmail,
      subject: `Order Confirmation ${orderNumber}`,
      html: `<p>Hi ${customerName},</p><p>Your ${args.orderType} order <strong>${orderNumber}</strong> totaling <strong>$${totalAmount.toFixed(2)}</strong> has been received.</p><p>Payment method: ${args.paymentMethod}</p>`,
    })

    return {
      orderId,
      orderNumber,
      subtotal,
      taxAmount,
      shippingAmount,
      totalAmount,
      paymentStatus,
      currency: "USD",
    }
  },
})

export const updateStatus = mutation({
  args: {
    id: v.id("orders"),
    status: v.optional(orderStatusValidator),
    paymentStatus: v.optional(paymentStatusValidator),
  },
  handler: async (ctx, args) => {
    const { user } = await requireAdmin(ctx)
    const existing = await ctx.db.get(args.id)
    if (!existing) {
      throw new Error("Order not found.")
    }
    const patch: {
      status?: typeof args.status
      paymentStatus?: typeof args.paymentStatus
    } = {}
    if (args.status !== undefined) patch.status = args.status
    if (args.paymentStatus !== undefined)
      patch.paymentStatus = args.paymentStatus
    await ctx.db.patch(args.id, patch)
    const updatedOrder = await ctx.db.get(args.id)
    if (updatedOrder) {
      await ordersByStatus.replaceOrInsert(ctx, existing, updatedOrder)
    }

    if (args.status && args.status !== existing.status) {
      await recordStatusEvent(ctx, {
        entityType: "order",
        entityId: args.id,
        referenceCode: existing.orderNumber,
        status: args.status,
        note: `Fulfillment status updated to ${args.status}.`,
        actorName: user.name || user.email,
        customerVisible: true,
      })
      await pushBuyerNotification(ctx, {
        email: existing.customerEmail,
        title: `Order ${existing.orderNumber} is now ${args.status}`,
        body: `Your order status changed from ${existing.status} to ${args.status}.`,
        link: "/my-quotes?tab=orders",
        entityType: "order",
        referenceCode: existing.orderNumber,
      })
      await ctx.scheduler.runAfter(0, internal.email.sendTransactionalEmail, {
        to: existing.customerEmail,
        subject: `Order ${existing.orderNumber} — ${args.status}`,
        html: `<p>Hi ${existing.customerName},</p><p>Your order <strong>${existing.orderNumber}</strong> is now <strong>${args.status}</strong>.</p>`,
      })
    }

    if (args.paymentStatus && args.paymentStatus !== existing.paymentStatus) {
      await recordStatusEvent(ctx, {
        entityType: "order",
        entityId: args.id,
        referenceCode: existing.orderNumber,
        status: `Payment: ${args.paymentStatus}`,
        note: `Payment status updated to ${args.paymentStatus}.`,
        actorName: user.name || user.email,
        customerVisible: true,
      })
      await pushBuyerNotification(ctx, {
        email: existing.customerEmail,
        title: `Payment update for ${existing.orderNumber}`,
        body: `Payment status is now ${args.paymentStatus}.`,
        link: "/my-quotes?tab=orders",
        entityType: "order",
        referenceCode: existing.orderNumber,
      })
    }
  },
})

export const updateShipping = mutation({
  args: {
    id: v.id("orders"),
    carrier: v.optional(v.string()),
    trackingNumber: v.optional(v.string()),
    trackingUrl: v.optional(v.string()),
    estimatedDelivery: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { user } = await requireAdmin(ctx)
    const existing = await ctx.db.get(args.id)
    if (!existing) throw new Error("Order not found.")

    const carrier = args.carrier?.trim() || undefined
    const trackingNumber = args.trackingNumber?.trim() || undefined
    const trackingUrl = args.trackingUrl?.trim() || undefined
    const estimatedDelivery = args.estimatedDelivery?.trim() || undefined

    await ctx.db.patch(args.id, {
      carrier,
      trackingNumber,
      trackingUrl,
      estimatedDelivery,
    })

    if (trackingNumber) {
      await recordStatusEvent(ctx, {
        entityType: "order",
        entityId: args.id,
        referenceCode: existing.orderNumber,
        status: "Shipment Updated",
        note: `Carrier: ${carrier ?? "Courier"} · Tracking #: ${trackingNumber}${estimatedDelivery ? ` · ETA: ${estimatedDelivery}` : ""}`,
        actorName: user.name || user.email,
        customerVisible: true,
      })
      await pushBuyerNotification(ctx, {
        email: existing.customerEmail,
        title: `Tracking info added for ${existing.orderNumber}`,
        body: `${carrier ?? "Carrier"} tracking #: ${trackingNumber}`,
        link: "/my-quotes?tab=orders",
        entityType: "order",
        referenceCode: existing.orderNumber,
      })
      await ctx.scheduler.runAfter(0, internal.email.sendTransactionalEmail, {
        to: existing.customerEmail,
        subject: `Tracking Details for ${existing.orderNumber}`,
        html: `<p>Hi ${existing.customerName},</p><p>Tracking details for order <strong>${existing.orderNumber}</strong>:</p><p>Carrier: ${carrier ?? "Courier"}<br/>Tracking #: <strong>${trackingNumber}</strong>${estimatedDelivery ? `<br/>Estimated delivery: ${estimatedDelivery}` : ""}</p>`,
      })
    }
  },
})
