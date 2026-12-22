import { v } from "convex/values"
import type { Doc } from "./_generated/dataModel"
import { mutation, query, type MutationCtx } from "./_generated/server"
import { productsByCategory } from "./aggregates"
import { isAdminCaller, requireAdmin } from "./auth"
import { categorySlugValidator, productStatusValidator } from "./schema"
import { assertNonNegativeNumber, cleanString } from "./validators"

type CategorySlug = Doc<"products">["categorySlug"]

function stripInternalFields(product: Doc<"products">) {
  const {
    unitCost: _unitCost,
    warehouseLocation: _warehouseLocation,
    lotNumber: _lotNumber,
    expiryDate: _expiryDate,
    reservedQuantity: _reservedQuantity,
    reorderLevel: _reorderLevel,
    lastRestockedAt: _lastRestockedAt,
    ...publicProduct
  } = product
  void _unitCost
  void _warehouseLocation
  void _lotNumber
  void _expiryDate
  void _reservedQuantity
  void _reorderLevel
  void _lastRestockedAt
  return publicProduct
}

async function syncCategorySkuCount(
  ctx: MutationCtx,
  categorySlug: CategorySlug
) {
  const category = await ctx.db
    .query("categories")
    .withIndex("by_slug", (q) => q.eq("slug", categorySlug))
    .unique()
  if (!category) return
  const products = await ctx.db
    .query("products")
    .withIndex("by_category", (q) => q.eq("categorySlug", categorySlug))
    .collect()
  await ctx.db.patch(category._id, { skuCount: products.length })
}

export const list = query({
  args: {
    categorySlug: v.optional(categorySlugValidator),
  },
  handler: async (ctx, args) => {
    const isAdmin = await isAdminCaller(ctx)
    const items = args.categorySlug
      ? await ctx.db
          .query("products")
          .withIndex("by_category", (q) =>
            q.eq("categorySlug", args.categorySlug!)
          )
          .collect()
      : await ctx.db.query("products").order("desc").collect()

    if (isAdmin) return items
    return items
      .filter((product) => product.status === "Active")
      .map(stripInternalFields)
  },
})

export const listActive = query({
  args: {
    categorySlug: v.optional(categorySlugValidator),
    featuredOnly: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const isAdmin = await isAdminCaller(ctx)
    const products = await ctx.db
      .query("products")
      .withIndex("by_status", (q) => q.eq("status", "Active"))
      .collect()

    const filtered = products.filter((product) => {
      if (args.categorySlug && product.categorySlug !== args.categorySlug) {
        return false
      }
      if (args.featuredOnly && !product.featured) {
        return false
      }
      return true
    })

    return isAdmin ? filtered : filtered.map(stripInternalFields)
  },
})

export const getBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const product = await ctx.db
      .query("products")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .unique()
    if (!product) return null
    const isAdmin = await isAdminCaller(ctx)
    if (!isAdmin && product.status !== "Active") return null
    return isAdmin ? product : stripInternalFields(product)
  },
})

export const getById = query({
  args: { id: v.id("products") },
  handler: async (ctx, args) => {
    const product = await ctx.db.get(args.id)
    if (!product) return null
    const isAdmin = await isAdminCaller(ctx)
    if (!isAdmin && product.status !== "Active") return null
    return isAdmin ? product : stripInternalFields(product)
  },
})

const productFields = {
  slug: v.string(),
  sku: v.string(),
  name: v.string(),
  categorySlug: categorySlugValidator,
  categoryName: v.string(),
  subcategory: v.string(),
  complianceBadge: v.string(),
  sterilizationMethod: v.string(),
  shortDescription: v.string(),
  fullDescription: v.string(),
  moq: v.string(),
  packSize: v.string(),
  status: productStatusValidator,
  featured: v.boolean(),
  images: v.array(v.string()),
  variants: v.array(
    v.object({
      id: v.string(),
      label: v.string(),
      sku: v.string(),
    })
  ),
  specifications: v.array(
    v.object({
      label: v.string(),
      value: v.string(),
    })
  ),
  clinicalApplications: v.array(v.string()),
  stockQuantity: v.optional(v.number()),
  reorderLevel: v.optional(v.number()),
  reservedQuantity: v.optional(v.number()),
  unitCost: v.optional(v.number()),
  lotNumber: v.optional(v.string()),
  expiryDate: v.optional(v.string()),
  warehouseLocation: v.optional(v.string()),
  lastRestockedAt: v.optional(v.string()),
  price: v.optional(v.number()),
  currency: v.optional(v.string()),
  isDirectBuyable: v.optional(v.boolean()),
}

export const create = mutation({
  args: productFields,
  handler: async (ctx, args) => {
    const { user } = await requireAdmin(ctx)
    const slug = cleanString(args.slug, "Slug", { max: 160 }).toLowerCase()
    const sku = cleanString(args.sku, "SKU", { max: 64 }).toUpperCase()
    const name = cleanString(args.name, "Product name", { max: 200 })
    if (args.price !== undefined) {
      assertNonNegativeNumber(args.price, "Price")
    }

    const existingSlug = await ctx.db
      .query("products")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .first()
    if (existingSlug) {
      throw new Error(`A product with slug "${slug}" already exists.`)
    }

    const existingSku = await ctx.db
      .query("products")
      .withIndex("by_sku", (q) => q.eq("sku", sku))
      .first()
    if (existingSku) {
      throw new Error(`A product with SKU "${sku}" already exists.`)
    }

    const productId = await ctx.db.insert("products", {
      ...args,
      slug,
      sku,
      name,
    })
    const createdProduct = await ctx.db.get(productId)
    if (createdProduct) {
      await productsByCategory.insertIfDoesNotExist(ctx, createdProduct)
    }

    if (args.stockQuantity && args.stockQuantity > 0) {
      await ctx.db.insert("inventoryTransactions", {
        productId,
        sku,
        productName: name,
        type: "IN",
        quantityChange: args.stockQuantity,
        previousStock: 0,
        newStock: args.stockQuantity,
        lotNumber: args.lotNumber,
        reference: "INITIAL-STOCK",
        reason: "Initial inventory balance on SKU creation",
        performedBy: user.name || user.email,
        createdAt: new Date().toISOString(),
      })
    }

    await syncCategorySkuCount(ctx, args.categorySlug)
    return productId
  },
})

export const update = mutation({
  args: {
    id: v.id("products"),
    slug: v.optional(v.string()),
    sku: v.optional(v.string()),
    name: v.optional(v.string()),
    categorySlug: v.optional(categorySlugValidator),
    categoryName: v.optional(v.string()),
    subcategory: v.optional(v.string()),
    complianceBadge: v.optional(v.string()),
    sterilizationMethod: v.optional(v.string()),
    shortDescription: v.optional(v.string()),
    fullDescription: v.optional(v.string()),
    moq: v.optional(v.string()),
    packSize: v.optional(v.string()),
    status: v.optional(productStatusValidator),
    featured: v.optional(v.boolean()),
    images: v.optional(v.array(v.string())),
    variants: v.optional(productFields.variants),
    specifications: v.optional(productFields.specifications),
    clinicalApplications: v.optional(v.array(v.string())),
    stockQuantity: v.optional(v.number()),
    reorderLevel: v.optional(v.number()),
    reservedQuantity: v.optional(v.number()),
    unitCost: v.optional(v.number()),
    lotNumber: v.optional(v.string()),
    expiryDate: v.optional(v.string()),
    warehouseLocation: v.optional(v.string()),
    lastRestockedAt: v.optional(v.string()),
    price: v.optional(v.number()),
    currency: v.optional(v.string()),
    isDirectBuyable: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    const { id, ...patch } = args
    const existing = await ctx.db.get(id)
    if (!existing) {
      throw new Error("Product not found.")
    }

    if (patch.slug !== undefined) {
      const normalizedSlug = cleanString(patch.slug, "Slug", {
        max: 160,
      }).toLowerCase()
      if (normalizedSlug !== existing.slug) {
        const conflict = await ctx.db
          .query("products")
          .withIndex("by_slug", (q) => q.eq("slug", normalizedSlug))
          .first()
        if (conflict && conflict._id !== id) {
          throw new Error(
            `A product with slug "${normalizedSlug}" already exists.`
          )
        }
      }
      patch.slug = normalizedSlug
    }

    if (patch.sku !== undefined) {
      const normalizedSku = cleanString(patch.sku, "SKU", {
        max: 64,
      }).toUpperCase()
      if (normalizedSku !== existing.sku) {
        const conflict = await ctx.db
          .query("products")
          .withIndex("by_sku", (q) => q.eq("sku", normalizedSku))
          .first()
        if (conflict && conflict._id !== id) {
          throw new Error(
            `A product with SKU "${normalizedSku}" already exists.`
          )
        }
      }
      patch.sku = normalizedSku
    }

    if (patch.name !== undefined) {
      patch.name = cleanString(patch.name, "Product name", { max: 200 })
    }
    if (patch.price !== undefined) {
      assertNonNegativeNumber(patch.price, "Price")
    }

    await ctx.db.patch(id, patch)
    const updatedProduct = await ctx.db.get(id)
    if (updatedProduct) {
      await productsByCategory.replaceOrInsert(ctx, existing, updatedProduct)
    }

    if (patch.categorySlug && patch.categorySlug !== existing.categorySlug) {
      await syncCategorySkuCount(ctx, existing.categorySlug)
      await syncCategorySkuCount(ctx, patch.categorySlug)
    }
  },
})

export const remove = mutation({
  args: { id: v.id("products") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    const existing = await ctx.db.get(args.id)
    if (!existing) {
      throw new Error("Product not found.")
    }
    await productsByCategory.deleteIfExists(ctx, existing)
    await ctx.db.delete(args.id)
    await syncCategorySkuCount(ctx, existing.categorySlug)
  },
})
