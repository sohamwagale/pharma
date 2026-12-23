import { v } from "convex/values"
import { mutation, query } from "./_generated/server"
import { requireAdmin } from "./auth"
import { pushAdminNotification } from "./notifications"
import { batchStatusValidator, inventoryTxTypeValidator } from "./schema"
import {
  assertNonNegativeNumber,
  assertPositiveNumber,
  cleanString,
} from "./validators"

function isExpiredDate(expiryDate?: string): boolean {
  if (!expiryDate) return false
  const parsed = Date.parse(expiryDate)
  if (Number.isNaN(parsed)) return false
  return parsed < Date.now()
}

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

export const listBatches = query({
  args: {
    productId: v.optional(v.id("products")),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    const batches = args.productId
      ? await ctx.db
          .query("inventoryBatches")
          .withIndex("by_product", (q) => q.eq("productId", args.productId!))
          .collect()
      : await ctx.db.query("inventoryBatches").collect()

    // FEFO sort: soonest expiry first
    return batches.sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))
  },
})

export const addBatch = mutation({
  args: {
    productId: v.id("products"),
    lotNumber: v.string(),
    expiryDate: v.string(),
    quantity: v.number(),
    unitCost: v.number(),
    warehouseLocation: v.string(),
    reference: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { user } = await requireAdmin(ctx)
    const product = await ctx.db.get(args.productId)
    if (!product) throw new Error("Product not found.")

    assertPositiveNumber(args.quantity, "Batch quantity")
    assertNonNegativeNumber(args.unitCost, "Unit cost")
    const lotNumber = cleanString(args.lotNumber, "Lot number", { max: 80 })
    const expiryDate = cleanString(args.expiryDate, "Expiry date", { max: 40 })
    const warehouseLocation = cleanString(
      args.warehouseLocation,
      "Warehouse location",
      { max: 120 }
    )
    const qty = Math.floor(args.quantity)
    const nowIso = new Date().toISOString()

    const status = isExpiredDate(expiryDate) ? "Expired" : "Active"
    const batchId = await ctx.db.insert("inventoryBatches", {
      productId: args.productId,
      sku: product.sku,
      lotNumber,
      expiryDate,
      quantity: qty,
      reservedQuantity: 0,
      unitCost: args.unitCost,
      warehouseLocation,
      status,
      createdAt: nowIso,
    })

    const previousStock = product.stockQuantity ?? 0
    const newStock = previousStock + qty
    await ctx.db.patch(args.productId, {
      stockQuantity: newStock,
      lotNumber,
      expiryDate:
        !product.expiryDate || expiryDate < product.expiryDate
          ? expiryDate
          : product.expiryDate,
      warehouseLocation,
      unitCost: args.unitCost,
      lastRestockedAt: nowIso,
    })

    await ctx.db.insert("inventoryTransactions", {
      productId: args.productId,
      sku: product.sku,
      productName: product.name,
      type: "IN",
      quantityChange: qty,
      previousStock,
      newStock,
      lotNumber,
      reference: args.reference?.trim() || "NEW-BATCH",
      reason: `Received new lot ${lotNumber} (exp: ${expiryDate})`,
      performedBy: user.name || user.email,
      createdAt: nowIso,
    })

    return { batchId, newStock }
  },
})

export const updateBatchStatus = mutation({
  args: {
    batchId: v.id("inventoryBatches"),
    status: batchStatusValidator,
    reason: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { user } = await requireAdmin(ctx)
    const batch = await ctx.db.get(args.batchId)
    if (!batch) throw new Error("Batch not found.")
    const product = await ctx.db.get(batch.productId)
    if (!product) throw new Error("Parent product not found.")

    const prevStatus = batch.status
    await ctx.db.patch(args.batchId, { status: args.status })

    const nowIso = new Date().toISOString()
    // Adjust parent available stock if transitioning into/out of Active
    let stockDelta = 0
    if (prevStatus === "Active" && args.status !== "Active") {
      stockDelta = -batch.quantity
    } else if (prevStatus !== "Active" && args.status === "Active") {
      stockDelta = batch.quantity
    }

    const previousStock = product.stockQuantity ?? 0
    const newStock = Math.max(0, previousStock + stockDelta)
    if (stockDelta !== 0) {
      await ctx.db.patch(product._id, { stockQuantity: newStock })
    }

    await ctx.db.insert("inventoryTransactions", {
      productId: product._id,
      sku: product.sku,
      productName: product.name,
      type: args.status === "Quarantined" ? "QUARANTINE" : "META_UPDATE",
      quantityChange: newStock - previousStock,
      previousStock,
      newStock,
      lotNumber: batch.lotNumber,
      reference: `LOT-${batch.lotNumber}`,
      reason:
        args.reason?.trim() ||
        `Batch ${batch.lotNumber} status: ${prevStatus} → ${args.status}`,
      performedBy: user.name || user.email,
      createdAt: nowIso,
    })
  },
})

export const seedBatchesFromProducts = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx)
    const products = await ctx.db.query("products").collect()
    let created = 0
    const nowIso = new Date().toISOString()

    for (const product of products) {
      const existing = await ctx.db
        .query("inventoryBatches")
        .withIndex("by_product", (q) => q.eq("productId", product._id))
        .first()
      if (existing) continue

      const qty = product.stockQuantity ?? 0
      const expiry = product.expiryDate ?? "2030-06-30"
      const status =
        qty <= 0 ? "Depleted" : isExpiredDate(expiry) ? "Expired" : "Active"

      await ctx.db.insert("inventoryBatches", {
        productId: product._id,
        sku: product.sku,
        lotNumber: product.lotNumber ?? `LOT-2026-${product.sku.slice(-3)}`,
        expiryDate: expiry,
        quantity: qty,
        reservedQuantity: product.reservedQuantity ?? 0,
        unitCost: product.unitCost ?? 0,
        warehouseLocation: product.warehouseLocation ?? "Zone A · Unassigned",
        status,
        createdAt: nowIso,
      })
      created++
    }
    return { totalProducts: products.length, created }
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
        if (isExpiredDate(args.expiryDate ?? product.expiryDate)) {
          throw new Error(
            `Lot ${product.lotNumber ?? product.sku} is expired and blocked from dispatch. Use Expired Write-off instead.`
          )
        }
        if (args.quantity > previousStock) {
          throw new Error(
            `Insufficient stock: requested ${args.quantity}, available ${previousStock}.`
          )
        }
        quantityChange = -args.quantity
        newStock = previousStock + quantityChange
        break
      case "ADJUSTMENT":
        assertNonNegativeNumber(args.quantity, "Adjusted stock count")
        newStock = args.quantity
        quantityChange = newStock - previousStock
        break
      case "RESERVED":
        assertPositiveNumber(args.quantity, "Reservation quantity")
        if (isExpiredDate(product.expiryDate)) {
          throw new Error(
            `Lot ${product.lotNumber ?? product.sku} is expired and cannot be reserved.`
          )
        }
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
      case "QUARANTINE":
      case "EXPIRED_WRITEOFF":
        assertPositiveNumber(args.quantity, "Quantity")
        if (args.quantity > previousStock) {
          throw new Error(
            `Insufficient stock: requested ${args.quantity}, available ${previousStock}.`
          )
        }
        quantityChange = -args.quantity
        newStock = previousStock + quantityChange
        break
      case "META_UPDATE":
        throw new Error("Use updateInventoryMeta for metadata edits.")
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

    // Automatic low-stock / out-of-stock admin alert
    const reorderLevel = product.reorderLevel ?? 100
    if (quantityChange < 0 && newStock <= reorderLevel) {
      await pushAdminNotification(ctx, {
        title:
          newStock === 0
            ? `Out of stock: ${product.sku}`
            : `Low stock alert: ${product.sku}`,
        body: `${product.name} is at ${newStock} units (reorder threshold: ${reorderLevel}).`,
        link: "/admin/inventory",
      })
    }

    return { txId, previousStock, newStock, newReserved }
  },
})

export const updateInventoryMeta = mutation({
  args: {
    productId: v.id("products"),
    reorderLevel: v.optional(v.number()),
    unitCost: v.optional(v.number()),
    price: v.optional(v.number()),
    isDirectBuyable: v.optional(v.boolean()),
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
    if (args.reorderLevel !== undefined) {
      assertNonNegativeNumber(args.reorderLevel, "Reorder level")
    }
    if (args.unitCost !== undefined) {
      assertNonNegativeNumber(args.unitCost, "Unit cost")
    }
    if (args.price !== undefined) {
      assertNonNegativeNumber(args.price, "List price")
    }

    const { productId, ...patch } = args
    const changes: string[] = []
    if (
      patch.reorderLevel !== undefined &&
      patch.reorderLevel !== product.reorderLevel
    ) {
      changes.push(
        `reorder ${product.reorderLevel ?? 100}→${patch.reorderLevel}`
      )
    }
    if (patch.unitCost !== undefined && patch.unitCost !== product.unitCost) {
      changes.push(`cost $${product.unitCost ?? 0}→$${patch.unitCost}`)
    }
    if (patch.price !== undefined && patch.price !== product.price) {
      changes.push(`price $${product.price ?? 0}→$${patch.price}`)
    }
    if (
      patch.isDirectBuyable !== undefined &&
      patch.isDirectBuyable !== product.isDirectBuyable
    ) {
      changes.push(
        `directBuy ${String(Boolean(product.isDirectBuyable))}→${String(patch.isDirectBuyable)}`
      )
    }
    if (
      patch.lotNumber !== undefined &&
      patch.lotNumber !== product.lotNumber
    ) {
      changes.push(`lot ${product.lotNumber ?? "—"}→${patch.lotNumber}`)
    }
    if (
      patch.expiryDate !== undefined &&
      patch.expiryDate !== product.expiryDate
    ) {
      changes.push(`expiry ${product.expiryDate ?? "—"}→${patch.expiryDate}`)
    }
    if (
      patch.warehouseLocation !== undefined &&
      patch.warehouseLocation !== product.warehouseLocation
    ) {
      changes.push(
        `loc ${product.warehouseLocation ?? "—"}→${patch.warehouseLocation}`
      )
    }

    await ctx.db.patch(productId, patch)

    if (changes.length > 0) {
      const stock = product.stockQuantity ?? 0
      await ctx.db.insert("inventoryTransactions", {
        productId,
        sku: product.sku,
        productName: product.name,
        type: "META_UPDATE",
        quantityChange: 0,
        previousStock: stock,
        newStock: stock,
        lotNumber: patch.lotNumber ?? product.lotNumber,
        reference: "META-EDIT",
        reason: `Metadata updated: ${changes.join(", ")}`,
        performedBy: user.name || user.email,
        createdAt: new Date().toISOString(),
      })
    }
  },
})
