import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { fetchQuery } from "convex/nextjs"
import { api } from "@/convex/_generated/api"
import { PublicShell } from "@/components/layout/public-shell"
import { ProductDetailsView } from "@/components/products/product-details-view"
import { JsonLd } from "@/components/seo/json-ld"
import { INITIAL_PRODUCTS } from "@/lib/data/mock-data"
import {
  breadcrumbJsonLd,
  pageOpenGraph,
  productJsonLd,
} from "@/lib/seo"
import { absoluteAssetUrl } from "@/lib/site"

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
      robots: { index: false, follow: true },
    }
  }

  const title = `${product.name} (${product.sku})`
  const description =
    product.shortDescription ||
    product.fullDescription.slice(0, 160) ||
    `${product.name} — ${product.complianceBadge} medical equipment from Lumera Medical.`
  const image = product.images[0]
    ? absoluteAssetUrl(product.images[0])
    : undefined

  return {
    title,
    description,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: pageOpenGraph({
      title: `${product.name} — ${product.complianceBadge}`,
      description,
      path: `/products/${product.slug}`,
      image,
    }),
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: image ? [image] : undefined,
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
      <JsonLd
        data={productJsonLd({
          name: product.name,
          sku: product.sku,
          slug: product.slug,
          shortDescription: product.shortDescription,
          fullDescription: product.fullDescription,
          images: product.images,
          categoryName: product.categoryName,
          complianceBadge: product.complianceBadge,
          price: product.price,
          currency: product.currency,
          isDirectBuyable: product.isDirectBuyable,
          stockQuantity: product.stockQuantity,
          moq: product.moq,
        })}
      />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Equipment", path: "/products" },
          {
            name: product.categoryName,
            path: `/products?category=${encodeURIComponent(product.categorySlug)}`,
          },
          { name: product.name },
        ])}
      />
      <ProductDetailsView slug={slug} />
    </PublicShell>
  )
}
