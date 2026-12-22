import type { MetadataRoute } from "next"
import { fetchQuery } from "convex/nextjs"
import { api } from "@/convex/_generated/api"
import { INITIAL_CATEGORIES, INITIAL_PRODUCTS } from "@/lib/data/mock-data"
import { SITE_URL } from "@/lib/site"

export const dynamic = "force-dynamic"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let products: Array<{ slug: string }> = INITIAL_PRODUCTS.map((p) => ({
    slug: p.slug,
  }))
  let categories: Array<{ slug: string }> = INITIAL_CATEGORIES.filter(
    (c) => c.status === "Published"
  ).map((c) => ({ slug: c.slug }))

  if (process.env.NEXT_PUBLIC_CONVEX_URL) {
    try {
      const [liveProds, liveCats] = await Promise.all([
        fetchQuery(api.products.listActive, {}),
        fetchQuery(api.categories.listPublished, {}).catch(() => null),
      ])
      if (liveProds.length > 0) {
        products = liveProds.map((p: { slug: string }) => ({ slug: p.slug }))
      }
      if (liveCats && Array.isArray(liveCats) && liveCats.length > 0) {
        categories = liveCats.map((c: { slug: string }) => ({ slug: c.slug }))
      }
    } catch {
      // Fallback to static seed records
    }
  }

  const now = new Date()

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/products`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.95,
    },
    {
      url: `${SITE_URL}/catalogues`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.85,
    },
    {
      url: `${SITE_URL}/about`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/contact`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.75,
    },
    {
      url: `${SITE_URL}/request-quote`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.85,
    },
  ]

  const categoryRoutes: MetadataRoute.Sitemap = categories.map((c) => ({
    url: `${SITE_URL}/products?category=${encodeURIComponent(c.slug)}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.8,
  }))

  const productRoutes: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${SITE_URL}/products/${p.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.85,
  }))

  return [...staticRoutes, ...categoryRoutes, ...productRoutes]
}
