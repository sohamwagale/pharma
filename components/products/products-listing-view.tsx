"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { ArrowLeftRight, Filter, Search, X } from "lucide-react"
import { toast } from "sonner"
import { ProductCard } from "@/components/products/product-card"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
import { ScrollReveal } from "@/components/shared/scroll-reveal"
import { SlidingTabs } from "@/components/shared/sliding-tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { useAdminStore } from "@/lib/store/admin-store"
import type { Product } from "@/lib/types"

const STERILIZATION_METHODS = [
  "EO Gas Sterilized",
  "Steam Autoclave",
  "Plasma & EO Gas",
  "Autoclavable Stainless",
  "Non-Sterile / AQL 1.5",
]

type SortOption = "featured" | "name-asc" | "sku-asc"

export function ProductsListingView() {
  const searchParams = useSearchParams()
  const { products, categories } = useAdminStore()
  const initialQuery = searchParams.get("q") || ""
  const initialCat = searchParams.get("category") || "all"

  const [searchQuery, setSearchQuery] = React.useState(initialQuery)
  const [selectedCategory, setSelectedCategory] = React.useState(initialCat)
  const [selectedSterilization, setSelectedSterilization] = React.useState<
    string[]
  >([])
  const [sortBy, setSortBy] = React.useState<SortOption>("featured")
  const [compareIds, setCompareIds] = React.useState<string[]>([])
  const [compareOpen, setCompareOpen] = React.useState(false)

  const activeProducts = React.useMemo(
    () => products.filter((p) => p.status === "Active"),
    [products]
  )

  const filteredProducts = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const list = activeProducts.filter((product) => {
      const matchesCategory =
        selectedCategory === "all" || product.categorySlug === selectedCategory
      const matchesSearch =
        !q ||
        product.name.toLowerCase().includes(q) ||
        product.sku.toLowerCase().includes(q) ||
        product.complianceBadge.toLowerCase().includes(q) ||
        product.categoryName.toLowerCase().includes(q)
      const matchesSterilization =
        selectedSterilization.length === 0 ||
        selectedSterilization.includes(product.sterilizationMethod)
      return matchesCategory && matchesSearch && matchesSterilization
    })

    if (sortBy === "name-asc") {
      return [...list].sort((a, b) => a.name.localeCompare(b.name))
    }
    if (sortBy === "sku-asc") {
      return [...list].sort((a, b) => a.sku.localeCompare(b.sku))
    }
    return [...list].sort((a, b) => Number(b.featured) - Number(a.featured))
  }, [
    activeProducts,
    searchQuery,
    selectedCategory,
    selectedSterilization,
    sortBy,
  ])

  const comparedProducts = activeProducts.filter((p) =>
    compareIds.includes(p.id)
  )

  const categoryTabOptions = React.useMemo(
    () => [
      { value: "all", label: `All (${activeProducts.length})` },
      ...categories.map((cat) => ({ value: cat.slug, label: cat.shortName })),
    ],
    [categories, activeProducts.length]
  )

  function toggleSterilization(method: string) {
    setSelectedSterilization((prev) =>
      prev.includes(method)
        ? prev.filter((m) => m !== method)
        : [...prev, method]
    )
  }

  function handleToggleCompare(product: Product) {
    setCompareIds((prev) => {
      if (prev.includes(product.id)) {
        return prev.filter((id) => id !== product.id)
      }
      if (prev.length >= 3) {
        toast.info("Compare up to 3 products at a time")
        return prev
      }
      return [...prev, product.id]
    })
  }

  function resetFilters() {
    setSearchQuery("")
    setSelectedCategory("all")
    setSelectedSterilization([])
    setSortBy("featured")
  }

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    selectedCategory !== "all" ||
    selectedSterilization.length > 0

  const filterSidebarContent = (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between border-b border-border pb-2">
        <h2 className="text-base font-semibold text-foreground">
          Technical Filters
        </h2>
        <button
          type="button"
          onClick={resetFilters}
          className="cursor-pointer text-xs font-semibold text-primary hover:underline"
        >
          Reset
        </button>
      </div>

      <div className="flex flex-col gap-2.5">
        <h3 className="text-xs font-semibold tracking-wide text-foreground uppercase">
          Sterilization Method
        </h3>
        {STERILIZATION_METHODS.map((method) => (
          <Label
            key={method}
            className="flex cursor-pointer items-center gap-2.5 text-sm font-normal text-muted-foreground"
          >
            <Checkbox
              checked={selectedSterilization.includes(method)}
              onCheckedChange={() => toggleSterilization(method)}
            />
            <span>{method}</span>
          </Label>
        ))}
      </div>

      <div className="flex flex-col gap-2 border-t border-border pt-3">
        <h3 className="text-xs font-semibold tracking-wide text-foreground uppercase">
          Procurement Mode
        </h3>
        <p className="text-xs leading-relaxed text-muted-foreground">
          All SKUs are supplied in institutional case, carton, and pallet
          quantities with batch CoA documentation.
        </p>
      </div>
    </div>
  )

  return (
    <>
      {/* Page Header & Search Bar */}
      <section className="flex flex-col gap-5 rounded-lg border border-border bg-card p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex flex-col gap-2">
            <PageBreadcrumb
              items={[{ label: "Home", href: "/" }, { label: "Equipment" }]}
            />
            <div className="inline-flex items-center gap-2 pt-1 text-xs font-semibold tracking-widest text-primary uppercase">
              <span className="h-2 w-2 rounded-md bg-primary" />
              Institutional Catalogue
            </div>
            <h1 className="text-3xl font-normal tracking-tight text-foreground sm:text-4xl">
              Medical Equipment &amp; Consumables
            </h1>
          </div>

          <div className="flex w-full items-center gap-2 lg:w-96">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by product name, SKU, or ISO..."
                aria-label="Search products"
                className="rounded-md pl-10"
              />
            </div>

            <Sheet>
              <SheetTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="shrink-0 rounded-md lg:hidden"
                    aria-label="Open technical filters"
                  />
                }
              >
                <Filter className="size-4" aria-hidden="true" />
              </SheetTrigger>
              <SheetContent side="left" className="w-80 p-6">
                <SheetHeader className="mb-4">
                  <SheetTitle>Filter Products</SheetTitle>
                </SheetHeader>
                {filterSidebarContent}
              </SheetContent>
            </Sheet>
          </div>
        </div>

        {/* Sliding Category Tabs */}
        <div className="border-t border-border pt-3">
          <SlidingTabs
            options={categoryTabOptions}
            value={selectedCategory}
            onChange={setSelectedCategory}
            ariaLabel="Filter products by category"
          />
        </div>
      </section>

      {/* Main 12-Col Split: Left Filters + Right Product Grid */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <aside className="hidden rounded-md border border-border bg-card p-5 lg:col-span-3 lg:block">
          {filterSidebarContent}
        </aside>

        <div className="flex flex-col gap-4 lg:col-span-9">
          {/* Toolbar: Count, Active Filter Chips & Sort */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted-foreground tabular-nums">
                Showing {filteredProducts.length} of {activeProducts.length}{" "}
                products
              </span>
              {selectedCategory !== "all" && (
                <Badge variant="secondary" className="gap-1 pr-1.5">
                  {categories.find((c) => c.slug === selectedCategory)?.name}
                  <button
                    type="button"
                    aria-label="Remove category filter"
                    onClick={() => setSelectedCategory("all")}
                    className="cursor-pointer hover:text-foreground"
                  >
                    <X className="size-3" />
                  </button>
                </Badge>
              )}
              {selectedSterilization.map((method) => (
                <Badge key={method} variant="outline" className="gap-1 pr-1.5">
                  {method}
                  <button
                    type="button"
                    aria-label={`Remove ${method} filter`}
                    onClick={() => toggleSterilization(method)}
                    className="cursor-pointer hover:text-foreground"
                  >
                    <X className="size-3" />
                  </button>
                </Badge>
              ))}
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="cursor-pointer text-xs font-semibold text-primary hover:underline"
                >
                  Clear all
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Sort:</span>
              <Select
                value={sortBy}
                onValueChange={(v) => v && setSortBy(v as SortOption)}
              >
                <SelectTrigger className="h-8 w-40 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="end">
                  <SelectItem value="featured">Featured</SelectItem>
                  <SelectItem value="name-asc">Name A–Z</SelectItem>
                  <SelectItem value="sku-asc">SKU Ascending</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-card p-10 text-center">
              <p className="text-base font-semibold text-foreground">
                No matching products found
              </p>
              <p className="max-w-md text-sm text-muted-foreground">
                Try clearing your sterilization filters or searching by SKU
                prefix (e.g. MV-CSS, MV-SYR).
              </p>
              <Button type="button" variant="outline" onClick={resetFilters}>
                Reset Filters
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {filteredProducts.map((product, idx) => (
                <ScrollReveal
                  key={product.id}
                  delayMs={Math.min(idx % 6, 5) * 45}
                  className="h-full"
                >
                  <ProductCard
                    product={product}
                    isComparing={compareIds.includes(product.id)}
                    onToggleCompare={handleToggleCompare}
                  />
                </ScrollReveal>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Floating Compare Bar */}
      {comparedProducts.length > 0 && (
        <div className="fixed bottom-6 left-1/2 z-30 flex -translate-x-1/2 items-center gap-3 rounded-md border border-border bg-card/95 px-4 py-2.5 shadow-xl backdrop-blur-xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
            <ArrowLeftRight
              className="size-4 text-primary"
              aria-hidden="true"
            />
            <span>{comparedProducts.length}/3 selected</span>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => setCompareOpen(true)}
            className="h-7 rounded-md px-3.5 text-xs"
          >
            Compare Specs
          </Button>
          <button
            type="button"
            aria-label="Clear compare list"
            onClick={() => setCompareIds([])}
            className="cursor-pointer text-muted-foreground hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      {/* Side-by-Side Comparison Dialog */}
      <Dialog open={compareOpen} onOpenChange={setCompareOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Side-by-Side Specification Comparison</DialogTitle>
            <DialogDescription>
              Compare regulatory standards, sterilization methods, MOQ, and
              packaging configurations.
            </DialogDescription>
          </DialogHeader>

          <div className="overflow-x-auto pt-2">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="w-36 py-3 pr-4 text-xs font-semibold text-muted-foreground">
                    Attribute
                  </th>
                  {comparedProducts.map((p) => (
                    <th key={p.id} className="min-w-[160px] px-3 py-3">
                      <Link
                        href={`/products/${p.slug}`}
                        className="block font-semibold text-foreground hover:text-primary"
                      >
                        {p.name}
                      </Link>
                      <span className="font-mono text-xs text-primary">
                        {p.sku}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-xs sm:text-sm">
                <tr>
                  <td className="py-3 pr-4 font-medium text-muted-foreground">
                    Category
                  </td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="px-3 py-3">
                      {p.categoryName}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-muted-foreground">
                    Compliance
                  </td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="px-3 py-3">
                      <Badge variant="secondary">{p.complianceBadge}</Badge>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-muted-foreground">
                    Sterilization
                  </td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="px-3 py-3">
                      {p.sterilizationMethod}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-muted-foreground">
                    MOQ
                  </td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="px-3 py-3 font-medium">
                      {p.moq}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-muted-foreground">
                    Packaging
                  </td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="px-3 py-3 text-muted-foreground">
                      {p.packSize}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
