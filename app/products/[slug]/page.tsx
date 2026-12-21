import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { fetchQuery } from "convex/nextjs"
import { api } from "@/convex/_generated/api"
import { PublicShell } from "@/components/layout/public-shell"
import { ProductDetailsView } from "@/components/products/product-details-view"
import { INITIAL_PRODUCTS } from "@/lib/data/mock-data"

interface PageProps {
  params: Promise<{ slug: string }>
}

async function resolveProduct(slug: string) {
  if (process.env.NEXT_PUBLIC_CONVEX_URL) {
    try {
      const live = await fetchQuery(api.products.getBySlug, { slug })
      if (live) return live
    } catch {
      // Fallback to static preview list if Convex is unreachable
    }
  }
  return INITIAL_PRODUCTS.find((p) => p.slug === slug) ?? null
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params
  const product = await resolveProduct(slug)
  if (!product) {
    return {
      title: "Product Not Found",
    }
  }
  return {
    title: `${product.name} (${product.sku})`,
    description: product.fullDescription,
    openGraph: {
      title: `${product.name} — ${product.complianceBadge}`,
      description: product.shortDescription,
      type: "website",
    },
  }
}

export default async function ProductDetailPage({ params }: PageProps) {
  const { slug } = await params
  const product = await resolveProduct(slug)
  if (!product) {
    notFound()
  }

  return (
    <PublicShell>
      <ProductDetailsView slug={slug} />
    </PublicShell>
  )
}
