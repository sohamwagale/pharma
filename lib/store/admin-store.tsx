"use client"

import * as React from "react"
import { usePathname } from "next/navigation"
import { useMutation, useQuery } from "convex/react"
import { toast } from "sonner"
import { api } from "@/convex/_generated/api"
import type { Id } from "@/convex/_generated/dataModel"
import { PRODUCT_IMAGES } from "@/convex/seedData"
import { useSession } from "@/lib/auth-client"
import {
  INITIAL_CATALOGUES,
  INITIAL_CATEGORIES,
  INITIAL_ENQUIRIES,
  INITIAL_PRODUCTS,
  INITIAL_SITE_CONTENT,
} from "@/lib/data/mock-data"
import type {
  Catalogue,
  Category,
  ContactMessage,
  ContactMessageStatus,
  Enquiry,
  EnquiryStatus,
  InventoryTransaction,
  InventoryTxType,
  Product,
  SiteContent,
  UserProfile,
} from "@/lib/types"

interface AdjustStockInput {
  productId: string
  type: InventoryTxType
  quantity: number
  reason: string
  reference?: string
  lotNumber?: string
  expiryDate?: string
  warehouseLocation?: string
}

interface AdminStoreContextValue {
  products: Product[]
  categories: Category[]
  catalogues: Catalogue[]
  enquiries: Enquiry[]
  inventoryTransactions: InventoryTransaction[]
  contactMessages: ContactMessage[]
  siteContent: SiteContent
  userProfile: UserProfile | null
  isAdmin: boolean
  isAuthenticated: boolean
  isLoading: boolean
  isConvexConnected: boolean
  isDbEmpty: boolean
  signIn: () => void
  signOut: () => void
  seedDatabase: () => Promise<void>
  addProduct: (product: Omit<Product, "id">) => Product
  updateProduct: (id: string, patch: Partial<Product>) => void
  deleteProduct: (id: string) => void
  adjustStock: (input: AdjustStockInput) => Promise<void>
  updateInventoryMeta: (
    productId: string,
    patch: {
      reorderLevel?: number
      unitCost?: number
      lotNumber?: string
      expiryDate?: string
      warehouseLocation?: string
    }
  ) => Promise<void>
  addCategory: (category: Omit<Category, "id">) => Category
  updateCategory: (id: string, patch: Partial<Category>) => void
  deleteCategory: (id: string) => void
  addCatalogue: (catalogue: Omit<Catalogue, "id">) => Catalogue
  updateCatalogue: (id: string, patch: Partial<Catalogue>) => void
  deleteCatalogue: (id: string) => void
  incrementCatalogueDownload: (id: string) => void
  submitEnquiry: (
    payload: Omit<
      Enquiry,
      | "id"
      | "referenceCode"
      | "status"
      | "submittedAt"
      | "relativeTime"
      | "internalNote"
    >
  ) => Promise<Enquiry>
  updateEnquiryStatus: (
    id: string,
    status: EnquiryStatus,
    internalNote?: string
  ) => void
  deleteEnquiry: (id: string) => void
  submitContactMessage: (
    payload: Omit<ContactMessage, "id" | "status" | "submittedAt">
  ) => Promise<void>
  updateContactMessageStatus: (id: string, status: ContactMessageStatus) => void
  deleteContactMessage: (id: string) => void
  updateSiteContent: (patch: Partial<SiteContent>) => void
}

const AdminStoreContext = React.createContext<AdminStoreContextValue | null>(
  null
)

function formatRelativeTime(timestamp: number): string {
  const diffMs = Date.now() - timestamp
  const diffMin = Math.floor(diffMs / 60000)
  if (diffMin < 1) return "Just now"
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHrs = Math.floor(diffMin / 60)
  if (diffHrs < 24) return `${diffHrs}h ago`
  const diffDays = Math.floor(diffHrs / 24)
  if (diffDays === 1) return "Yesterday"
  return `${diffDays}d ago`
}

function isConvexId(id: string): boolean {
  return !id.includes("-") && id.length >= 20
}

// Older seeded products still carry placeholder /images/... paths in the DB.
// Swap in the curated links without overriding images an admin has uploaded.
function withCuratedImages(product: Product): Product {
  const curated = PRODUCT_IMAGES[product.slug]
  if (!curated || product.images.length === 0) return product
  const hasOnlyPlaceholders = product.images.every((src) =>
    src.startsWith("/images/")
  )
  return hasOnlyPlaceholders ? { ...product, images: curated } : product
}

function ConvexAdminStoreProvider({ children }: { children: React.ReactNode }) {
  const { data: session, isPending: isSessionPending } = useSession()
  const isAuthenticated = session?.user != null

  const convexProfile = useQuery(
    api.auth.getMyProfile,
    isAuthenticated ? {} : "skip"
  )
  const ensureProfileMutation = useMutation(api.auth.ensureProfile)
  const isAdmin = Boolean(convexProfile?.isAdmin)

  const ensuredRef = React.useRef<string | null>(null)
  React.useEffect(() => {
    const uid = session?.user?.id
    if (!isAuthenticated || !uid || ensuredRef.current === uid) return
    if (convexProfile && !("_id" in convexProfile)) {
      ensuredRef.current = uid
      void ensureProfileMutation({}).catch(() => {})
    }
  }, [isAuthenticated, session?.user?.id, convexProfile, ensureProfileMutation])

  const userProfile = React.useMemo<UserProfile | null>(() => {
    if (!isAuthenticated || !convexProfile) return null
    return {
      userId: convexProfile.userId,
      email: convexProfile.email,
      name: convexProfile.name,
      role: convexProfile.role,
      isAdmin: convexProfile.isAdmin,
      organization:
        "organization" in convexProfile
          ? convexProfile.organization
          : undefined,
    }
  }, [isAuthenticated, convexProfile])

  const pathname = usePathname()
  const isAdminRoute = pathname?.startsWith("/admin") ?? false
  const convexCategories = useQuery(api.categories.list)
  const convexProducts = useQuery(
    isAdminRoute && isAdmin ? api.products.list : api.products.listActive,
    {}
  )
  const convexCatalogues = useQuery(api.catalogues.list)
  const convexSiteContent = useQuery(api.siteContent.get)
  const convexEnquiries = useQuery(
    api.enquiries.list,
    isAuthenticated && isAdmin && isAdminRoute ? {} : "skip"
  )
  const convexTransactions = useQuery(
    api.inventory.listTransactions,
    isAuthenticated && isAdmin && isAdminRoute ? { limit: 100 } : "skip"
  )
  const convexMessages = useQuery(
    api.contactMessages.list,
    isAuthenticated && isAdmin && isAdminRoute ? {} : "skip"
  )

  const seedAllMutation = useMutation(api.seed.seedAll)
  const createProductMutation = useMutation(api.products.create)
  const updateProductMutation = useMutation(api.products.update)
  const removeProductMutation = useMutation(api.products.remove)
  const adjustStockMutation = useMutation(api.inventory.adjustStock)
  const updateInventoryMetaMutation = useMutation(
    api.inventory.updateInventoryMeta
  )
  const createCategoryMutation = useMutation(api.categories.create)
  const updateCategoryMutation = useMutation(api.categories.update)
  const removeCategoryMutation = useMutation(api.categories.remove)
  const createCatalogueMutation = useMutation(api.catalogues.create)
  const updateCatalogueMutation = useMutation(api.catalogues.update)
  const removeCatalogueMutation = useMutation(api.catalogues.remove)
  const incrementDownloadMutation = useMutation(
    api.catalogues.incrementDownload
  )
  const submitEnquiryMutation = useMutation(api.enquiries.submit)
  const updateEnquiryStatusMutation = useMutation(api.enquiries.updateStatus)
  const removeEnquiryMutation = useMutation(api.enquiries.remove)
  const submitContactMessageMutation = useMutation(api.contactMessages.submit)
  const updateContactMessageStatusMutation = useMutation(
    api.contactMessages.updateStatus
  )
  const removeContactMessageMutation = useMutation(api.contactMessages.remove)
  const upsertSiteContentMutation = useMutation(api.siteContent.upsert)

  const [optimisticEnquiries, setOptimisticEnquiries] = React.useState<
    Enquiry[]
  >([])

  const isDbEmpty =
    convexCategories !== undefined &&
    convexProducts !== undefined &&
    convexCategories.length === 0 &&
    convexProducts.length === 0

  const products = React.useMemo<Product[]>(() => {
    if (convexProducts === undefined) {
      return []
    }
    if (convexProducts.length === 0) {
      return isAdminRoute ? [] : INITIAL_PRODUCTS
    }
    return convexProducts.map(({ _id, _creationTime, ...fields }) => {
      void _creationTime
      return withCuratedImages({ id: _id, ...fields })
    })
  }, [convexProducts, isAdminRoute])

  const categories = React.useMemo<Category[]>(() => {
    const base =
      !convexCategories || convexCategories.length === 0
        ? INITIAL_CATEGORIES
        : convexCategories.map(({ _id, _creationTime, ...fields }) => {
            void _creationTime
            return { id: _id, ...fields }
          })
    return base.map((cat) => {
      const liveCount = products.filter(
        (p) => p.categorySlug === cat.slug
      ).length
      return { ...cat, skuCount: liveCount }
    })
  }, [convexCategories, products])

  const catalogues = React.useMemo<Catalogue[]>(() => {
    if (!convexCatalogues || convexCatalogues.length === 0) {
      return INITIAL_CATALOGUES
    }
    return convexCatalogues.map(({ _id, _creationTime, ...fields }) => {
      void _creationTime
      return { id: _id, ...fields }
    })
  }, [convexCatalogues])

  const enquiries = React.useMemo<Enquiry[]>(() => {
    if (!convexEnquiries) {
      return optimisticEnquiries
    }
    const mapped = convexEnquiries.map(({ _id, _creationTime, ...fields }) => ({
      id: _id,
      relativeTime: formatRelativeTime(_creationTime),
      ...fields,
    }))
    return mapped
  }, [convexEnquiries, optimisticEnquiries])

  const inventoryTransactions = React.useMemo<InventoryTransaction[]>(() => {
    if (!convexTransactions) return []
    return convexTransactions.map(({ _id, _creationTime, ...fields }) => {
      void _creationTime
      return { id: _id, ...fields }
    })
  }, [convexTransactions])

  const contactMessages = React.useMemo<ContactMessage[]>(() => {
    if (!convexMessages) return []
    return convexMessages.map(({ _id, _creationTime, ...fields }) => {
      void _creationTime
      return { id: _id, ...fields }
    })
  }, [convexMessages])

  const siteContent = React.useMemo<SiteContent>(() => {
    if (!convexSiteContent) {
      return INITIAL_SITE_CONTENT
    }
    const { _id, _creationTime, key, ...fields } = convexSiteContent
    void _id
    void _creationTime
    void key
    return fields
  }, [convexSiteContent])

  const isLoading =
    isSessionPending ||
    convexCategories === undefined ||
    convexProducts === undefined ||
    convexCatalogues === undefined ||
    convexSiteContent === undefined

  const signIn = React.useCallback(() => {}, [])
  const signOut = React.useCallback(() => {}, [])

  const seedDatabase = React.useCallback(async () => {
    try {
      const res = await seedAllMutation({})
      toast.success("Database initialized", {
        description: `Seeded ${res.seededProducts} products, ${res.seededCategories} categories, ${res.seededCatalogues} catalogues, and ${res.seededEnquiries} enquiries.`,
      })
    } catch (err) {
      toast.error("Failed to seed database", {
        description: err instanceof Error ? err.message : "Please retry.",
      })
    }
  }, [seedAllMutation])

  const addProduct = React.useCallback(
    (product: Omit<Product, "id">) => {
      const optimistic: Product = {
        ...product,
        id: `prod-${Date.now()}`,
      }
      void createProductMutation(product).catch((err: Error) => {
        toast.error("Failed to save product", {
          description: err.message || "Please sign in as an admin to save.",
        })
      })
      return optimistic
    },
    [createProductMutation]
  )

  const updateProduct = React.useCallback(
    (id: string, patch: Partial<Product>) => {
      if (!isConvexId(id)) {
        toast.error("Initialize the Convex database first to edit this item.")
        return
      }
      const { id: _patchId, ...rest } = patch
      void _patchId
      void updateProductMutation({
        ...rest,
        id: id as Id<"products">,
      }).catch((err: Error) => {
        toast.error("Failed to update product", {
          description: err.message,
        })
      })
    },
    [updateProductMutation]
  )

  const deleteProduct = React.useCallback(
    (id: string) => {
      if (!isConvexId(id)) {
        toast.error("Initialize the Convex database first to delete this item.")
        return
      }
      void removeProductMutation({ id: id as Id<"products"> }).catch(
        (err: Error) => {
          toast.error("Failed to delete product", {
            description: err.message,
          })
        }
      )
    },
    [removeProductMutation]
  )

  const adjustStock = React.useCallback(
    async (input: AdjustStockInput) => {
      if (!isConvexId(input.productId)) {
        toast.error("Initialize the Convex database first to adjust stock.")
        return
      }
      await adjustStockMutation({
        productId: input.productId as Id<"products">,
        type: input.type,
        quantity: input.quantity,
        reason: input.reason,
        reference: input.reference,
        lotNumber: input.lotNumber,
        expiryDate: input.expiryDate,
        warehouseLocation: input.warehouseLocation,
      })
    },
    [adjustStockMutation]
  )

  const updateInventoryMeta = React.useCallback(
    async (
      productId: string,
      patch: {
        reorderLevel?: number
        unitCost?: number
        lotNumber?: string
        expiryDate?: string
        warehouseLocation?: string
      }
    ) => {
      if (!isConvexId(productId)) {
        toast.error("Initialize the Convex database first to update stock.")
        return
      }
      await updateInventoryMetaMutation({
        productId: productId as Id<"products">,
        ...patch,
      })
    },
    [updateInventoryMetaMutation]
  )

  const addCategory = React.useCallback(
    (category: Omit<Category, "id">) => {
      const optimistic: Category = {
        ...category,
        id: `cat-${Date.now()}`,
      }
      void createCategoryMutation(category).catch((err: Error) => {
        toast.error("Failed to create category", {
          description: err.message,
        })
      })
      return optimistic
    },
    [createCategoryMutation]
  )

  const updateCategory = React.useCallback(
    (id: string, patch: Partial<Category>) => {
      if (!isConvexId(id)) {
        toast.error(
          "Initialize the Convex database first to update this category."
        )
        return
      }
      const { id: _patchId, slug: _slug, ...rest } = patch
      void _patchId
      void _slug
      void updateCategoryMutation({
        ...rest,
        id: id as Id<"categories">,
      }).catch((err: Error) => {
        toast.error("Failed to update category", {
          description: err.message,
        })
      })
    },
    [updateCategoryMutation]
  )

  const deleteCategory = React.useCallback(
    (id: string) => {
      if (!isConvexId(id)) {
        toast.error(
          "Initialize the Convex database first to delete this category."
        )
        return
      }
      void removeCategoryMutation({ id: id as Id<"categories"> }).catch(
        (err: Error) => {
          toast.error("Failed to delete category", {
            description: err.message,
          })
        }
      )
    },
    [removeCategoryMutation]
  )

  const addCatalogue = React.useCallback(
    (catalogue: Omit<Catalogue, "id">) => {
      const optimistic: Catalogue = {
        ...catalogue,
        id: `catlog-${Date.now()}`,
      }
      const { storageId, ...rest } = catalogue
      void createCatalogueMutation({
        ...rest,
        ...(storageId ? { storageId: storageId as Id<"_storage"> } : {}),
      }).catch((err: Error) => {
        toast.error("Failed to add catalogue", {
          description: err.message,
        })
      })
      return optimistic
    },
    [createCatalogueMutation]
  )

  const updateCatalogue = React.useCallback(
    (id: string, patch: Partial<Catalogue>) => {
      if (!isConvexId(id)) {
        toast.error(
          "Initialize the Convex database first to update this catalogue."
        )
        return
      }
      const { id: _patchId, storageId, ...rest } = patch
      void _patchId
      void updateCatalogueMutation({
        ...rest,
        ...(storageId ? { storageId: storageId as Id<"_storage"> } : {}),
        id: id as Id<"catalogues">,
      }).catch((err: Error) => {
        toast.error("Failed to update catalogue", {
          description: err.message,
        })
      })
    },
    [updateCatalogueMutation]
  )

  const deleteCatalogue = React.useCallback(
    (id: string) => {
      if (!isConvexId(id)) {
        toast.error(
          "Initialize the Convex database first to delete this catalogue."
        )
        return
      }
      void removeCatalogueMutation({ id: id as Id<"catalogues"> }).catch(
        (err: Error) => {
          toast.error("Failed to delete catalogue", {
            description: err.message,
          })
        }
      )
    },
    [removeCatalogueMutation]
  )

  const incrementCatalogueDownload = React.useCallback(
    (id: string) => {
      if (!isConvexId(id)) return
      void incrementDownloadMutation({ id: id as Id<"catalogues"> }).catch(
        () => {}
      )
    },
    [incrementDownloadMutation]
  )

  const submitEnquiry = React.useCallback(
    async (
      payload: Omit<
        Enquiry,
        | "id"
        | "referenceCode"
        | "status"
        | "submittedAt"
        | "relativeTime"
        | "internalNote"
      >
    ): Promise<Enquiry> => {
      const res = await submitEnquiryMutation(payload)
      const created: Enquiry = {
        ...payload,
        id: res.id,
        referenceCode: res.referenceCode,
        status: "New",
        submittedAt: new Date().toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
        relativeTime: "Just now",
        internalNote: "",
      }
      setOptimisticEnquiries((prev) => [created, ...prev])
      return created
    },
    [submitEnquiryMutation]
  )

  const updateEnquiryStatus = React.useCallback(
    (id: string, status: EnquiryStatus, internalNote?: string) => {
      if (!isConvexId(id)) {
        toast.error(
          "Initialize the Convex database first to update this enquiry."
        )
        return
      }
      void updateEnquiryStatusMutation({
        id: id as Id<"enquiries">,
        status,
        internalNote,
      }).catch((err: Error) => {
        toast.error("Failed to update enquiry", {
          description: err.message,
        })
      })
    },
    [updateEnquiryStatusMutation]
  )

  const deleteEnquiry = React.useCallback(
    (id: string) => {
      if (!isConvexId(id)) {
        toast.error(
          "Initialize the Convex database first to delete this enquiry."
        )
        return
      }
      void removeEnquiryMutation({ id: id as Id<"enquiries"> }).catch(
        (err: Error) => {
          toast.error("Failed to delete enquiry", {
            description: err.message,
          })
        }
      )
    },
    [removeEnquiryMutation]
  )

  const submitContactMessage = React.useCallback(
    async (payload: Omit<ContactMessage, "id" | "status" | "submittedAt">) => {
      await submitContactMessageMutation(payload)
    },
    [submitContactMessageMutation]
  )

  const updateContactMessageStatus = React.useCallback(
    (id: string, status: ContactMessageStatus) => {
      if (!isConvexId(id)) return
      void updateContactMessageStatusMutation({
        id: id as Id<"contactMessages">,
        status,
      }).catch((err: Error) => {
        toast.error("Failed to update message status", {
          description: err.message,
        })
      })
    },
    [updateContactMessageStatusMutation]
  )

  const deleteContactMessage = React.useCallback(
    (id: string) => {
      if (!isConvexId(id)) return
      void removeContactMessageMutation({
        id: id as Id<"contactMessages">,
      }).catch((err: Error) => {
        toast.error("Failed to delete message", {
          description: err.message,
        })
      })
    },
    [removeContactMessageMutation]
  )

  const updateSiteContent = React.useCallback(
    (patch: Partial<SiteContent>) => {
      const merged: SiteContent = { ...siteContent, ...patch }
      void upsertSiteContentMutation(merged).catch((err: Error) => {
        toast.error("Failed to save site content", {
          description: err.message,
        })
      })
    },
    [siteContent, upsertSiteContentMutation]
  )

  const value = React.useMemo<AdminStoreContextValue>(
    () => ({
      products,
      categories,
      catalogues,
      enquiries,
      inventoryTransactions,
      contactMessages,
      siteContent,
      userProfile,
      isAdmin,
      isAuthenticated,
      isLoading,
      isConvexConnected: true,
      isDbEmpty,
      signIn,
      signOut,
      seedDatabase,
      addProduct,
      updateProduct,
      deleteProduct,
      adjustStock,
      updateInventoryMeta,
      addCategory,
      updateCategory,
      deleteCategory,
      addCatalogue,
      updateCatalogue,
      deleteCatalogue,
      incrementCatalogueDownload,
      submitEnquiry,
      updateEnquiryStatus,
      deleteEnquiry,
      submitContactMessage,
      updateContactMessageStatus,
      deleteContactMessage,
      updateSiteContent,
    }),
    [
      products,
      categories,
      catalogues,
      enquiries,
      inventoryTransactions,
      contactMessages,
      siteContent,
      userProfile,
      isAdmin,
      isAuthenticated,
      isLoading,
      isDbEmpty,
      signIn,
      signOut,
      seedDatabase,
      addProduct,
      updateProduct,
      deleteProduct,
      adjustStock,
      updateInventoryMeta,
      addCategory,
      updateCategory,
      deleteCategory,
      addCatalogue,
      updateCatalogue,
      deleteCatalogue,
      incrementCatalogueDownload,
      submitEnquiry,
      updateEnquiryStatus,
      deleteEnquiry,
      submitContactMessage,
      updateContactMessageStatus,
      deleteContactMessage,
      updateSiteContent,
    ]
  )

  return (
    <AdminStoreContext.Provider value={value}>
      {children}
    </AdminStoreContext.Provider>
  )
}

function LocalAdminStoreProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = React.useState<Product[]>(INITIAL_PRODUCTS)
  const [categories, setCategories] =
    React.useState<Category[]>(INITIAL_CATEGORIES)
  const [catalogues, setCatalogues] =
    React.useState<Catalogue[]>(INITIAL_CATALOGUES)
  const [enquiries, setEnquiries] = React.useState<Enquiry[]>(INITIAL_ENQUIRIES)
  const [inventoryTransactions, setInventoryTransactions] = React.useState<
    InventoryTransaction[]
  >([])
  const [contactMessages, setContactMessages] = React.useState<
    ContactMessage[]
  >([])
  const [siteContent, setSiteContent] =
    React.useState<SiteContent>(INITIAL_SITE_CONTENT)
  const [isAuthenticated, setIsAuthenticated] = React.useState<boolean>(true)

  const signIn = React.useCallback(() => setIsAuthenticated(true), [])
  const signOut = React.useCallback(() => setIsAuthenticated(false), [])
  const seedDatabase = React.useCallback(async () => {}, [])

  const addProduct = React.useCallback((product: Omit<Product, "id">) => {
    const created: Product = { ...product, id: `prod-${Date.now()}` }
    setProducts((prev) => [created, ...prev])
    return created
  }, [])

  const updateProduct = React.useCallback(
    (id: string, patch: Partial<Product>) => {
      setProducts((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
      )
    },
    []
  )

  const deleteProduct = React.useCallback((id: string) => {
    setProducts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const adjustStock = React.useCallback(
    async (input: AdjustStockInput) => {
      const target = products.find((p) => p.id === input.productId)
      if (!target) return
      const previousStock = target.stockQuantity ?? 0
      const previousReserved = target.reservedQuantity ?? 0
      let newStock = previousStock
      let newReserved = previousReserved
      let quantityChange = input.quantity
      if (input.type === "IN") {
        quantityChange = Math.abs(input.quantity)
        newStock = previousStock + quantityChange
      } else if (input.type === "OUT") {
        quantityChange = -Math.abs(input.quantity)
        newStock = Math.max(0, previousStock + quantityChange)
      } else if (input.type === "ADJUSTMENT") {
        newStock = Math.max(0, input.quantity)
        quantityChange = newStock - previousStock
      } else if (input.type === "RESERVED") {
        quantityChange = -Math.abs(input.quantity)
        newReserved = previousReserved + Math.abs(input.quantity)
        newStock = Math.max(0, previousStock - Math.abs(input.quantity))
      } else if (input.type === "RELEASED") {
        quantityChange = Math.abs(input.quantity)
        newReserved = Math.max(0, previousReserved - Math.abs(input.quantity))
        newStock = previousStock + Math.abs(input.quantity)
      }
      setProducts((prev) =>
        prev.map((p) =>
          p.id === input.productId
            ? {
                ...p,
                stockQuantity: newStock,
                reservedQuantity: newReserved,
                lotNumber: input.lotNumber ?? p.lotNumber,
                expiryDate: input.expiryDate ?? p.expiryDate,
                warehouseLocation:
                  input.warehouseLocation ?? p.warehouseLocation,
              }
            : p
        )
      )
      setInventoryTransactions((prev) => [
        {
          id: `tx-${Date.now()}`,
          productId: target.id,
          sku: target.sku,
          productName: target.name,
          type: input.type,
          quantityChange,
          previousStock,
          newStock,
          lotNumber: input.lotNumber ?? target.lotNumber,
          reference: input.reference,
          reason: input.reason,
          performedBy: "Local Admin",
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ])
    },
    [products]
  )

  const updateInventoryMeta = React.useCallback(
    async (
      productId: string,
      patch: {
        reorderLevel?: number
        unitCost?: number
        lotNumber?: string
        expiryDate?: string
        warehouseLocation?: string
      }
    ) => {
      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? { ...p, ...patch } : p))
      )
    },
    []
  )

  const addCategory = React.useCallback((category: Omit<Category, "id">) => {
    const created: Category = { ...category, id: `cat-${Date.now()}` }
    setCategories((prev) => [...prev, created])
    return created
  }, [])

  const updateCategory = React.useCallback(
    (id: string, patch: Partial<Category>) => {
      setCategories((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
      )
    },
    []
  )

  const deleteCategory = React.useCallback((id: string) => {
    setCategories((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const addCatalogue = React.useCallback((catalogue: Omit<Catalogue, "id">) => {
    const created: Catalogue = { ...catalogue, id: `catlog-${Date.now()}` }
    setCatalogues((prev) => [created, ...prev])
    return created
  }, [])

  const updateCatalogue = React.useCallback(
    (id: string, patch: Partial<Catalogue>) => {
      setCatalogues((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
      )
    },
    []
  )

  const deleteCatalogue = React.useCallback((id: string) => {
    setCatalogues((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const incrementCatalogueDownload = React.useCallback((id: string) => {
    setCatalogues((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, downloads: item.downloads + 1 } : item
      )
    )
  }, [])

  const submitEnquiry = React.useCallback(
    async (
      payload: Omit<
        Enquiry,
        | "id"
        | "referenceCode"
        | "status"
        | "submittedAt"
        | "relativeTime"
        | "internalNote"
      >
    ): Promise<Enquiry> => {
      const nextNum = 843 + enquiries.length
      const created: Enquiry = {
        ...payload,
        id: `enq-${Date.now()}`,
        referenceCode: `ENQ-2026-0${nextNum}`,
        status: "New",
        submittedAt: "Dec 21, 2026",
        relativeTime: "Just now",
        internalNote: "",
      }
      setEnquiries((prev) => [created, ...prev])
      return created
    },
    [enquiries.length]
  )

  const updateEnquiryStatus = React.useCallback(
    (id: string, status: EnquiryStatus, internalNote?: string) => {
      setEnquiries((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                status,
                internalNote:
                  internalNote !== undefined ? internalNote : item.internalNote,
              }
            : item
        )
      )
    },
    []
  )

  const deleteEnquiry = React.useCallback((id: string) => {
    setEnquiries((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const submitContactMessage = React.useCallback(
    async (payload: Omit<ContactMessage, "id" | "status" | "submittedAt">) => {
      setContactMessages((prev) => [
        {
          ...payload,
          id: `msg-${Date.now()}`,
          status: "New",
          submittedAt: "Dec 21, 2026",
        },
        ...prev,
      ])
    },
    []
  )

  const updateContactMessageStatus = React.useCallback(
    (id: string, status: ContactMessageStatus) => {
      setContactMessages((prev) =>
        prev.map((m) => (m.id === id ? { ...m, status } : m))
      )
    },
    []
  )

  const deleteContactMessage = React.useCallback((id: string) => {
    setContactMessages((prev) => prev.filter((m) => m.id !== id))
  }, [])

  const updateSiteContent = React.useCallback((patch: Partial<SiteContent>) => {
    setSiteContent((prev) => ({ ...prev, ...patch }))
  }, [])

  const value = React.useMemo<AdminStoreContextValue>(
    () => ({
      products,
      categories,
      catalogues,
      enquiries,
      inventoryTransactions,
      contactMessages,
      siteContent,
      userProfile: {
        userId: "local-admin",
        email: "admin@lumera-medical.com",
        name: "Local Admin",
        role: "admin",
        isAdmin: true,
      },
      isAdmin: true,
      isAuthenticated,
      isLoading: false,
      isConvexConnected: false,
      isDbEmpty: false,
      signIn,
      signOut,
      seedDatabase,
      addProduct,
      updateProduct,
      deleteProduct,
      adjustStock,
      updateInventoryMeta,
      addCategory,
      updateCategory,
      deleteCategory,
      addCatalogue,
      updateCatalogue,
      deleteCatalogue,
      incrementCatalogueDownload,
      submitEnquiry,
      updateEnquiryStatus,
      deleteEnquiry,
      submitContactMessage,
      updateContactMessageStatus,
      deleteContactMessage,
      updateSiteContent,
    }),
    [
      products,
      categories,
      catalogues,
      enquiries,
      inventoryTransactions,
      contactMessages,
      siteContent,
      isAuthenticated,
      signIn,
      signOut,
      seedDatabase,
      addProduct,
      updateProduct,
      deleteProduct,
      adjustStock,
      updateInventoryMeta,
      addCategory,
      updateCategory,
      deleteCategory,
      addCatalogue,
      updateCatalogue,
      deleteCatalogue,
      incrementCatalogueDownload,
      submitEnquiry,
      updateEnquiryStatus,
      deleteEnquiry,
      submitContactMessage,
      updateContactMessageStatus,
      deleteContactMessage,
      updateSiteContent,
    ]
  )

  return (
    <AdminStoreContext.Provider value={value}>
      {children}
    </AdminStoreContext.Provider>
  )
}

export function AdminStoreProvider({
  children,
}: {
  children: React.ReactNode
}) {
  if (process.env.NEXT_PUBLIC_CONVEX_URL) {
    return <ConvexAdminStoreProvider>{children}</ConvexAdminStoreProvider>
  }
  return <LocalAdminStoreProvider>{children}</LocalAdminStoreProvider>
}

export function useAdminStore(): AdminStoreContextValue {
  const ctx = React.useContext(AdminStoreContext)
  if (!ctx) {
    throw new Error("useAdminStore must be used within AdminStoreProvider")
  }
  return ctx
}
