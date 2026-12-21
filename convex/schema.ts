import { defineSchema, defineTable } from "convex/server"
import { v } from "convex/values"

export const categorySlugValidator = v.string()

export const userRoleValidator = v.union(
  v.literal("admin"),
  v.literal("staff"),
  v.literal("buyer")
)

export const publishStatusValidator = v.union(
  v.literal("Published"),
  v.literal("Draft")
)

export const productStatusValidator = v.union(
  v.literal("Active"),
  v.literal("Draft")
)

export const catalogueStatusValidator = v.union(
  v.literal("Published"),
  v.literal("Unpublished")
)

export const enquiryStatusValidator = v.union(
  v.literal("New"),
  v.literal("In Review"),
  v.literal("Quoted"),
  v.literal("Archived")
)

export const inventoryTxTypeValidator = v.union(
  v.literal("IN"),
  v.literal("OUT"),
  v.literal("ADJUSTMENT"),
  v.literal("RESERVED"),
  v.literal("RELEASED")
)

export const contactMessageStatusValidator = v.union(
  v.literal("New"),
  v.literal("Read"),
  v.literal("Resolved")
)

export default defineSchema({
  categories: defineTable({
    slug: categorySlugValidator,
    name: v.string(),
    shortName: v.string(),
    tagline: v.string(),
    description: v.string(),
    image: v.string(),
    skuCount: v.number(),
    order: v.number(),
    featured: v.boolean(),
    status: publishStatusValidator,
    subcategories: v.array(v.string()),
  })
    .index("by_slug", ["slug"])
    .index("by_order", ["order"])
    .index("by_status", ["status"]),

  products: defineTable({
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
    // Inventory tracking fields (optional for backwards compatibility)
    stockQuantity: v.optional(v.number()),
    reorderLevel: v.optional(v.number()),
    reservedQuantity: v.optional(v.number()),
    unitCost: v.optional(v.number()),
    lotNumber: v.optional(v.string()),
    expiryDate: v.optional(v.string()),
    warehouseLocation: v.optional(v.string()),
    lastRestockedAt: v.optional(v.string()),
  })
    .index("by_slug", ["slug"])
    .index("by_sku", ["sku"])
    .index("by_category", ["categorySlug"])
    .index("by_status", ["status"])
    .index("by_featured", ["featured"]),

  inventoryTransactions: defineTable({
    productId: v.id("products"),
    sku: v.string(),
    productName: v.string(),
    type: inventoryTxTypeValidator,
    quantityChange: v.number(),
    previousStock: v.number(),
    newStock: v.number(),
    lotNumber: v.optional(v.string()),
    reference: v.optional(v.string()),
    reason: v.string(),
    performedBy: v.string(),
    createdAt: v.string(),
  })
    .index("by_product", ["productId"])
    .index("by_sku", ["sku"])
    .index("by_type", ["type"]),

  catalogues: defineTable({
    title: v.string(),
    categoryScope: v.string(),
    categorySlug: v.optional(categorySlugValidator),
    edition: v.string(),
    version: v.string(),
    fileSize: v.string(),
    pageCount: v.number(),
    downloads: v.number(),
    description: v.string(),
    previewImage: v.string(),
    status: catalogueStatusValidator,
    updatedAt: v.string(),
    storageId: v.optional(v.id("_storage")),
    fileUrl: v.optional(v.string()),
  })
    .index("by_status", ["status"])
    .index("by_category", ["categorySlug"]),

  enquiries: defineTable({
    referenceCode: v.string(),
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
    status: enquiryStatusValidator,
    submittedAt: v.string(),
    notes: v.string(),
    internalNote: v.string(),
    lineItems: v.array(
      v.object({
        sku: v.string(),
        productName: v.string(),
        quantity: v.string(),
      })
    ),
  })
    .index("by_status", ["status"])
    .index("by_reference_code", ["referenceCode"])
    .index("by_email", ["email"]),

  counters: defineTable({
    key: v.string(),
    value: v.number(),
  }).index("by_key", ["key"]),

  contactMessages: defineTable({
    name: v.string(),
    email: v.string(),
    organization: v.string(),
    message: v.string(),
    status: contactMessageStatusValidator,
    submittedAt: v.string(),
  }).index("by_status", ["status"]),

  siteContent: defineTable({
    key: v.string(),
    utilityAnnouncement: v.string(),
    procurementHotline: v.string(),
    heroBadge: v.string(),
    heroHeadline: v.string(),
    heroSubheadline: v.string(),
    heroPrimaryCta: v.string(),
    heroSecondaryCta: v.string(),
    aboutHeadline: v.string(),
    aboutDescription: v.string(),
    contactEmail: v.string(),
    headquartersAddress: v.string(),
    operatingHours: v.string(),
  }).index("by_key", ["key"]),

  userProfiles: defineTable({
    userId: v.string(),
    email: v.string(),
    name: v.string(),
    role: userRoleValidator,
    organization: v.optional(v.string()),
    createdAt: v.string(),
  })
    .index("by_userId", ["userId"])
    .index("by_email", ["email"])
    .index("by_role", ["role"]),
})
