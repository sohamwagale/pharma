import { TableAggregate } from "@convex-dev/aggregate"
import { components } from "./_generated/api"
import type { DataModel, Doc } from "./_generated/dataModel"
import { internalMutation, query } from "./_generated/server"
import { requireAdmin } from "./auth"

export const enquiriesByStatus = new TableAggregate<{
  Key: [Doc<"enquiries">["status"], number]
  DataModel: DataModel
  TableName: "enquiries"
}>(components.aggregate, {
  name: "enquiriesByStatus",
  sortKey: (doc) => [doc.status, doc._creationTime],
})

export const ordersByStatus = new TableAggregate<{
  Key: [Doc<"orders">["status"], number]
  DataModel: DataModel
  TableName: "orders"
}>(components.aggregate, {
  name: "ordersByStatus",
  sortKey: (doc) => [doc.status, doc._creationTime],
  sumValue: (doc) => doc.totalAmount,
})

export const productsByCategory = new TableAggregate<{
  Key: [Doc<"products">["categorySlug"], Doc<"products">["status"]]
  DataModel: DataModel
  TableName: "products"
}>(components.aggregate, {
  name: "productsByCategory",
  sortKey: (doc) => [doc.categorySlug, doc.status],
})

export const getDashboardMetrics = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx)

    const [
      totalEnquiries,
      newEnquiries,
      inReviewEnquiries,
      quotedEnquiries,
      archivedEnquiries,
      totalOrders,
      totalRevenue,
      pendingOrders,
      confirmedOrders,
      processingOrders,
      shippedOrders,
      deliveredOrders,
      cancelledOrders,
      totalProducts,
    ] = await Promise.all([
      enquiriesByStatus.count(ctx),
      enquiriesByStatus.count(ctx, { bounds: { prefix: ["New"] } }),
      enquiriesByStatus.count(ctx, { bounds: { prefix: ["In Review"] } }),
      enquiriesByStatus.count(ctx, { bounds: { prefix: ["Quoted"] } }),
      enquiriesByStatus.count(ctx, { bounds: { prefix: ["Archived"] } }),
      ordersByStatus.count(ctx),
      ordersByStatus.sum(ctx),
      ordersByStatus.count(ctx, { bounds: { prefix: ["Pending"] } }),
      ordersByStatus.count(ctx, { bounds: { prefix: ["Confirmed"] } }),
      ordersByStatus.count(ctx, { bounds: { prefix: ["Processing"] } }),
      ordersByStatus.count(ctx, { bounds: { prefix: ["Shipped"] } }),
      ordersByStatus.count(ctx, { bounds: { prefix: ["Delivered"] } }),
      ordersByStatus.count(ctx, { bounds: { prefix: ["Cancelled"] } }),
      productsByCategory.count(ctx),
    ])

    return {
      enquiries: {
        total: totalEnquiries,
        new: newEnquiries,
        inReview: inReviewEnquiries,
        quoted: quotedEnquiries,
        archived: archivedEnquiries,
      },
      orders: {
        total: totalOrders,
        revenue: Math.round(totalRevenue * 100) / 100,
        pending: pendingOrders,
        confirmed: confirmedOrders,
        processing: processingOrders,
        shipped: shippedOrders,
        delivered: deliveredOrders,
        cancelled: cancelledOrders,
      },
      products: {
        total: totalProducts,
      },
    }
  },
})

/**
 * One-time safe backfill for existing documents into all TableAggregates.
 * Run with: npx convex run aggregates:backfillAggregates
 */
export const backfillAggregates = internalMutation({
  args: {},
  handler: async (ctx) => {
    const [enquiries, orders, products] = await Promise.all([
      ctx.db.query("enquiries").collect(),
      ctx.db.query("orders").collect(),
      ctx.db.query("products").collect(),
    ])

    for (const doc of enquiries) {
      await enquiriesByStatus.insertIfDoesNotExist(ctx, doc)
    }
    for (const doc of orders) {
      await ordersByStatus.insertIfDoesNotExist(ctx, doc)
    }
    for (const doc of products) {
      await productsByCategory.insertIfDoesNotExist(ctx, doc)
    }

    return {
      enquiries: enquiries.length,
      orders: orders.length,
      products: products.length,
    }
  },
})
