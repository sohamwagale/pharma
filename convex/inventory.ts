import { v } from "convex/values"
import { mutation, query } from "./_generated/server"
import { requireAdmin } from "./auth"
import { inventoryTxTypeValidator } from "./schema"
import {
  assertNonNegativeNumber,
  assertPositiveNumber,
  cleanString,
} from "./validators"

export const listTransactions = query({
  args: {
    productId: v.optional(v.id("products")),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    const items = args.productId
      ? await ctx.db
          .query("inventoryTransactions")
          .withIndex("by_product", (q) => q.eq("productId", args.productId!))
          .order("desc")
          .collect()
      : await ctx.db.query("inventoryTransactions").order("desc").collect()

    return args.limit ? items.slice(0, args.limit) : items
  },
})

export const adjustStock = mutation({
  args: {
    productId: v.id("products"),
    type: inventoryTxTypeValidator,
    quantity: v.number(),
    reason: v.string(),
    reference: v.optional(v.string()),
    lotNumber: v.optional(v.string()),
    expiryDate: v.optional(v.string()),
    warehouseLocation: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { user } = await requireAdmin(ctx)
    const product = await ctx.db.get(args.productId)
    if (!product) {
      throw new Error("Product not found.")
    }

    const reason = cleanString(args.reason, "Reason", { max: 500 })
    const previousStock = product.stockQuantity ?? 0
    const previousReserved = product.reservedQuantity ?? 0
    let newStock = previousStock
    let newReserved = previousReserved
    let quantityChange = 0

    switch (args.type) {
      case "IN":
        assertPositiveNumber(args.quantity, "Restock quantity")
        quantityChange = args.quantity
        newStock = previousStock + quantityChange
        break
      case "OUT":
        assertPositiveNumber(args.quantity, "Outbound quantity")
        if (args.quantity > previousStock) {
          throw new Error(
            `Insufficient stock: requested ${args.quantity}, available ${previousStock}.`
          )
        }
        quantityChange = -args.quantity
        newStock = previousStock + quantityChange
        break
      case "ADJUSTMENT":
        // For adjustments, quantity is the absolute new stock count
        assertNonNegativeNumber(args.quantity, "Adjusted stock count")
        newStock = args.quantity
        quantityChange = newStock - previousStock
        break
      case "RESERVED":
        assertPositiveNumber(args.quantity, "Reservation quantity")
        if (args.quantity > previousStock) {
          throw new Error(
            `Insufficient stock to reserve: requested ${args.quantity}, available ${previousStock}.`
          )
        }
        quantityChange = -args.quantity
        newReserved = previousReserved + args.quantity
        newStock = previousStock + quantityChange
        break
      case "RELEASED":
        assertPositiveNumber(args.quantity, "Release quantity")
        if (args.quantity > previousReserved) {
          throw new Error(
            `Cannot release ${args.quantity}: only ${previousReserved} units are currently reserved.`
          )
        }
        quantityChange = args.quantity
        newReserved = previousReserved - args.quantity
        newStock = previousStock + quantityChange
        break
    }

    const nowIso = new Date().toISOString()
    await ctx.db.patch(args.productId, {
      stockQuantity: newStock,
      reservedQuantity: newReserved,
      ...(args.lotNumber ? { lotNumber: args.lotNumber.trim() } : {}),
      ...(args.expiryDate ? { expiryDate: args.expiryDate.trim() } : {}),
      ...(args.warehouseLocation
        ? { warehouseLocation: args.warehouseLocation.trim() }
        : {}),
      ...(args.type === "IN" ? { lastRestockedAt: nowIso } : {}),
    })

    const txId = await ctx.db.insert("inventoryTransactions", {
      productId: args.productId,
      sku: product.sku,
      productName: product.name,
      type: args.type,
      quantityChange,
      previousStock,
      newStock,
      lotNumber: args.lotNumber?.trim() ?? product.lotNumber,
      reference: args.reference?.trim(),
      reason,
      performedBy: user.name || user.email,
      createdAt: nowIso,
    })

    return { txId, previousStock, newStock, newReserved }
  },
})

export const updateInventoryMeta = mutation({
  args: {
    productId: v.id("products"),
    reorderLevel: v.optional(v.number()),
    unitCost: v.optional(v.number()),
    lotNumber: v.optional(v.string()),
    expiryDate: v.optional(v.string()),
    warehouseLocation: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    const product = await ctx.db.get(args.productId)
    if (!product) {
      throw new Error("Product not found.")
    }
    if (args.reorderLevel !== undefined) {
      assertNonNegativeNumber(args.reorderLevel, "Reorder level")
    }
    if (args.unitCost !== undefined) {
      assertNonNegativeNumber(args.unitCost, "Unit cost")
    }
    const { productId, ...patch } = args
    await ctx.db.patch(productId, patch)
  },
})
