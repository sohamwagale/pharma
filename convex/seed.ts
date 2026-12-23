import { mutation } from "./_generated/server"
import { requireAdmin } from "./auth"
import { SEED_PRODUCTS } from "./seedData"

const ZONE_BY_CATEGORY = {
  syringes: "Zone A",
  "cssd-products": "Zone B",
  "consumer-disposables": "Zone C",
  "hospital-linen": "Zone D",
  "surgical-equipment": "Zone E",
} as const

export const seedAll = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx)
    const skuCounts: Record<string, number> = {}
    for (const p of SEED_PRODUCTS) {
      skuCounts[p.categorySlug] = (skuCounts[p.categorySlug] ?? 0) + 1
    }

    const existingCategories = await ctx.db.query("categories").collect()
    let seededCategories = 0
    if (existingCategories.length === 0) {
      const categories = [
        {
          slug: "syringes" as const,
          name: "Syringes",
          shortName: "Syringes",
          tagline: "Hypodermic & Safety Injection Systems",
          description:
            "EO-sterilized Luer-Lock, Luer-Slip, insulin, and auto-disable safety syringes manufactured to ISO 7886-1.",
          image: "/images/homepage_desktop/image_4.png",
          skuCount: skuCounts["syringes"] ?? 0,
          order: 1,
          featured: true,
          status: "Published" as const,
          subcategories: [
            "Luer-Lock",
            "Luer-Slip",
            "Safety Syringes",
            "Insulin",
          ],
        },
        {
          slug: "cssd-products" as const,
          name: "CSSD Products",
          shortName: "CSSD",
          tagline: "Central Sterile Services Department",
          description:
            "Validated chemical indicators, Bowie-Dick test packs, Tyvek sterilization reels, and rigid instrument cassettes engineered for hospital CSSD workflows.",
          image: "/images/product_category_cssd_desktop/image_1.png",
          skuCount: skuCounts["cssd-products"] ?? 0,
          order: 2,
          featured: true,
          status: "Published" as const,
          subcategories: [
            "Bowie-Dick Packs",
            "Sterilization Pouches",
            "Indicator Tapes",
            "Chemical Integrators",
          ],
        },
        {
          slug: "consumer-disposables" as const,
          name: "Consumer Disposables",
          shortName: "Disposables",
          tagline: "Clinical & Cleanroom Consumables",
          description:
            "Powder-free nitrile examination gloves, surgical masks, IV infusion sets, gauze swabs, and sterile dressing kits.",
          image: "/images/admin_categories_desktop/image_2.png",
          skuCount: skuCounts["consumer-disposables"] ?? 0,
          order: 3,
          featured: true,
          status: "Published" as const,
          subcategories: [
            "Examination Gloves",
            "IV Infusion",
            "Wound Care",
            "PPE",
          ],
        },
        {
          slug: "hospital-linen" as const,
          name: "Hospital Linen",
          shortName: "Linen",
          tagline: "OR Barrier Drapes & Ward Textiles",
          description:
            "SMS surgical drape packs, fluid-resistant sterile gowns, patient sheets, and operating theatre barrier textiles.",
          image: "/images/admin_categories_desktop/image_3.png",
          skuCount: skuCounts["hospital-linen"] ?? 0,
          order: 4,
          featured: true,
          status: "Published" as const,
          subcategories: [
            "Surgical Drapes",
            "Isolation Gowns",
            "Ward Textiles",
          ],
        },
        {
          slug: "surgical-equipment" as const,
          name: "Surgical Equipment",
          shortName: "Surgical",
          tagline: "German-Grade Stainless Instrumentation",
          description:
            "German-grade 420 & 316L stainless steel forceps, retractors, needle holders, and modular OR instrument trays.",
          image: "/images/homepage_desktop/image_2.png",
          skuCount: skuCounts["surgical-equipment"] ?? 0,
          order: 5,
          featured: true,
          status: "Published" as const,
          subcategories: [
            "Needle Holders",
            "Forceps & Clamps",
            "Retractors",
            "Sterile Trays",
          ],
        },
      ]
      for (const cat of categories) {
        await ctx.db.insert("categories", cat)
        seededCategories++
      }
    } else {
      for (const cat of existingCategories) {
        const nextCount = skuCounts[cat.slug]
        if (typeof nextCount === "number" && cat.skuCount !== nextCount) {
          await ctx.db.patch(cat._id, { skuCount: nextCount })
        }
      }
    }

    // Idempotently insert any product from SEED_PRODUCTS whose SKU isn't already in Convex
    const existingProducts = await ctx.db.query("products").collect()
    const existingSkus = new Set(existingProducts.map((p) => p.sku))
    let seededProducts = 0
    for (let i = 0; i < SEED_PRODUCTS.length; i++) {
      const prod = SEED_PRODUCTS[i]
      if (existingSkus.has(prod.sku)) continue
      const zone = ZONE_BY_CATEGORY[prod.categorySlug]
      const rack = String((i % 6) + 1).padStart(2, "0")
      const bin = (i % 4) + 1
      await ctx.db.insert("products", {
        ...prod,
        stockQuantity: 120 + ((i * 73) % 1400),
        reorderLevel: 100 + ((i * 19) % 200),
        reservedQuantity: (i * 11) % 60,
        unitCost: Number((12 + ((i * 17) % 135) + 0.5).toFixed(2)),
        lotNumber: `LOT-2026-${prod.sku.slice(-3)}`,
        expiryDate:
          prod.categorySlug === "surgical-equipment"
            ? "2036-12-31"
            : "2030-06-30",
        warehouseLocation: `${zone} · Rack ${rack} · Bin ${bin}`,
        lastRestockedAt: "2026-12-12T10:00:00.000Z",
      })
      existingSkus.add(prod.sku)
      seededProducts++
    }

    // Keep gallery links in sync for products that were already seeded
    let updatedProductImages = 0
    for (const prod of SEED_PRODUCTS) {
      const existing = existingProducts.find((p) => p.sku === prod.sku)
      if (
        existing &&
        JSON.stringify(existing.images) !== JSON.stringify(prod.images)
      ) {
        await ctx.db.patch(existing._id, { images: prod.images })
        updatedProductImages++
      }
    }

    const existingCatalogues = await ctx.db.query("catalogues").collect()
    let seededCatalogues = 0
    if (existingCatalogues.length === 0) {
      const catalogues = [
        {
          title: "Master Institutional Equipment Catalogue 2026",
          categoryScope: "All 5 Categories",
          edition: "2026 Edition",
          version: "v4.2",
          fileSize: "18.4 MB",
          pageCount: 184,
          downloads: 612,
          description:
            "Complete B2B institutional procurement guide covering all 148 active SKUs across syringes, CSSD, disposables, linen, and surgical hardware.",
          previewImage: "/images/pdf_catalogues_desktop/image_1.png",
          status: "Published" as const,
          updatedAt: "Dec 2026",
        },
        {
          title: "Syringes & Injection Systems",
          categoryScope: "Syringes",
          categorySlug: "syringes" as const,
          edition: "2026 Edition",
          version: "v2.5",
          fileSize: "4.2 MB",
          pageCount: 48,
          downloads: 204,
          description:
            "Complete SKU matrix for Luer-Lock, Luer-Slip, insulin, and safety-engineered syringes.",
          previewImage: "/images/pdf_catalogues_desktop/image_1.png",
          status: "Published" as const,
          updatedAt: "Nov 2026",
        },
        {
          title: "CSSD & Sterilization Monitoring",
          categoryScope: "CSSD Products",
          categorySlug: "cssd-products" as const,
          edition: "2026 Edition",
          version: "v3.8",
          fileSize: "6.8 MB",
          pageCount: 72,
          downloads: 318,
          description:
            "Autoclave indicator tapes, Tyvek pouches, Bowie-Dick packs, and biological indicators.",
          previewImage: "/images/pdf_catalogues_desktop/image_2.png",
          status: "Published" as const,
          updatedAt: "Dec 2026",
        },
        {
          title: "Consumer Disposables & Cleanroom PPE",
          categoryScope: "Consumer Disposables",
          categorySlug: "consumer-disposables" as const,
          edition: "2026 Edition",
          version: "v2.9",
          fileSize: "5.1 MB",
          pageCount: 54,
          downloads: 176,
          description:
            "Nitrile examination gloves, IV infusion sets, surgical masks, and wound dressings.",
          previewImage: "/images/pdf_catalogues_desktop/image_2.png",
          status: "Published" as const,
          updatedAt: "Oct 2026",
        },
        {
          title: "Hospital Linen & Barrier Drapes",
          categoryScope: "Hospital Linen",
          categorySlug: "hospital-linen" as const,
          edition: "2026 Edition",
          version: "v1.9",
          fileSize: "3.9 MB",
          pageCount: 36,
          downloads: 142,
          description:
            "Sterile surgical drape packs, reusable barrier gowns, and ward textiles.",
          previewImage: "/images/pdf_catalogues_desktop/image_3.png",
          status: "Published" as const,
          updatedAt: "Nov 2026",
        },
        {
          title: "Surgical Instruments & Hospital Linen",
          categoryScope: "Surgical & Linen",
          categorySlug: "surgical-equipment" as const,
          edition: "2026 Edition",
          version: "v3.1",
          fileSize: "8.1 MB",
          pageCount: 96,
          downloads: 286,
          description:
            "German 420 stainless steel forceps, needle holders, retractors, and OR sets.",
          previewImage: "/images/pdf_catalogues_desktop/image_4.png",
          status: "Published" as const,
          updatedAt: "Dec 2026",
        },
      ]
      for (const catlog of catalogues) {
        await ctx.db.insert("catalogues", catlog)
        seededCatalogues++
      }
    }

    const existingEnquiries = await ctx.db.query("enquiries").collect()
    let seededEnquiries = 0
    if (existingEnquiries.length === 0) {
      const enquiries = [
        {
          referenceCode: "ENQ-2026-0842",
          institutionName: "St. Jude Medical Center",
          institutionType: "Hospital / Medical Center",
          contactPerson: "Dr. Elena Vance",
          contactRole: "Head of CSSD Procurement",
          email: "e.vance@stjudemed.org",
          phone: "+1 (617) 555-0148",
          deliveryRegion: "Boston, MA (Central Receiving)",
          targetDelivery: "Jan 15, 2027 (Recurring Q1)",
          primaryCategory: "CSSD Products",
          estimatedVolume: "2,500 packs",
          status: "New" as const,
          submittedAt: "Dec 21, 2026",
          notes:
            "Require ISO 11140-4 Certificate of Analysis per shipment lot.",
          internalNote: "",
          lineItems: [
            {
              sku: "MV-CSS-104",
              productName: "Bowie-Dick Test Pack",
              quantity: "2,500 packs",
            },
            {
              sku: "MV-CSS-126",
              productName: "Class 5 Integrator Strip",
              quantity: "400 boxes",
            },
          ],
        },
        {
          referenceCode: "ENQ-2026-0841",
          institutionName: "Northside Surgical Trust",
          institutionType: "Hospital / Medical Center",
          contactPerson: "Marcus Thorne",
          contactRole: "Surgical Materials Manager",
          email: "m.thorne@northsidesurgical.org",
          phone: "+1 (312) 555-0182",
          deliveryRegion: "Chicago, IL (OR Supply Dock B)",
          targetDelivery: "Jan 22, 2027",
          primaryCategory: "Surgical Equipment",
          estimatedVolume: "450 units",
          status: "In Review" as const,
          submittedAt: "Dec 21, 2026",
          notes:
            "Requesting volume tier pricing for 18cm and 20cm TC needle holders.",
          internalNote: "Checking German forge batch allocation for Q1.",
          lineItems: [
            {
              sku: "MV-SRG-308",
              productName: "Mayo-Hegar Needle Holder 18cm",
              quantity: "450 units",
            },
          ],
        },
        {
          referenceCode: "ENQ-2026-0839",
          institutionName: "Apex Pharma Manufacturing",
          institutionType: "Pharmaceutical Manufacturer",
          contactPerson: "Priya Nair",
          contactRole: "Cleanroom Supply Lead",
          email: "p.nair@apexpharma.com",
          phone: "+1 (908) 555-0133",
          deliveryRegion: "Newark, NJ (GMP Warehouse 4)",
          targetDelivery: "Feb 01, 2027",
          primaryCategory: "Syringes",
          estimatedVolume: "80,000 units",
          status: "New" as const,
          submittedAt: "Dec 20, 2026",
          notes:
            "Need palletized EO-sterile 5ml Luer-Lock syringes with full lot CoA.",
          internalNote: "",
          lineItems: [
            {
              sku: "MV-SYR-005",
              productName: "Luer-Lock Syringe 5ml",
              quantity: "80,000 units",
            },
            {
              sku: "MV-DSP-210",
              productName: "Nitrile Examination Gloves",
              quantity: "500 cases",
            },
          ],
        },
        {
          referenceCode: "ENQ-2026-0836",
          institutionName: "Metro General Hospital",
          institutionType: "Hospital / Medical Center",
          contactPerson: "David Kim",
          contactRole: "Director of Supply Chain",
          email: "d.kim@metrogeneral.org",
          phone: "+1 (614) 555-0177",
          deliveryRegion: "Columbus, OH",
          targetDelivery: "Jan 10, 2027",
          primaryCategory: "Hospital Linen",
          estimatedVolume: "1,200 sets",
          status: "Quoted" as const,
          submittedAt: "Dec 19, 2026",
          notes: "Annual OR drape contract renewal.",
          internalNote: "QT-2026-4410 dispatched via institutional portal.",
          lineItems: [
            {
              sku: "MV-LIN-402",
              productName: "Sterile Surgical Drape Pack",
              quantity: "1,200 sets",
            },
          ],
        },
        {
          referenceCode: "ENQ-2026-0831",
          institutionName: "Mercy Care Health Network",
          institutionType: "Clinic / Nursing Home",
          contactPerson: "Hannah Abbott",
          contactRole: "Regional Buyer",
          email: "habbott@mercycarehealth.org",
          phone: "+1 (404) 555-0199",
          deliveryRegion: "Atlanta, GA",
          targetDelivery: "Dec 30, 2026",
          primaryCategory: "Consumer Disposables",
          estimatedVolume: "600 cases",
          status: "Archived" as const,
          submittedAt: "Dec 15, 2026",
          notes: "Completed Q4 restock order.",
          internalNote: "Converted to PO-88219.",
          lineItems: [
            {
              sku: "MV-DSP-210",
              productName: "Nitrile Examination Gloves",
              quantity: "600 cases",
            },
          ],
        },
      ]
      for (const enq of enquiries) {
        await ctx.db.insert("enquiries", enq)
        seededEnquiries++
      }
    }

    const existingSiteContent = await ctx.db
      .query("siteContent")
      .withIndex("by_key", (q) => q.eq("key", "default"))
      .unique()
    let seededSiteContent = 0
    if (!existingSiteContent) {
      await ctx.db.insert("siteContent", {
        key: "default",
        utilityAnnouncement:
          "ISO 13485:2016 Certified Institutional Supplier · Direct Bulk Procurement Only",
        procurementHotline: "+1 (800) 555-0194",
        heroBadge: "Hospital & Pharmaceutical Procurement",
        heroHeadline: "Clinical-Grade Equipment for Institutional Supply",
        heroSubheadline:
          "Direct B2B catalogue of ISO-certified syringes, CSSD sterilization consumables, hospital linen, and precision surgical instruments with batch-level traceability.",
        heroPrimaryCta: "Explore Products",
        heroSecondaryCta: "Request a Quote",
        aboutHeadline: "Built for Hospital & Pharmaceutical Procurement",
        aboutDescription:
          "Lumera Medical partners with hospital groups, clinical laboratories, and pharmaceutical manufacturers to standardize sterile consumables and surgical hardware under one audited supply chain.",
        contactEmail: "tenders@lumera-medical.com",
        headquartersAddress:
          "4800 Medical Logistics Parkway, Suite 300, Columbus, OH 43215",
        operatingHours: "Mon–Fri · 08:00–18:00 EST",
      })
      seededSiteContent = 1
    }

    const existingMessages = await ctx.db.query("contactMessages").collect()
    let seededMessages = 0
    if (existingMessages.length === 0) {
      const messages = [
        {
          name: "Dr. Sarah Jenkins",
          email: "s.jenkins@riverdalehealth.org",
          organization: "Riverdale Health Network",
          message:
            "Can you share the updated ISO 13485 certificate and Q1 2027 tender lead times for CSSD consumables?",
          status: "New" as const,
          submittedAt: "Dec 21, 2026",
        },
        {
          name: "Rajiv Mehta",
          email: "r.mehta@biopharm-labs.com",
          organization: "BioPharm Labs Pvt Ltd",
          message:
            "Interested in regional distribution partnership for Luer-Lock syringes and sterile surgical drape packs.",
          status: "Read" as const,
          submittedAt: "Dec 19, 2026",
        },
      ]
      for (const msg of messages) {
        await ctx.db.insert("contactMessages", msg)
        seededMessages++
      }
    }

    const existingTx = await ctx.db.query("inventoryTransactions").collect()
    let seededTransactions = 0
    if (existingTx.length === 0) {
      const allProducts = await ctx.db.query("products").collect()
      const bySku = new Map(allProducts.map((p) => [p.sku, p]))
      const samples = [
        {
          sku: "MV-SYR-005",
          type: "IN" as const,
          quantityChange: 500,
          previousStock: 1350,
          newStock: 1850,
          reference: "PO-2026-991",
          reason: "Quarterly cleanroom batch receipt",
          performedBy: "Warehouse Ops",
          createdAt: "2026-12-10T09:30:00.000Z",
        },
        {
          sku: "MV-CSS-104",
          type: "OUT" as const,
          quantityChange: -60,
          previousStock: 200,
          newStock: 140,
          reference: "ENQ-2026-0836",
          reason: "Dispatched to Metro General Hospital",
          performedBy: "Dispatch Desk",
          createdAt: "2026-12-18T11:20:00.000Z",
        },
        {
          sku: "MV-DSP-210",
          type: "OUT" as const,
          quantityChange: -120,
          previousStock: 120,
          newStock: 0,
          reference: "PO-88219",
          reason: "Mercy Care Health Network Q4 restock fulfillment",
          performedBy: "Dispatch Desk",
          createdAt: "2026-12-15T16:40:00.000Z",
        },
        {
          sku: "MV-SRG-308",
          type: "IN" as const,
          quantityChange: 25,
          previousStock: 39,
          newStock: 64,
          reference: "PO-2026-998",
          reason: "German forge shipment inspection passed",
          performedBy: "QA Receiving",
          createdAt: "2026-12-15T15:00:00.000Z",
        },
      ]
      for (const s of samples) {
        const prod = bySku.get(s.sku)
        if (!prod) continue
        await ctx.db.insert("inventoryTransactions", {
          productId: prod._id,
          sku: prod.sku,
          productName: prod.name,
          type: s.type,
          quantityChange: s.quantityChange,
          previousStock: s.previousStock,
          newStock: s.newStock,
          lotNumber: prod.lotNumber,
          reference: s.reference,
          reason: s.reason,
          performedBy: s.performedBy,
          createdAt: s.createdAt,
        })
        seededTransactions++
      }
    }

    return {
      seededCategories,
      seededProducts,
      updatedProductImages,
      seededCatalogues,
      seededEnquiries,
      seededSiteContent,
      seededMessages,
      seededTransactions,
    }
  },
})

const DIRECT_BUY_CATEGORIES = new Set(["consumer-disposables"])
const DIRECT_BUY_SKUS = new Set([
  "MV-SYR-002",
  "MV-SYR-005",
  "MV-SYR-010",
  "MV-SYR-103",
  "MV-SYR-301",
  "MV-LIN-418",
  "MV-LIN-422",
  "MV-CSS-120",
  "MV-CSS-131",
])

export const seedCommercePricing = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx)
    const products = await ctx.db.query("products").collect()
    let updated = 0
    for (const product of products) {
      const isDirectBuyable =
        DIRECT_BUY_CATEGORIES.has(product.categorySlug) ||
        DIRECT_BUY_SKUS.has(product.sku)

      // Derive a realistic public list/B2C price from unitCost with ~35% margin
      const baseCost = product.unitCost ?? 28
      const listPrice = Math.round(baseCost * 1.35 * 100) / 100

      if (
        product.isDirectBuyable !== isDirectBuyable ||
        product.price === undefined ||
        product.currency === undefined
      ) {
        await ctx.db.patch(product._id, {
          isDirectBuyable,
          price: isDirectBuyable ? (product.price ?? listPrice) : product.price,
          currency: product.currency ?? "USD",
        })
        updated++
      }
    }
    return { totalProducts: products.length, updated }
  },
})

export const fixMedivanceBranding = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx)
    const site = await ctx.db
      .query("siteContent")
      .withIndex("by_key", (q) => q.eq("key", "default"))
      .unique()
    if (!site) return { updated: false }
    await ctx.db.patch(site._id, {
      contactEmail: site.contactEmail.replace(
        "medivance-supply.com",
        "lumera-medical.com"
      ),
      aboutDescription: site.aboutDescription.replace(/Medivance/g, "Lumera"),
    })
    return { updated: true }
  },
})
