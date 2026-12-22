"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Download, Plus, Search, Trash2, X } from "lucide-react"
import { toast } from "sonner"
import { AdminShell } from "@/components/admin/admin-shell"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { exportToCsv } from "@/lib/utils/export-csv"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useAdminStore } from "@/lib/store/admin-store"
import type { Product } from "@/lib/types"

export default function AdminProductsPage() {
  return (
    <React.Suspense
      fallback={
        <AdminShell title="Product Catalogue Management">
          <div className="p-8 text-sm text-muted-foreground">
            Loading products...
          </div>
        </AdminShell>
      }
    >
      <AdminProductsContent />
    </React.Suspense>
  )
}

function AdminProductsContent() {
  const searchParams = useSearchParams()
  const { products, categories, deleteProduct } = useAdminStore()
  const urlQuery = searchParams.get("q") ?? ""
  const [searchDraft, setSearchDraft] = React.useState<string | null>(null)
  const searchQuery = searchDraft ?? urlQuery
  const setSearchQuery = (val: string) => setSearchDraft(val)
  const [categoryFilter, setCategoryFilter] = React.useState("all")
  const [statusFilter, setStatusFilter] = React.useState("all")
  const [deleteTarget, setDeleteTarget] = React.useState<Product | null>(null)
  const [checkedIds, setCheckedIds] = React.useState<string[]>([])

  const filtered = products.filter((p) => {
    const q = searchQuery.trim().toLowerCase()
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.complianceBadge.toLowerCase().includes(q)
    const matchesCat =
      categoryFilter === "all" || p.categorySlug === categoryFilter
    const matchesStatus = statusFilter === "all" || p.status === statusFilter
    return matchesSearch && matchesCat && matchesStatus
  })

  function confirmDelete() {
    if (!deleteTarget) return
    deleteProduct(deleteTarget.id)
    setCheckedIds((prev) => prev.filter((id) => id !== deleteTarget.id))
    toast.success(`Removed ${deleteTarget.sku}`, {
      description: `${deleteTarget.name} deleted from catalogue.`,
    })
    setDeleteTarget(null)
  }

  const allFilteredChecked =
    filtered.length > 0 && filtered.every((p) => checkedIds.includes(p.id))

  function toggleAllFiltered() {
    if (allFilteredChecked) {
      setCheckedIds((prev) =>
        prev.filter((id) => !filtered.some((p) => p.id === id))
      )
    } else {
      const next = new Set([...checkedIds, ...filtered.map((p) => p.id)])
      setCheckedIds(Array.from(next))
    }
  }

  function toggleRowCheck(id: string) {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  function handleExportCsv(onlySelected = false) {
    const source = onlySelected
      ? products.filter((p) => checkedIds.includes(p.id))
      : filtered
    exportToCsv(
      `lumera-products-${new Date().toISOString().slice(0, 10)}.csv`,
      ["SKU", "Name", "Category", "Stock", "MOQ", "Compliance", "Status"],
      source.map((p) => [
        p.sku,
        p.name,
        p.categoryName,
        p.stockQuantity ?? 0,
        p.moq,
        p.complianceBadge,
        p.status,
      ])
    )
    toast.success(`Exported ${source.length} products to CSV`)
  }

  function handleBulkDelete() {
    checkedIds.forEach((id) => deleteProduct(id))
    toast.success(`Deleted ${checkedIds.length} products`)
    setCheckedIds([])
  }

  return (
    <AdminShell
      title="Product Catalogue Management"
      subtitleBadge={`${products.length} SKUs`}
      headerAction={
        <Link
          href="/admin/products/new"
          className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <Plus className="size-4" aria-hidden="true" />
          <span>Add Product SKU</span>
        </Link>
      }
    >
      <div className="space-y-6">
        {/* Mobile Add CTA */}
        <div className="flex items-center justify-between gap-3 lg:hidden">
          <h2 className="text-lg font-semibold text-foreground">
            Products ({filtered.length})
          </h2>
          <Link
            href="/admin/products/new"
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            <span>Add SKU</span>
          </Link>
        </div>

        {/* Filter Toolbar */}
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-card p-4">
          <div className="flex min-w-[260px] flex-1 flex-wrap items-center gap-3">
            <div className="relative max-w-sm min-w-[220px] flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter by SKU or product name..."
                className="rounded-md pl-10"
              />
            </div>

            <Select
              value={categoryFilter}
              onValueChange={(v) => v && setCategoryFilter(v)}
            >
              <SelectTrigger className="w-48 rounded-md">
                <SelectValue>
                  {categoryFilter === "all"
                    ? "All Categories"
                    : (categories.find((c) => c.slug === categoryFilter)
                        ?.name ?? "All Categories")}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.slug}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={statusFilter}
              onValueChange={(v) => v && setStatusFilter(v)}
            >
              <SelectTrigger className="w-36 rounded-md">
                <SelectValue>
                  {statusFilter === "all" ? "All Statuses" : statusFilter}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Draft">Draft</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground tabular-nums">
              Showing {filtered.length} of {products.length} products
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleExportCsv(false)}
              className="gap-1.5 rounded-md"
            >
              <Download className="size-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </Button>
          </div>
        </section>

        {checkedIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-accent/60 px-4 py-2.5">
            <span className="text-xs font-semibold text-foreground">
              {checkedIds.length} product{checkedIds.length === 1 ? "" : "s"}{" "}
              selected
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleExportCsv(true)}
                className="h-7 gap-1 rounded-md px-3 text-xs"
              >
                <Download className="size-3" />
                Export Selected
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={handleBulkDelete}
                className="h-7 gap-1 rounded-md px-3 text-xs"
              >
                <Trash2 className="size-3" />
                Delete Selected
              </Button>
              <button
                type="button"
                aria-label="Clear selection"
                onClick={() => setCheckedIds([])}
                className="cursor-pointer pl-1 text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>
        )}

        {/* Desktop Table */}
        <section className="hidden overflow-hidden rounded-md border border-border bg-card md:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10 pr-1 pl-4">
                  <Checkbox
                    checked={allFilteredChecked}
                    onCheckedChange={toggleAllFiltered}
                    aria-label="Select all visible products"
                  />
                </TableHead>
                <TableHead className="px-4">Product</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead>MOQ</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="px-6 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="py-10 text-center text-muted-foreground"
                  >
                    No products match the current filters.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell className="pr-1 pl-4">
                      <Checkbox
                        checked={checkedIds.includes(product.id)}
                        onCheckedChange={() => toggleRowCheck(product.id)}
                        aria-label={`Select ${product.name}`}
                      />
                    </TableCell>
                    <TableCell className="px-4">
                      <div className="flex items-center gap-3">
                        <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-border">
                          <Image
                            src={
                              product.images[0] ||
                              "/images/admin_products_desktop/image_1.png"
                            }
                            alt={product.name}
                            fill
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <span className="block truncate font-semibold text-foreground">
                            {product.name}
                          </span>
                          <span className="block max-w-xs truncate text-xs text-muted-foreground">
                            {product.shortDescription}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-primary">
                      {product.sku}
                    </TableCell>
                    <TableCell>{product.categoryName}</TableCell>
                    <TableCell>
                      {(() => {
                        const qty = product.stockQuantity ?? 0
                        const reorder = product.reorderLevel ?? 100
                        const variant =
                          qty <= 0
                            ? "destructive"
                            : qty <= reorder
                              ? "secondary"
                              : "outline"
                        return (
                          <Link href="/admin/inventory">
                            <Badge variant={variant} className="tabular-nums">
                              {qty.toLocaleString()} units
                            </Badge>
                          </Link>
                        )
                      })()}
                    </TableCell>
                    <TableCell>{product.moq}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          product.status === "Active" ? "secondary" : "outline"
                        }
                      >
                        {product.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-6 text-right">
                      <div className="inline-flex items-center gap-3">
                        <Link
                          href={`/admin/products/${product.id}/edit`}
                          className="text-xs font-semibold text-primary hover:underline"
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(product)}
                          aria-label={`Delete ${product.name}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-destructive hover:underline"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </section>

        {/* Mobile Cards */}
        <section className="space-y-3 md:hidden">
          {filtered.map((product) => (
            <article
              key={product.id}
              className="space-y-3 rounded-md border border-border bg-card p-4"
            >
              <div className="flex items-start gap-3">
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-border">
                  <Image
                    src={
                      product.images[0] ||
                      "/images/admin_products_desktop/image_1.png"
                    }
                    alt={product.name}
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-primary">
                      {product.sku}
                    </span>
                    <Badge
                      variant={
                        product.status === "Active" ? "secondary" : "outline"
                      }
                    >
                      {product.status}
                    </Badge>
                  </div>
                  <h3 className="mt-0.5 text-sm font-semibold text-foreground">
                    {product.name}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {product.categoryName} · MOQ {product.moq}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-3 border-t border-border pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setDeleteTarget(product)}
                  className="text-destructive"
                >
                  Delete
                </Button>
                <Link
                  href={`/admin/products/${product.id}/edit`}
                  className="rounded-md bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground"
                >
                  Edit SKU
                </Link>
              </div>
            </article>
          ))}
        </section>
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Product SKU?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove{" "}
              <span className="font-semibold text-foreground">
                {deleteTarget?.sku} — {deleteTarget?.name}
              </span>{" "}
              from the product catalogue.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmDelete}>
              Delete Product
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminShell>
  )
}
