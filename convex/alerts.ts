import { internalMutation } from "./_generated/server"
import { pushAdminNotification } from "./notifications"

export const runOperationalChecks = internalMutation({
  args: {},
  handler: async (ctx) => {
    const settings = await ctx.db
      .query("appSettings")
      .withIndex("by_key", (q) => q.eq("key", "global"))
      .unique()

    const expiryWarningDays = settings?.expiryWarningDays ?? 90
    const alertOnExpiringLot = settings?.alertOnExpiringLot ?? true
    const alertOnLowStock = settings?.alertOnLowStock ?? true
    const quoteSlaHours = settings?.quoteSlaHours ?? 48

    const now = Date.now()
    let expiringLots = 0
    let lowStockProducts = 0
    let overdueQuotes = 0

    if (alertOnExpiringLot) {
      const horizon = now + expiryWarningDays * 24 * 60 * 60 * 1000
      const activeBatches = await ctx.db
        .query("inventoryBatches")
        .withIndex("by_status", (q) => q.eq("status", "Active"))
        .collect()

      for (const batch of activeBatches) {
        const expMs = Date.parse(batch.expiryDate)
        if (Number.isFinite(expMs) && expMs <= horizon) {
          expiringLots += 1
        }
      }

      if (expiringLots > 0) {
        await pushAdminNotification(ctx, {
          title: `${expiringLots} batch(es) expiring within ${expiryWarningDays} days`,
          body: "Review inventory batches scheduled to expire soon.",
          link: "/admin/inventory",
        })
      }
    }

    if (alertOnLowStock) {
      const defaultReorder = settings?.defaultReorderLevel ?? 10
      const activeProducts = await ctx.db
        .query("products")
        .withIndex("by_status", (q) => q.eq("status", "Active"))
        .collect()

      for (const product of activeProducts) {
        if (product.stockQuantity === undefined) continue
        const reorder = product.reorderLevel ?? defaultReorder
        if (product.stockQuantity <= reorder) {
          lowStockProducts += 1
        }
      }

      if (lowStockProducts > 0) {
        await pushAdminNotification(ctx, {
          title: `${lowStockProducts} SKU(s) at or below reorder level`,
          body: "Check stock levels and restock low-inventory products.",
          link: "/admin/inventory",
        })
      }
    }

    const slaCutoff = now - quoteSlaHours * 60 * 60 * 1000
    const openEnquiries = await ctx.db
      .query("enquiries")
      .withIndex("by_status", (q) => q.eq("status", "New"))
      .collect()

    for (const enquiry of openEnquiries) {
      if (enquiry._creationTime < slaCutoff) {
        overdueQuotes += 1
      }
    }

    if (overdueQuotes > 0) {
      await pushAdminNotification(ctx, {
        title: `${overdueQuotes} RFQ(s) past ${quoteSlaHours}h SLA`,
        body: "Pending enquiries are waiting for initial review.",
        link: "/admin/enquiries",
      })
    }

    return { expiringLots, lowStockProducts, overdueQuotes }
  },
})
