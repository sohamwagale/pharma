"use client"

import * as React from "react"
import Image from "next/image"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { ArrowRight, Download } from "lucide-react"
import { toast } from "sonner"
import { ProductCard } from "@/components/products/product-card"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useAdminStore } from "@/lib/store/admin-store"
import { cn } from "@/lib/utils"

export function CategoryDetailsView({ slug }: { slug: string }) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const { categories, products, catalogues, incrementCatalogueDownload } =
    useAdminStore()
  const category = categories.find((c) => c.slug === slug) ?? categories[0]

  const selectedSubcategory = searchParams.get("sub") || "all"

  function setSelectedSubcategory(sub: string) {
    const next = new URLSearchParams(searchParams.toString())
    if (sub === "all") {
      next.delete("sub")
    } else {
      next.set("sub", sub)
    }
    const qs = next.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
  }

  const categoryProducts = products.filter(
    (p) => p.categorySlug === category.slug && p.status === "Active"
  )

  const filteredProducts =
    selectedSubcategory === "all"
      ? categoryProducts
      : categoryProducts.filter((p) => p.subcategory === selectedSubcategory)

  const relatedCategories = categories.filter((c) => c.slug !== category.slug)
  const matchingCatalogue = catalogues.find(
    (c) => c.categorySlug === category.slug
  )

  function handleDownloadCategoryPdf() {
    if (matchingCatalogue) {
      incrementCatalogueDownload(matchingCatalogue.id)
    }
    if (matchingCatalogue?.fileUrl) {
      window.open(matchingCatalogue.fileUrl, "_blank", "noopener,noreferrer")
      toast.success(`Opening ${category.name} Catalogue PDF`)
    } else {
      toast.info(`${category.name} Catalogue`, {
        description:
          "Upload a PDF file in Admin → Catalogues to enable direct downloads.",
      })
    }
  }

  return (
    <>
      <PageBreadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: "Categories", href: "/products" },
          { label: category.name },
        ]}
      />

      {/* Category Banner */}
      <section
        aria-label={`${category.name} Category Overview`}
        className="relative flex min-h-[280px] items-end overflow-hidden rounded-lg border border-border bg-muted p-4 sm:min-h-[340px] sm:p-6"
      >
        <Image
          src={category.image}
          alt={category.name}
          fill
          className="object-cover"
        />
        <div className="relative z-10 flex max-w-xl flex-col gap-2.5 rounded-md border border-border bg-card p-5 sm:p-6">
          <Badge variant="secondary" className="w-fit">
            {category.tagline}
          </Badge>
          <h1 className="text-2xl font-semibold text-foreground sm:text-3xl">
            {category.name}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {category.description}
          </p>
        </div>
      </section>

      {/* Category Filters Bar */}
      <section className="flex flex-col justify-between gap-3 rounded-md border border-border bg-card p-4 md:flex-row md:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-semibold text-muted-foreground">
            Subcategory:
          </span>
          <button
            type="button"
            onClick={() => setSelectedSubcategory("all")}
            className={cn(
              "rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors",
              selectedSubcategory === "all"
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            )}
          >
            All {category.shortName} ({categoryProducts.length})
          </button>
          {category.subcategories.map((sub) => (
            <button
              key={sub}
              type="button"
              onClick={() => setSelectedSubcategory(sub)}
              className={cn(
                "rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors",
                selectedSubcategory === sub
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              )}
            >
              {sub}
            </button>
          ))}
        </div>

        <Button
          type="button"
          variant="secondary"
          onClick={handleDownloadCategoryPdf}
          className="shrink-0 rounded-md font-semibold"
        >
          <Download className="size-4" aria-hidden="true" />
          <span>{category.shortName} Catalogue PDF</span>
        </Button>
      </section>

      {/* Category Products 4-Column Grid */}
      {filteredProducts.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-card p-10 text-center">
          <p className="text-base font-semibold text-foreground">
            No products in this subcategory yet
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => setSelectedSubcategory("all")}
          >
            Show All {category.name}
          </Button>
        </div>
      ) : (
        <section
          aria-label={`${category.name} Products`}
          className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              badgeMode="compliance"
            />
          ))}
        </section>
      )}

      {/* Related Categories */}
      <section className="flex flex-col gap-4">
        <div className="rounded border border-border bg-card px-4 py-3 text-center">
          <h2 className="text-lg font-semibold text-foreground">
            Related Equipment Categories
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {relatedCategories.map((rel) => (
            <Link
              key={rel.id}
              href={`/categories/${rel.slug}`}
              className="flex items-center justify-between rounded-md border border-border bg-card p-4 transition-colors hover:bg-muted/40"
            >
              <span className="text-sm font-semibold text-foreground">
                {rel.name}
              </span>
              <ArrowRight
                className="size-4 shrink-0 text-primary"
                aria-hidden="true"
              />
            </Link>
          ))}
        </div>
      </section>

      {/* Enquiry CTA */}
      <section className="flex flex-col justify-between gap-5 rounded-lg border border-border bg-card p-6 sm:p-8 md:flex-row md:items-center">
        <div>
          <h2 className="text-xl font-semibold text-foreground sm:text-2xl">
            Outfitting a Hospital {category.shortName} Department?
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Request a consolidated annual supply quotation with scheduled
            quarterly deliveries.
          </p>
        </div>
        <Link
          href="/request-quote"
          className="inline-flex shrink-0 items-center justify-center rounded-md bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Request a Quote
        </Link>
      </section>
    </>
  )
}
