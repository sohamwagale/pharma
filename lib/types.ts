export type CategorySlug = string

export type UserRole = "admin" | "staff" | "buyer"

export interface UserProfile {
  userId: string
  email: string
  name: string
  role: UserRole
  isAdmin: boolean
  organization?: string
}

export interface Category {
  id: string
  slug: CategorySlug
  name: string
  shortName: string
  tagline: string
  description: string
  image: string
  skuCount: number
  order: number
  featured: boolean
  status: "Published" | "Draft"
  subcategories: string[]
}

export interface ProductVariant {
  id: string
  label: string
  sku: string
}

export interface TechnicalSpec {
  label: string
  value: string
}

export interface Product {
  id: string
  slug: string
  sku: string
  name: string
  categorySlug: CategorySlug
  categoryName: string
  subcategory: string
  complianceBadge: string
  sterilizationMethod: string
  shortDescription: string
  fullDescription: string
  moq: string
  packSize: string
  status: "Active" | "Draft"
  featured: boolean
  images: string[]
  variants: ProductVariant[]
  specifications: TechnicalSpec[]
  clinicalApplications: string[]
  stockQuantity?: number
  reorderLevel?: number
  reservedQuantity?: number
  unitCost?: number
  lotNumber?: string
  expiryDate?: string
  warehouseLocation?: string
  lastRestockedAt?: string
  price?: number
  currency?: string
  isDirectBuyable?: boolean
}

export type OrderType = "B2C" | "B2B"

export type OrderStatus =
  | "Pending"
  | "Confirmed"
  | "Processing"
  | "Shipped"
  | "Delivered"
  | "Cancelled"

export type PaymentMethod =
  | "Card"
  | "Bank Transfer"
  | "Purchase Order (Net 30)"
  | "Cash on Delivery"

export type PaymentStatus =
  | "Pending"
  | "Paid"
  | "Invoice Issued"
  | "Refunded"

export interface OrderItem {
  productId: string
  sku: string
  name: string
  variantLabel?: string
  quantity: number
  unitPrice: number
  lineTotal: number
}

export interface Order {
  id: string
  orderNumber: string
  orderType: OrderType
  status: OrderStatus
  paymentMethod: PaymentMethod
  paymentStatus: PaymentStatus
  poNumber?: string
  userId?: string
  customerName: string
  customerEmail: string
  customerPhone: string
  organization?: string
  shippingAddress: {
    line1: string
    line2?: string
    city: string
    state: string
    postalCode: string
    country: string
  }
  items: OrderItem[]
  subtotal: number
  taxAmount: number
  shippingAmount: number
  totalAmount: number
  currency: string
  notes?: string
  createdAt: string
}

export type InventoryTxType =
  | "IN"
  | "OUT"
  | "ADJUSTMENT"
  | "RESERVED"
  | "RELEASED"
  | "QUARANTINE"
  | "EXPIRED_WRITEOFF"
  | "META_UPDATE"

export type BatchStatus = "Active" | "Quarantined" | "Expired" | "Depleted"

export interface InventoryTransaction {
  id: string
  productId: string
  sku: string
  productName: string
  type: InventoryTxType
  quantityChange: number
  previousStock: number
  newStock: number
  lotNumber?: string
  reference?: string
  reason: string
  performedBy: string
  createdAt: string
}

export type ContactMessageStatus = "New" | "Read" | "Resolved"

export interface ContactMessage {
  id: string
  name: string
  email: string
  organization: string
  message: string
  status: ContactMessageStatus
  submittedAt: string
}

export interface Catalogue {
  id: string
  title: string
  categoryScope: string
  categorySlug?: CategorySlug
  edition: string
  version: string
  fileSize: string
  pageCount: number
  downloads: number
  description: string
  previewImage: string
  status: "Published" | "Unpublished"
  updatedAt: string
  storageId?: string
  fileUrl?: string
}

export type EnquiryStatus = "New" | "In Review" | "Quoted" | "Archived"

export interface EnquiryLineItem {
  sku: string
  productName: string
  quantity: string
}

export interface Enquiry {
  id: string
  referenceCode: string
  institutionName: string
  institutionType: string
  contactPerson: string
  contactRole: string
  email: string
  phone: string
  deliveryRegion: string
  targetDelivery: string
  primaryCategory: string
  estimatedVolume: string
  status: EnquiryStatus
  submittedAt: string
  relativeTime: string
  notes: string
  internalNote: string
  lineItems: EnquiryLineItem[]
}

export interface SiteContent {
  utilityAnnouncement: string
  procurementHotline: string
  heroBadge: string
  heroHeadline: string
  heroSubheadline: string
  heroPrimaryCta: string
  heroSecondaryCta: string
  aboutHeadline: string
  aboutDescription: string
  contactEmail: string
  headquartersAddress: string
  operatingHours: string
}
