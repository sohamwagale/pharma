"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import Image from "next/image"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { ArrowLeftRight, ClipboardPlus, Filter, Search, X } from "lucide-react"
import { toast } from "sonner"
import { useQuoteCart } from "@/lib/store/quote-cart-store"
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

const PAGE_SIZE = 12
const COMPARE_STORAGE_KEY = "lumera_compare_ids_v1"
const compareStorageListeners = new Set<() => void>()

function subscribeCompareIds(listener: () => void) {
  compareStorageListeners.add(listener)
  return () => {
    compareStorageListeners.delete(listener)
  }
}

function getCompareIdsSnapshot(): string {
  try {
    return window.sessionStorage.getItem(COMPARE_STORAGE_KEY) ?? "[]"
  } catch {
    return "[]"
  }
}

function writeCompareIds(next: string[]) {
  try {
    window.sessionStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Ignore quota errors
  }
  compareStorageListeners.forEach((listener) => listener())
}

function parseCompareIds(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) {
      return parsed
        .filter((id): id is string => typeof id === "string")
        .slice(0, 3)
    }
  } catch {
    // Ignore malformed session storage
  }
  return []
}

type SortOption = "featured" | "name-asc" | "sku-asc"

export function ProductsListingView() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { products, categories } = useAdminStore()
  const { addItem: addToQuoteCart } = useQuoteCart()
  const initialQuery = searchParams.get("q") || ""
  const initialCat = searchParams.get("category") || "all"

  const [searchQuery, setSearchQuery] = React.useState(initialQuery)
  const [selectedCategory, setSelectedCategory] = React.useState(initialCat)
  const [selectedSterilization, setSelectedSterilization] = React.useState<
    string[]
  >([])
  const [sortBy, setSortBy] = React.useState<SortOption>("featured")
  const [visibleCount, setVisibleCount] = React.useState(PAGE_SIZE)
  const compareIdsRaw = React.useSyncExternalStore(
    subscribeCompareIds,
    getCompareIdsSnapshot,
    () => "[]"
  )
  const compareIds = React.useMemo(
    () => parseCompareIds(compareIdsRaw),
    [compareIdsRaw]
  )
  const setCompareIds = React.useCallback(
    (updater: string[] | ((prev: string[]) => string[])) => {
      const current = parseCompareIds(getCompareIdsSnapshot())
      const next = typeof updater === "function" ? updater(current) : updater
      writeCompareIds(next)
    },
    []
  )
  const [compareOpen, setCompareOpen] = React.useState(false)
  const [differencesOnly, setDifferencesOnly] = React.useState(false)
  const [isToolbarStuck, setIsToolbarStuck] = React.useState(false)
  const toolbarSentinelRef = React.useRef<HTMLDivElement | null>(null)
  const deferredSearchQuery = React.useDeferredValue(searchQuery)

  React.useEffect(() => {
    const sentinel = toolbarSentinelRef.current
    if (!sentinel) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsToolbarStuck(!entry.isIntersecting)
      },
      { rootMargin: "-76px 0px 0px 0px", threshold: 0 }
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [])

  // Keep local filters in sync when the URL changes (back/forward, deep links)
  const urlQuery = searchParams.get("q") || ""
  const urlCategory = searchParams.get("category") || "all"
  const urlFilterKey = `${urlQuery}\0${urlCategory}`
  const [prevUrlFilterKey, setPrevUrlFilterKey] = React.useState(urlFilterKey)
  if (urlFilterKey !== prevUrlFilterKey) {
    setPrevUrlFilterKey(urlFilterKey)
    setSearchQuery(urlQuery)
    setSelectedCategory(urlCategory)
  }

  // Reflect filters in the URL so share/back/forward stay useful
  React.useEffect(() => {
    if (deferredSearchQuery !== searchQuery) return
    const params = new URLSearchParams()
    const trimmed = deferredSearchQuery.trim()
    if (trimmed) params.set("q", trimmed)
    if (selectedCategory !== "all") params.set("category", selectedCategory)
    const next = params.toString()
    const current = searchParams.toString()
    if (next === current) return
    router.replace(next ? `${pathname}?${next}` : pathname, { scroll: false })
  }, [
    deferredSearchQuery,
    searchQuery,
    selectedCategory,
    pathname,
    router,
    searchParams,
  ])

  const filterKey = `${searchQuery}\0${selectedCategory}\0${selectedSterilization.join(",")}\0${sortBy}`
  const [prevFilterKey, setPrevFilterKey] = React.useState(filterKey)
  if (filterKey !== prevFilterKey) {
    setPrevFilterKey(filterKey)
    setVisibleCount(PAGE_SIZE)
  }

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

  const paginatedProducts = React.useMemo(
    () => filteredProducts.slice(0, visibleCount),
    [filteredProducts, visibleCount]
  )
  const hasMore = visibleCount < filteredProducts.length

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
    setVisibleCount(PAGE_SIZE)
    setSelectedSterilization((prev) =>
      prev.includes(method)
        ? prev.filter((m) => m !== method)
        : [...prev, method]
    )
  }

  const handleToggleCompare = React.useCallback(
    (product: Product) => {
      setCompareIds((prev) => {
        if (prev.includes(product.id)) {
          return prev.filter((id) => id !== product.id)
        }
        if (prev.length >= 3) {
          toast.info("Compare up to 3 products at a time", {
            description: "Remove one item from the compare bar to add another.",
          })
          return prev
        }
        if (prev.length === 0) {
          toast.info(`Added ${product.sku} to compare`, {
            description: "Select 1 or 2 more products to compare side-by-side.",
          })
        }
        return [...prev, product.id]
      })
    },
    [setCompareIds]
  )

  const BASE_ROW_LABELS = React.useMemo(
    () =>
      new Set([
        "category",
        "compliance",
        "sterilization",
        "availability",
        "moq",
        "packaging",
      ]),
    []
  )

  const comparisonSpecLabels = React.useMemo(() => {
    const labels = new Set<string>()
    for (const p of comparedProducts) {
      for (const spec of p.specifications) {
        if (!BASE_ROW_LABELS.has(spec.label.trim().toLowerCase())) {
          labels.add(spec.label)
        }
      }
    }
    return Array.from(labels)
  }, [comparedProducts, BASE_ROW_LABELS])

  const comparisonRows = React.useMemo(() => {
    const base = [
      {
        label: "Category",
        values: comparedProducts.map((p) => p.categoryName),
        kind: "text" as const,
      },
      {
        label: "Compliance",
        values: comparedProducts.map((p) => p.complianceBadge),
        kind: "badge" as const,
      },
      {
        label: "Sterilization",
        values: comparedProducts.map((p) => p.sterilizationMethod),
        kind: "text" as const,
      },
      {
        label: "Availability",
        values: comparedProducts.map((p) =>
          p.stockQuantity === undefined
            ? "Available"
            : p.stockQuantity <= 0
              ? "Made to Order"
              : `${p.stockQuantity.toLocaleString()} in stock`
        ),
        kind: "availability" as const,
      },
      {
        label: "MOQ",
        values: comparedProducts.map((p) => p.moq),
        kind: "text" as const,
      },
      {
        label: "Packaging",
        values: comparedProducts.map((p) => p.packSize),
        kind: "text" as const,
      },
      ...comparisonSpecLabels.map((specLabel) => ({
        label: specLabel,
        values: comparedProducts.map(
          (p) =>
            p.specifications.find((s) => s.label === specLabel)?.value ?? "—"
        ),
        kind: "mono" as const,
      })),
    ]
    if (!differencesOnly || comparedProducts.length < 2) return base
    return base.filter((row) => new Set(row.values).size > 1)
  }, [comparedProducts, comparisonSpecLabels, differencesOnly])

  function resetFilters() {
    setVisibleCount(PAGE_SIZE)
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
      <section className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4 sm:gap-5 sm:p-8">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex flex-col gap-2">
            <PageBreadcrumb
              items={[{ label: "Home", href: "/" }, { label: "Equipment" }]}
            />
            <div className="inline-flex items-center gap-2 pt-1 text-[11px] font-semibold tracking-widest text-primary uppercase sm:text-xs">
              <span className="h-2 w-2 rounded-md bg-primary" />
              Institutional Catalogue
            </div>
            <h1 className="text-[1.65rem] leading-tight font-normal tracking-tight text-foreground sm:text-4xl">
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
                placeholder="Search name, SKU, or ISO..."
                aria-label="Search products"
                className="h-11 rounded-md pl-10 text-base sm:h-9 sm:text-sm"
              />
            </div>

            <Sheet>
              <SheetTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="relative shrink-0 rounded-md lg:hidden"
                    aria-label={
                      selectedSterilization.length > 0
                        ? `Open technical filters (${selectedSterilization.length} active)`
                        : "Open technical filters"
                    }
                  />
                }
              >
                <Filter className="size-4" aria-hidden="true" />
                {selectedSterilization.length > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-md bg-primary px-1 text-[10px] font-semibold text-primary-foreground tabular-nums">
                    {selectedSterilization.length}
                  </span>
                )}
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
        <aside className="hidden rounded-md border border-border bg-card p-5 lg:sticky lg:top-[76px] lg:col-span-3 lg:block lg:max-h-[calc(100vh-6rem)] lg:self-start lg:overflow-y-auto">
          {filterSidebarContent}
        </aside>

        <div className="flex flex-col gap-4 lg:col-span-9">
          {/* Sentinel to detect when the sticky toolbar pins to the top */}
          <div
            ref={toolbarSentinelRef}
            aria-hidden="true"
            className="pointer-events-none -mb-4 h-px w-full"
          />

          {/* Sticky Toolbar with Blurred Fade Mask Above */}
          <div className="sticky top-[64px] z-20 sm:top-[76px]">
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -inset-x-1 -top-[84px] bottom-0 bg-gradient-to-b from-background via-background/85 to-background/40 [mask-image:linear-gradient(to_bottom,black_70%,transparent_100%)] backdrop-blur-md transition-opacity duration-200 ${
                isToolbarStuck ? "opacity-100" : "opacity-0"
              }`}
            />
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-card/95 px-4 py-2.5 shadow-sm backdrop-blur-md">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted-foreground tabular-nums">
                  Showing {filteredProducts.length} of {activeProducts.length}{" "}
                  products
                </span>
                {searchQuery.trim() && (
                  <Badge
                    variant="secondary"
                    className="max-w-[200px] gap-1 pr-1.5"
                  >
                    <Search className="size-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      &ldquo;{searchQuery.trim()}&rdquo;
                    </span>
                    <button
                      type="button"
                      aria-label="Clear search"
                      onClick={() => setSearchQuery("")}
                      className="cursor-pointer hover:text-foreground"
                    >
                      <X className="size-3" />
                    </button>
                  </Badge>
                )}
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
                  <Badge
                    key={method}
                    variant="outline"
                    className="gap-1 pr-1.5"
                  >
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
                    <SelectValue>
                      {
                        {
                          featured: "Featured",
                          "name-asc": "Name A–Z",
                          "sku-asc": "SKU Ascending",
                        }[sortBy]
                      }
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent align="end">
                    <SelectItem value="featured">Featured</SelectItem>
                    <SelectItem value="name-asc">Name A–Z</SelectItem>
                    <SelectItem value="sku-asc">SKU Ascending</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border bg-card p-10 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-md bg-muted text-muted-foreground">
                <Search className="size-5" aria-hidden="true" />
              </span>
              <p className="text-base font-semibold text-foreground">
                No matching products found
              </p>
              <p className="max-w-md text-sm text-muted-foreground">
                Try clearing filters or searching by SKU prefix (e.g. MV-CSS,
                MV-SYR). You can also browse all categories from the tabs above.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <Button type="button" variant="outline" onClick={resetFilters}>
                  Reset Filters
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setSelectedCategory("all")
                    setSearchQuery("")
                  }}
                >
                  Show All Products
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {paginatedProducts.map((product, idx) => (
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
              {hasMore && (
                <div className="flex flex-col items-center gap-2 pt-2">
                  <p className="text-xs text-muted-foreground tabular-nums">
                    Showing {paginatedProducts.length} of{" "}
                    {filteredProducts.length} products
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                    className="rounded-md px-6 font-semibold"
                  >
                    Load More Products (
                    {filteredProducts.length - paginatedProducts.length} left)
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Floating Compare Bar (portaled to body so transforms never trap position:fixed) */}
      {comparedProducts.length > 0 &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="safe-pb fixed inset-x-3 bottom-3 z-40 flex max-w-[calc(100vw-1.5rem)] flex-wrap items-center gap-2 rounded-lg border border-border bg-card/95 px-3 py-2.5 shadow-xl backdrop-blur-xl sm:inset-x-auto sm:bottom-6 sm:left-1/2 sm:max-w-[calc(100vw-2rem)] sm:-translate-x-1/2 sm:gap-3 sm:px-4">
            <div className="flex items-center gap-2">
              <ArrowLeftRight
                className="size-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              <span className="text-xs font-semibold whitespace-nowrap text-foreground">
                {comparedProducts.length}/3
              </span>
            </div>

            <div className="hidden items-center gap-1.5 sm:flex">
              {comparedProducts.map((p) => (
                <span
                  key={p.id}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/60 py-1 pr-1.5 pl-1 text-xs"
                >
                  <Image
                    src={p.images[0] || "/images/homepage_desktop/image_4.png"}
                    alt={p.name}
                    width={22}
                    height={22}
                    className="h-5.5 w-5.5 rounded object-cover"
                  />
                  <span className="max-w-[96px] truncate font-medium text-foreground">
                    {p.sku}
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${p.name} from compare`}
                    onClick={() =>
                      setCompareIds((prev) => prev.filter((id) => id !== p.id))
                    }
                    className="cursor-pointer text-muted-foreground hover:text-destructive"
                  >
                    <X className="size-3" aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>

            {comparedProducts.length < 2 ? (
              <span className="text-xs text-muted-foreground">
                Select 1 more to compare
              </span>
            ) : (
              <Button
                type="button"
                size="sm"
                onClick={() => setCompareOpen(true)}
                className="h-7 rounded-md px-3.5 text-xs font-semibold"
              >
                Compare Specs
              </Button>
            )}
            <button
              type="button"
              aria-label="Clear compare list"
              onClick={() => {
                setCompareIds([])
                setCompareOpen(false)
              }}
              className="cursor-pointer text-xs text-muted-foreground hover:text-foreground"
            >
              Clear
            </button>
          </div>,
          document.body
        )}

      {/* Side-by-Side Comparison Dialog */}
      <Dialog open={compareOpen} onOpenChange={setCompareOpen}>
        <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <div className="flex flex-wrap items-start justify-between gap-3 pr-6">
              <div>
                <DialogTitle>Side-by-Side Specification Comparison</DialogTitle>
                <DialogDescription>
                  Compare compliance standards, sterilization, stock
                  availability, MOQ, and full technical specs.
                </DialogDescription>
              </div>
              {comparedProducts.length >= 2 && (
                <Label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border bg-muted/40 px-3 py-1.5 text-xs font-medium text-foreground">
                  <Checkbox
                    checked={differencesOnly}
                    onCheckedChange={(c) => setDifferencesOnly(Boolean(c))}
                  />
                  <span>Differences only</span>
                </Label>
              )}
            </div>
          </DialogHeader>

          <div className="overflow-x-auto pt-2">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border align-top">
                  <th className="w-40 py-3 pr-4 text-xs font-semibold text-muted-foreground">
                    Specification
                  </th>
                  {comparedProducts.map((p) => (
                    <th key={p.id} className="min-w-[185px] px-3 py-3">
                      <div className="relative mb-2 aspect-[4/3] w-full overflow-hidden rounded-md border border-border bg-muted">
                        <Image
                          src={
                            p.images[0] ||
                            "/images/homepage_desktop/image_4.png"
                          }
                          alt={p.name}
                          fill
                          sizes="220px"
                          className="object-cover"
                        />
                        <button
                          type="button"
                          aria-label={`Remove ${p.name}`}
                          onClick={() => {
                            const next = compareIds.filter((id) => id !== p.id)
                            setCompareIds(next)
                            if (next.length < 2) setCompareOpen(false)
                          }}
                          className="absolute top-1.5 right-1.5 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-card/90 text-foreground shadow-sm hover:bg-destructive hover:text-destructive-foreground"
                        >
                          <X className="size-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <Link
                        href={`/products/${p.slug}`}
                        className="block text-sm font-semibold text-foreground hover:text-primary"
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
                {comparisonRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={comparedProducts.length + 1}
                      className="py-6 text-center text-xs text-muted-foreground"
                    >
                      All displayed specifications match across these products.
                    </td>
                  </tr>
                ) : (
                  comparisonRows.map((row) => {
                    const hasDiff = new Set(row.values).size > 1
                    return (
                      <tr
                        key={row.label}
                        className={
                          hasDiff && comparedProducts.length >= 2
                            ? "bg-primary/5"
                            : undefined
                        }
                      >
                        <td className="py-2.5 pr-4 text-xs font-medium text-muted-foreground">
                          {row.label}
                        </td>
                        {row.values.map((val, idx) => (
                          <td
                            key={`${row.label}-${idx}`}
                            className="px-3 py-2.5"
                          >
                            {row.kind === "badge" ? (
                              <Badge variant="secondary">{val}</Badge>
                            ) : row.kind === "availability" ? (
                              <Badge
                                variant={
                                  val === "Made to Order"
                                    ? "destructive"
                                    : "outline"
                                }
                              >
                                {val}
                              </Badge>
                            ) : row.kind === "mono" ? (
                              <span className="font-mono text-xs text-foreground">
                                {val}
                              </span>
                            ) : (
                              <span className="text-xs text-foreground">
                                {val}
                              </span>
                            )}
                          </td>
                        ))}
                      </tr>
                    )
                  })
                )}
              </tbody>
              <tfoot>
                <tr className="border-t border-border">
                  <td className="pt-4 pr-4 text-xs font-medium text-muted-foreground">
                    Actions
                  </td>
                  {comparedProducts.map((p) => (
                    <td key={`act-${p.id}`} className="px-3 pt-4">
                      <div className="flex flex-col gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => {
                            addToQuoteCart({
                              sku: p.sku,
                              productName: p.name,
                              categoryName: p.categoryName,
                              quantity: "1",
                              unit: "Cases",
                            })
                          }}
                          className="h-8 w-full gap-1 rounded-md text-xs font-semibold"
                        >
                          <ClipboardPlus
                            className="size-3.5"
                            aria-hidden="true"
                          />
                          <span>Add to Quote</span>
                        </Button>
                        <Link
                          href={`/products/${p.slug}`}
                          onClick={() => setCompareOpen(false)}
                          className="block rounded-md border border-border py-1.5 text-center text-xs font-semibold text-foreground transition-colors hover:bg-muted"
                        >
                          View Details
                        </Link>
                      </div>
                    </td>
                  ))}
                </tr>
              </tfoot>
            </table>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
