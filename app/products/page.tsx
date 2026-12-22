import * as React from "react"
import type { Metadata } from "next"
import { PublicShell } from "@/components/layout/public-shell"
import { ProductsListingView } from "@/components/products/products-listing-view"
import { JsonLd } from "@/components/seo/json-ld"
import { Skeleton } from "@/components/ui/skeleton"
import { breadcrumbJsonLd, pageOpenGraph } from "@/lib/seo"

const TITLE = "Medical Equipment & Consumables Catalogue"
const DESCRIPTION =
  "Browse ISO-certified syringes, CSSD sterilization products, consumer disposables, hospital linen, and surgical equipment for bulk institutional procurement."

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/products" },
  openGraph: pageOpenGraph({
    title: TITLE,
    description: DESCRIPTION,
    path: "/products",
  }),
}

export default function ProductsPage() {
  return (
    <PublicShell>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Equipment", path: "/products" },
        ])}
      />
      <React.Suspense
        fallback={
          <div className="space-y-4">
            <Skeleton className="h-36 w-full rounded-lg" />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <Skeleton className="h-80 w-full rounded-md" />
              <Skeleton className="h-80 w-full rounded-md" />
              <Skeleton className="h-80 w-full rounded-md" />
            </div>
          </div>
        }
      >
        <ProductsListingView />
      </React.Suspense>
    </PublicShell>
  )
}
