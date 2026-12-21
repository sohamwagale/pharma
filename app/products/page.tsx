import * as React from "react"
import type { Metadata } from "next"
import { PublicShell } from "@/components/layout/public-shell"
import { ProductsListingView } from "@/components/products/products-listing-view"
import { Skeleton } from "@/components/ui/skeleton"

export const metadata: Metadata = {
  title: "Products Catalogue",
  description:
    "Browse ISO-certified syringes, CSSD sterilization products, consumer disposables, hospital linen, and surgical equipment for bulk procurement.",
}

export default function ProductsPage() {
  return (
    <PublicShell>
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
