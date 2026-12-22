import { createTool, McpServer, type FunctionCtx } from "@convex-dev/mcp"
import type { GenericCtx } from "@convex-dev/better-auth"
import { v } from "convex/values"
import { components, internal } from "./_generated/api"
import type { DataModel } from "./_generated/dataModel"
import { authComponent, getUserProfile } from "./auth"
import { enquiryStatusValidator, orderStatusValidator } from "./schema"

const tool = createTool<string>()

const consentUrl =
  process.env.MCP_CONSENT_URL ??
  `${process.env.SITE_URL ?? "http://localhost:3000"}/connect`

export const mcp: McpServer<string> = new McpServer(components.mcp, {
  name: "pharma-portal",
  title: "Pharma Procurement Portal",
  version: "1.0.0",
  consentUrl,
  instructions:
    "Use `search_products` or `list_categories` to find SKUs and slugs before calling `get_product` or `submit_enquiry`. Use `list_my_enquiries` and `list_my_orders` to obtain IDs before calling `get_enquiry` or `get_order`. All enquiry and order tools are scoped strictly to the signed-in buyer.",
  scopes: {
    "catalog:read": "Browse active products, categories, and PDF catalogues",
    "enquiries:read": "View your RFQ enquiries and formal quotes",
    "enquiries:write": "Submit new B2B RFQ enquiries on your behalf",
    "orders:read": "View your orders and shipment tracking details",
  },
  tools: {
    search_products: tool({
      title: "Search products",
      description:
        "Search active products by name, SKU, category, or direct-buyable flag. Returns up to `limit` matches (default 20, max 100).",
      args: {
        query: v.optional(v.string()),
        categorySlug: v.optional(v.string()),
        directBuyableOnly: v.optional(v.boolean()),
        limit: v.optional(v.number()),
      },
      returns: v.object({
        products: v.array(
          v.object({
            id: v.string(),
            slug: v.string(),
            sku: v.string(),
            name: v.string(),
            categoryName: v.string(),
            moq: v.string(),
            packSize: v.string(),
            price: v.union(v.number(), v.null()),
            currency: v.string(),
            isDirectBuyable: v.boolean(),
            inStock: v.union(v.boolean(), v.null()),
          })
        ),
        totalMatched: v.number(),
      }),
      annotations: { readOnlyHint: true, idempotentHint: true },
      scope: "catalog:read",
      handler: (ctx, args, user) =>
        ctx.runQuery(internal.mcpTools.searchProductsForMcp, { user, ...args }),
    }),

    get_product: tool({
      title: "Get product details",
      description:
        "Get full specifications, variants, compliance badge, sterilization method, and clinical applications for an active product by slug or SKU.",
      args: {
        slug: v.optional(v.string()),
        sku: v.optional(v.string()),
      },
      returns: v.object({
        id: v.string(),
        slug: v.string(),
        sku: v.string(),
        name: v.string(),
        categoryName: v.string(),
        subcategory: v.string(),
        complianceBadge: v.string(),
        sterilizationMethod: v.string(),
        description: v.string(),
        moq: v.string(),
        packSize: v.string(),
        price: v.union(v.number(), v.null()),
        currency: v.string(),
        isDirectBuyable: v.boolean(),
        variants: v.array(
          v.object({ id: v.string(), label: v.string(), sku: v.string() })
        ),
        specifications: v.array(
          v.object({ label: v.string(), value: v.string() })
        ),
        clinicalApplications: v.array(v.string()),
      }),
      annotations: { readOnlyHint: true, idempotentHint: true },
      scope: "catalog:read",
      handler: (ctx, args, user) =>
        ctx.runQuery(internal.mcpTools.getProductForMcp, { user, ...args }),
    }),

    list_categories: tool({
      title: "List categories",
      description:
        "List published product categories with their SKU counts and subcategories.",
      args: {
        limit: v.optional(v.number()),
      },
      returns: v.object({
        categories: v.array(
          v.object({
            slug: v.string(),
            name: v.string(),
            shortName: v.string(),
            tagline: v.string(),
            skuCount: v.number(),
            subcategories: v.array(v.string()),
          })
        ),
      }),
      annotations: { readOnlyHint: true, idempotentHint: true },
      scope: "catalog:read",
      handler: (ctx, args, user) =>
        ctx.runQuery(internal.mcpTools.listCategoriesForMcp, { user, ...args }),
    }),

    list_catalogues: tool({
      title: "List PDF catalogues",
      description:
        "List published downloadable PDF catalogues, optionally filtered by category slug.",
      args: {
        categorySlug: v.optional(v.string()),
        limit: v.optional(v.number()),
      },
      returns: v.object({
        catalogues: v.array(
          v.object({
            id: v.string(),
            title: v.string(),
            categoryScope: v.string(),
            edition: v.string(),
            version: v.string(),
            pageCount: v.number(),
            fileSize: v.string(),
            fileUrl: v.union(v.string(), v.null()),
          })
        ),
      }),
      annotations: { readOnlyHint: true, idempotentHint: true },
      scope: "catalog:read",
      handler: (ctx, args, user) =>
        ctx.runQuery(internal.mcpTools.listCataloguesForMcp, { user, ...args }),
    }),

    list_my_enquiries: tool({
      title: "List my enquiries",
      description:
        "List the signed-in buyer's B2B RFQ enquiries and quote status summaries, newest first.",
      args: {
        status: v.optional(enquiryStatusValidator),
        limit: v.optional(v.number()),
      },
      returns: v.object({
        enquiries: v.array(
          v.object({
            id: v.string(),
            referenceCode: v.string(),
            status: v.string(),
            institutionName: v.string(),
            primaryCategory: v.string(),
            quoteNumber: v.union(v.string(), v.null()),
            quoteStatus: v.union(v.string(), v.null()),
            quoteTotal: v.union(v.number(), v.null()),
            submittedAt: v.string(),
            itemCount: v.number(),
          })
        ),
      }),
      annotations: { readOnlyHint: true, idempotentHint: true },
      scope: "enquiries:read",
      handler: (ctx, args, user) =>
        ctx.runQuery(internal.mcpTools.listMyEnquiriesForMcp, { user, ...args }),
    }),

    get_enquiry: tool({
      title: "Get enquiry details",
      description:
        "Get full line items and formal quote details for one of the signed-in buyer's enquiries by ID.",
      args: {
        id: v.string(),
      },
      returns: v.object({
        id: v.string(),
        referenceCode: v.string(),
        status: v.string(),
        institutionName: v.string(),
        institutionType: v.string(),
        deliveryRegion: v.string(),
        targetDelivery: v.string(),
        primaryCategory: v.string(),
        estimatedVolume: v.string(),
        submittedAt: v.string(),
        notes: v.string(),
        lineItems: v.array(
          v.object({
            sku: v.string(),
            productName: v.string(),
            quantity: v.string(),
          })
        ),
        quoteNumber: v.union(v.string(), v.null()),
        quoteStatus: v.union(v.string(), v.null()),
        quoteLineItems: v.array(
          v.object({
            sku: v.string(),
            productName: v.string(),
            quantity: v.number(),
            unitPrice: v.number(),
            lineTotal: v.number(),
          })
        ),
        quoteSubtotal: v.union(v.number(), v.null()),
        quoteDiscount: v.union(v.number(), v.null()),
        quoteFreight: v.union(v.number(), v.null()),
        quoteTotal: v.union(v.number(), v.null()),
        quoteValidUntil: v.union(v.string(), v.null()),
        quoteTerms: v.union(v.string(), v.null()),
        convertedOrderNumber: v.union(v.string(), v.null()),
      }),
      annotations: { readOnlyHint: true, idempotentHint: true },
      scope: "enquiries:read",
      handler: (ctx, args, user) =>
        ctx.runQuery(internal.mcpTools.getEnquiryForMcp, { user, ...args }),
    }),

    submit_enquiry: tool({
      title: "Submit RFQ enquiry",
      description:
        "Submit a new B2B RFQ enquiry on behalf of the signed-in buyer. The enquiry is attached to the authenticated user's verified email.",
      args: {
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
      returns: v.object({
        id: v.string(),
        referenceCode: v.string(),
        status: v.literal("New"),
      }),
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
      },
      scope: "enquiries:write",
      handler: (ctx, args, user) =>
        ctx.runMutation(internal.mcpTools.submitEnquiryForMcp, {
          user,
          ...args,
        }),
    }),

    list_my_orders: tool({
      title: "List my orders",
      description:
        "List the signed-in buyer's orders with payment, status, and tracking summaries, newest first.",
      args: {
        status: v.optional(orderStatusValidator),
        limit: v.optional(v.number()),
      },
      returns: v.object({
        orders: v.array(
          v.object({
            id: v.string(),
            orderNumber: v.string(),
            orderType: v.string(),
            status: v.string(),
            paymentStatus: v.string(),
            totalAmount: v.number(),
            currency: v.string(),
            createdAt: v.string(),
            trackingNumber: v.union(v.string(), v.null()),
          })
        ),
      }),
      annotations: { readOnlyHint: true, idempotentHint: true },
      scope: "orders:read",
      handler: (ctx, args, user) =>
        ctx.runQuery(internal.mcpTools.listMyOrdersForMcp, { user, ...args }),
    }),

    get_order: tool({
      title: "Get order details",
      description:
        "Get full line items, totals, and shipment tracking details for one of the signed-in buyer's orders by ID.",
      args: {
        id: v.string(),
      },
      returns: v.object({
        id: v.string(),
        orderNumber: v.string(),
        orderType: v.string(),
        status: v.string(),
        paymentStatus: v.string(),
        poNumber: v.union(v.string(), v.null()),
        items: v.array(
          v.object({
            sku: v.string(),
            name: v.string(),
            variantLabel: v.union(v.string(), v.null()),
            quantity: v.number(),
            unitPrice: v.number(),
            lineTotal: v.number(),
          })
        ),
        subtotal: v.number(),
        taxAmount: v.number(),
        shippingAmount: v.number(),
        totalAmount: v.number(),
        currency: v.string(),
        carrier: v.union(v.string(), v.null()),
        trackingNumber: v.union(v.string(), v.null()),
        trackingUrl: v.union(v.string(), v.null()),
        estimatedDelivery: v.union(v.string(), v.null()),
        createdAt: v.string(),
      }),
      annotations: { readOnlyHint: true, idempotentHint: true },
      scope: "orders:read",
      handler: (ctx, args, user) =>
        ctx.runQuery(internal.mcpTools.getOrderForMcp, { user, ...args }),
    }),
  },
})

async function getMcpUserId(
  ctx: FunctionCtx<DataModel>
): Promise<string | null> {
  const user = await authComponent.safeGetAuthUser(
    ctx as unknown as GenericCtx<DataModel>
  )
  if (!user) return null
  const userId = String(user._id)
  if ("db" in ctx) {
    const profile = await getUserProfile(ctx, userId)
    if (profile && profile.isActive === false) return null
  }
  return userId
}

export const {
  getAuthRequest,
  findAuthRequest,
  authorize,
  listConnections,
  revokeConnection,
  createApiKey,
} = mcp.api<DataModel>({
  getUserId: getMcpUserId,
})

export const { createApiKeyForUser } = mcp.internalApi()
