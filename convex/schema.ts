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
  v.literal("RELEASED"),
  v.literal("QUARANTINE"),
  v.literal("EXPIRED_WRITEOFF"),
  v.literal("META_UPDATE")
)

export const batchStatusValidator = v.union(
  v.literal("Active"),
  v.literal("Quarantined"),
  v.literal("Expired"),
  v.literal("Depleted")
)

export const contactMessageStatusValidator = v.union(
  v.literal("New"),
  v.literal("Read"),
  v.literal("Resolved")
)

export const orderTypeValidator = v.union(v.literal("B2C"), v.literal("B2B"))

export const orderStatusValidator = v.union(
  v.literal("Pending"),
  v.literal("Confirmed"),
  v.literal("Processing"),
  v.literal("Shipped"),
  v.literal("Delivered"),
  v.literal("Cancelled")
)

export const paymentMethodValidator = v.union(
  v.literal("Card"),
  v.literal("Bank Transfer"),
  v.literal("Purchase Order (Net 30)"),
  v.literal("Cash on Delivery")
)

export const paymentStatusValidator = v.union(
  v.literal("Pending"),
  v.literal("Paid"),
  v.literal("Invoice Issued"),
  v.literal("Refunded")
)

export const entityTypeValidator = v.union(
  v.literal("enquiry"),
  v.literal("order")
)

export const quoteStatusValidator = v.union(
  v.literal("Draft"),
  v.literal("Sent"),
  v.literal("Accepted"),
  v.literal("Rejected")
)

export const docTypeValidator = v.union(
  v.literal("Invoice"),
  v.literal("CoA"),
  v.literal("Packing Slip"),
  v.literal("Quote PDF"),
  v.literal("Other")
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
    // Public hybrid commerce fields (safe to expose to B2C/B2B buyers)
    price: v.optional(v.number()),
    currency: v.optional(v.string()),
    isDirectBuyable: v.optional(v.boolean()),
  })
    .index("by_slug", ["slug"])
    .index("by_sku", ["sku"])
    .index("by_category", ["categorySlug"])
    .index("by_status", ["status"])
    .index("by_featured", ["featured"])
    .searchIndex("search_products", {
      searchField: "name",
      filterFields: ["status", "categorySlug", "isDirectBuyable"],
    }),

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

  inventoryBatches: defineTable({
    productId: v.id("products"),
    sku: v.string(),
    lotNumber: v.string(),
    expiryDate: v.string(),
    quantity: v.number(),
    reservedQuantity: v.number(),
    unitCost: v.number(),
    warehouseLocation: v.string(),
    status: batchStatusValidator,
    createdAt: v.string(),
  })
    .index("by_product", ["productId"])
    .index("by_lot", ["lotNumber"])
    .index("by_status", ["status"]),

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
    // Formal Quote builder fields (optional)
    quoteNumber: v.optional(v.string()),
    quoteStatus: v.optional(quoteStatusValidator),
    quoteLineItems: v.optional(
      v.array(
        v.object({
          sku: v.string(),
          productName: v.string(),
          quantity: v.number(),
          unitPrice: v.number(),
          lineTotal: v.number(),
        })
      )
    ),
    quoteSubtotal: v.optional(v.number()),
    quoteDiscount: v.optional(v.number()),
    quoteFreight: v.optional(v.number()),
    quoteTotal: v.optional(v.number()),
    quoteValidUntil: v.optional(v.string()),
    quoteTerms: v.optional(v.string()),
    convertedOrderId: v.optional(v.id("orders")),
    convertedOrderNumber: v.optional(v.string()),
  })
    .index("by_status", ["status"])
    .index("by_reference_code", ["referenceCode"])
    .index("by_email", ["email"]),

  counters: defineTable({
    key: v.string(),
    value: v.number(),
  }).index("by_key", ["key"]),

  orders: defineTable({
    orderNumber: v.string(),
    orderType: orderTypeValidator,
    status: orderStatusValidator,
    paymentMethod: paymentMethodValidator,
    paymentStatus: paymentStatusValidator,
    poNumber: v.optional(v.string()),
    userId: v.optional(v.string()),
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
        sku: v.string(),
        name: v.string(),
        variantLabel: v.optional(v.string()),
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
    notes: v.optional(v.string()),
    createdAt: v.string(),
    // Shipping & tracking fields (optional)
    carrier: v.optional(v.string()),
    trackingNumber: v.optional(v.string()),
    trackingUrl: v.optional(v.string()),
    estimatedDelivery: v.optional(v.string()),
    sourceEnquiryId: v.optional(v.id("enquiries")),
    sourceEnquiryRef: v.optional(v.string()),
  })
    .index("by_order_number", ["orderNumber"])
    .index("by_status", ["status"])
    .index("by_email", ["customerEmail"])
    .index("by_userId", ["userId"])
    .index("by_order_type", ["orderType"]),

  notifications: defineTable({
    recipientEmail: v.optional(v.string()),
    recipientRole: v.union(v.literal("buyer"), v.literal("admin")),
    title: v.string(),
    body: v.string(),
    link: v.string(),
    entityType: v.optional(entityTypeValidator),
    referenceCode: v.optional(v.string()),
    read: v.boolean(),
    createdAt: v.string(),
  })
    .index("by_email", ["recipientEmail"])
    .index("by_role", ["recipientRole"]),

  statusEvents: defineTable({
    entityType: entityTypeValidator,
    entityId: v.string(),
    referenceCode: v.string(),
    status: v.string(),
    note: v.optional(v.string()),
    actorName: v.string(),
    customerVisible: v.boolean(),
    createdAt: v.string(),
  }).index("by_entity", ["entityType", "entityId"]),

  threadMessages: defineTable({
    entityType: entityTypeValidator,
    entityId: v.string(),
    referenceCode: v.string(),
    senderEmail: v.string(),
    senderName: v.string(),
    senderRole: v.union(v.literal("buyer"), v.literal("admin")),
    body: v.string(),
    createdAt: v.string(),
  }).index("by_entity", ["entityType", "entityId"]),

  documents: defineTable({
    entityType: entityTypeValidator,
    entityId: v.string(),
    referenceCode: v.string(),
    docType: docTypeValidator,
    title: v.string(),
    storageId: v.id("_storage"),
    fileName: v.string(),
    uploadedBy: v.string(),
    createdAt: v.string(),
  }).index("by_entity", ["entityType", "entityId"]),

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
    institutionType: v.optional(v.string()),
    phone: v.optional(v.string()),
    jobTitle: v.optional(v.string()),
    department: v.optional(v.string()),
    avatarStorageId: v.optional(v.id("_storage")),
    avatarUrl: v.optional(v.string()),
    taxId: v.optional(v.string()),
    defaultUnit: v.optional(v.string()),
    defaultPoPrefix: v.optional(v.string()),
    ccEmail: v.optional(v.string()),
    isActive: v.optional(v.boolean()),
    notificationPrefs: v.optional(
      v.object({
        quoteStatusUpdates: v.boolean(),
        restockAlerts: v.boolean(),
        newCatalogues: v.boolean(),
        securityAlerts: v.boolean(),
      })
    ),
    createdAt: v.string(),
    updatedAt: v.optional(v.string()),
    lastActiveAt: v.optional(v.string()),
  })
    .index("by_userId", ["userId"])
    .index("by_email", ["email"])
    .index("by_role", ["role"]),

  savedAddresses: defineTable({
    userId: v.string(),
    label: v.string(),
    recipientName: v.string(),
    address: v.string(),
    region: v.string(),
    dockNotes: v.optional(v.string()),
    isDefault: v.boolean(),
    createdAt: v.string(),
  }).index("by_userId", ["userId"]),

  appSettings: defineTable({
    key: v.string(),
    // Company & legal
    legalName: v.string(),
    brandName: v.string(),
    tendersEmail: v.string(),
    hotline: v.string(),
    headquartersAddress: v.string(),
    operatingHours: v.string(),
    defaultCurrency: v.string(),
    isoCertNumber: v.string(),
    isoCertExpiry: v.string(),
    // Inventory defaults
    defaultReorderLevel: v.number(),
    expiryWarningDays: v.number(),
    warehouseZones: v.array(v.string()),
    autoReserveOnQuote: v.boolean(),
    // RFQ & enquiry workflow
    quoteSlaHours: v.number(),
    rfqPrefix: v.string(),
    allowedUnits: v.array(v.string()),
    institutionTypes: v.array(v.string()),
    // Ops notifications
    adminAlertEmails: v.array(v.string()),
    alertOnNewRfq: v.boolean(),
    alertOnLowStock: v.boolean(),
    alertOnExpiringLot: v.boolean(),
    webhookUrl: v.optional(v.string()),
    // Security
    requireAdmin2FA: v.boolean(),
    updatedAt: v.string(),
  }).index("by_key", ["key"]),

  auditLogs: defineTable({
    actorId: v.string(),
    actorEmail: v.string(),
    actorRole: v.string(),
    action: v.string(),
    entityType: v.string(),
    entityId: v.optional(v.string()),
    summary: v.string(),
    metadata: v.optional(v.string()),
    createdAt: v.string(),
  })
    .index("by_entity", ["entityType"])
    .index("by_actor", ["actorId"])
    .index("by_action", ["action"]),

  customCatalogues: defineTable({
    referenceCode: v.string(),
    title: v.string(),
    ownerUserId: v.string(),
    ownerEmail: v.string(),
    preparedFor: v.string(),
    enquiryId: v.optional(v.id("enquiries")),
    shareToken: v.string(),
    isPublicShare: v.boolean(),
    options: v.object({
      groupByCategory: v.boolean(),
      includeCover: v.boolean(),
      includeSummaryTable: v.boolean(),
      includeImages: v.boolean(),
      includeFullSpecs: v.boolean(),
      includeApplications: v.boolean(),
      includeQuantities: v.boolean(),
      includeApprovalPage: v.boolean(),
      pageSize: v.union(v.literal("A4"), v.literal("LETTER")),
      note: v.optional(v.string()),
    }),
    itemsSnapshot: v.array(
      v.object({
        sku: v.string(),
        productName: v.string(),
        variantLabel: v.optional(v.string()),
        categoryName: v.string(),
        quantity: v.string(),
        unit: v.string(),
      })
    ),
    storageId: v.optional(v.id("_storage")),
    fileUrl: v.optional(v.string()),
    fileSizeBytes: v.optional(v.number()),
    createdAt: v.string(),
    updatedAt: v.string(),
  })
    .index("by_owner", ["ownerUserId"])
    .index("by_shareToken", ["shareToken"])
    .index("by_enquiry", ["enquiryId"]),
})
