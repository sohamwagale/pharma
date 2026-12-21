import type { MetadataRoute } from "next"
import { fetchQuery } from "convex/nextjs"
import { api } from "@/convex/_generated/api"
import { INITIAL_CATEGORIES, INITIAL_PRODUCTS } from "@/lib/data/mock-data"

export const dynamic = "force-dynamic"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    "https://lumera-medical.com"

  let categories: Array<{ slug: string }> = INITIAL_CATEGORIES
  let products: Array<{ slug: string }> = INITIAL_PRODUCTS

  if (process.env.NEXT_PUBLIC_CONVEX_URL) {
    try {
      const [liveCats, liveProds] = await Promise.all([
        fetchQuery(api.categories.listPublished, {}),
        fetchQuery(api.products.listActive, {}),
      ])
      if (liveCats.length > 0) categories = liveCats
      if (liveProds.length > 0) products = liveProds
    } catch {
      // Fallback to static seed records
    }
  }

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${baseUrl}/products`, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/catalogues`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${baseUrl}/about`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/contact`, changeFrequency: "monthly", priority: 0.7 },
    {
      url: `${baseUrl}/request-quote`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
  ]

  const categoryRoutes: MetadataRoute.Sitemap = categories.map((c) => ({
    url: `${baseUrl}/categories/${c.slug}`,
    changeFrequency: "weekly",
    priority: 0.85,
  }))

  const productRoutes: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${baseUrl}/products/${p.slug}`,
    changeFrequency: "weekly",
    priority: 0.8,
  }))

  return [...staticRoutes, ...categoryRoutes, ...productRoutes]
}
