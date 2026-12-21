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
}

export type InventoryTxType =
  "IN" | "OUT" | "ADJUSTMENT" | "RESERVED" | "RELEASED"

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
