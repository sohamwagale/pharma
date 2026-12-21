import * as React from "react"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { fetchQuery } from "convex/nextjs"
import { api } from "@/convex/_generated/api"
import { CategoryDetailsView } from "@/components/categories/category-details-view"
import { PublicShell } from "@/components/layout/public-shell"
import { INITIAL_CATEGORIES } from "@/lib/data/mock-data"

interface PageProps {
  params: Promise<{ slug: string }>
}

async function resolveCategory(slug: string) {
  if (process.env.NEXT_PUBLIC_CONVEX_URL) {
    try {
      const live = await fetchQuery(api.categories.getBySlug, { slug })
      if (live) return live
    } catch {
      // Fallback to static preview list if Convex is unreachable
    }
  }
  return INITIAL_CATEGORIES.find((c) => c.slug === slug) ?? null
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params
  const category = await resolveCategory(slug)
  if (!category) {
    return { title: "Category Not Found" }
  }
  return {
    title: `${category.name} — Institutional Medical Supply`,
    description: category.description,
    openGraph: {
      title: `${category.name} | Lumera Medical`,
      description: category.description,
      type: "website",
    },
  }
}

export default async function CategoryDetailPage({ params }: PageProps) {
  const { slug } = await params
  const category = await resolveCategory(slug)
  if (!category) {
    notFound()
  }

  return (
    <PublicShell>
      <React.Suspense
        fallback={
          <div className="p-8 text-sm text-muted-foreground">
            Loading category...
          </div>
        }
      >
        <CategoryDetailsView slug={slug} />
      </React.Suspense>
    </PublicShell>
  )
}
