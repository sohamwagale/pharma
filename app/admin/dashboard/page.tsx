"use client"

import Link from "next/link"
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  FileText,
  Mail,
  Package,
  Pencil,
  Plus,
  ReceiptText,
  Upload,
} from "lucide-react"
import { AdminShell } from "@/components/admin/admin-shell"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useAdminStore } from "@/lib/store/admin-store"
import { cn } from "@/lib/utils"

function statusBadgeVariant(status: string) {
  switch (status) {
    case "New":
      return "secondary" as const
    case "Quoted":
      return "default" as const
    default:
      return "outline" as const
  }
}

export default function AdminDashboardPage() {
  const {
    products,
    categories,
    catalogues,
    enquiries,
    inventoryTransactions,
    contactMessages,
  } = useAdminStore()

  const newEnquiriesCount = enquiries.filter((e) => e.status === "New").length
  const inReviewCount = enquiries.filter((e) => e.status === "In Review").length
  const quotedCount = enquiries.filter((e) => e.status === "Quoted").length
  const archivedCount = enquiries.filter((e) => e.status === "Archived").length
  const newMessagesCount = contactMessages.filter(
    (m) => m.status === "New"
  ).length

  const totalDownloads = catalogues.reduce((acc, c) => acc + c.downloads, 0)
  const totalStockUnits = products.reduce(
    (acc, p) => acc + (p.stockQuantity ?? 0),
    0
  )
  const totalInventoryValue = products.reduce(
    (acc, p) => acc + (p.stockQuantity ?? 0) * (p.unitCost ?? 0),
    0
  )
  const lowOrOutProducts = products.filter(
    (p) => (p.stockQuantity ?? 0) <= (p.reorderLevel ?? 100)
  )
  const outOfStockCount = products.filter(
    (p) => (p.stockQuantity ?? 0) <= 0
  ).length

  const stockByCategory = categories.map((cat) => {
    const catProducts = products.filter((p) => p.categorySlug === cat.slug)
    const units = catProducts.reduce(
      (sum, p) => sum + (p.stockQuantity ?? 0),
      0
    )
    const value = catProducts.reduce(
      (sum, p) => sum + (p.stockQuantity ?? 0) * (p.unitCost ?? 0),
      0
    )
    return {
      ...cat,
      units,
      value,
      liveSkuCount: catProducts.length,
    }
  })
  const maxUnits = Math.max(...stockByCategory.map((c) => c.units), 1)

  const pipelineItems = [
    { label: "New", count: newEnquiriesCount, color: "bg-primary" },
    { label: "In Review", count: inReviewCount, color: "bg-amber-500" },
    { label: "Quoted", count: quotedCount, color: "bg-emerald-500" },
    { label: "Archived", count: archivedCount, color: "bg-muted-foreground" },
  ]
  const totalPipeline = Math.max(enquiries.length, 1)

  return (
    <AdminShell
      title="Operations & Inventory Overview"
      subtitleBadge={`${products.length} Active SKUs`}
    >
      <div className="space-y-6">
        {/* KPI Row */}
        <section className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
          <Link
            href="/admin/inventory"
            className="rounded-md border border-border bg-card p-4 transition-colors hover:border-primary/40 sm:p-5"
          >
            <div className="mb-2 flex items-center justify-between text-muted-foreground sm:mb-3">
              <span className="text-xs font-semibold tracking-wide uppercase">
                On-Hand Stock
              </span>
              <Boxes className="size-4.5 text-primary" aria-hidden="true" />
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl font-semibold text-foreground tabular-nums sm:text-3xl">
                {totalStockUnits.toLocaleString()}
              </span>
              <span className="hidden text-xs font-semibold text-primary tabular-nums sm:inline">
                $
                {totalInventoryValue.toLocaleString(undefined, {
                  maximumFractionDigits: 0,
                })}
              </span>
            </div>
          </Link>

          <Link
            href="/admin/inventory"
            className="rounded-md border border-border bg-card p-4 transition-colors hover:border-amber-500/50 sm:p-5"
          >
            <div className="mb-2 flex items-center justify-between text-muted-foreground sm:mb-3">
              <span className="text-xs font-semibold tracking-wide uppercase">
                Stock Alerts
              </span>
              <AlertTriangle
                className="size-4.5 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl font-semibold text-foreground tabular-nums sm:text-3xl">
                {lowOrOutProducts.length}
              </span>
              <span className="hidden text-xs font-semibold text-destructive sm:inline">
                {outOfStockCount} out of stock
              </span>
            </div>
          </Link>

          <Link
            href="/admin/enquiries"
            className="rounded-md border border-border bg-card p-4 transition-colors hover:border-primary/40 sm:p-5"
          >
            <div className="mb-2 flex items-center justify-between text-muted-foreground sm:mb-3">
              <span className="text-xs font-semibold tracking-wide uppercase">
                Open Enquiries
              </span>
              <ReceiptText
                className="size-4.5 text-primary"
                aria-hidden="true"
              />
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl font-semibold text-foreground tabular-nums sm:text-3xl">
                {enquiries.length}
              </span>
              <span className="hidden text-xs font-semibold text-primary sm:inline">
                {newEnquiriesCount} new · {newMessagesCount} msg
              </span>
            </div>
          </Link>

          <Link
            href="/admin/catalogues"
            className="rounded-md border border-border bg-card p-4 transition-colors hover:border-primary/40 sm:p-5"
          >
            <div className="mb-2 flex items-center justify-between text-muted-foreground sm:mb-3">
              <span className="text-xs font-semibold tracking-wide uppercase">
                Catalogues
              </span>
              <FileText className="size-4.5 text-primary" aria-hidden="true" />
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl font-semibold text-foreground tabular-nums sm:text-3xl">
                {catalogues.filter((c) => c.status === "Published").length}
              </span>
              <span className="hidden text-xs text-muted-foreground tabular-nums sm:inline">
                {totalDownloads.toLocaleString()} downloads
              </span>
            </div>
          </Link>
        </section>

        {/* Main Grid: Recent Enquiries + Low Stock Alerts & Quick Ops */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            {/* Low Stock Alert Strip */}
            {lowOrOutProducts.length > 0 && (
              <section className="space-y-4 rounded-md border border-border bg-card p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <AlertTriangle
                      className="size-4.5 text-amber-600 dark:text-amber-400"
                      aria-hidden="true"
                    />
                    <h2 className="text-base font-semibold text-foreground">
                      Restock Priority Queue ({lowOrOutProducts.length})
                    </h2>
                  </div>
                  <Link
                    href="/admin/inventory"
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    Manage Inventory →
                  </Link>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {lowOrOutProducts.slice(0, 4).map((p) => {
                    const stock = p.stockQuantity ?? 0
                    const isOut = stock <= 0
                    return (
                      <Link
                        key={p.id}
                        href="/admin/inventory"
                        className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 p-3.5 transition-colors hover:bg-muted/60"
                      >
                        <div className="min-w-0">
                          <span className="block font-mono text-[11px] text-primary">
                            {p.sku}
                          </span>
                          <span className="block truncate text-sm font-semibold text-foreground">
                            {p.name}
                          </span>
                          <span className="text-xs text-muted-foreground tabular-nums">
                            {stock.toLocaleString()} / reorder at{" "}
                            {(p.reorderLevel ?? 100).toLocaleString()}
                          </span>
                        </div>
                        <Badge
                          variant={isOut ? "destructive" : "secondary"}
                          className="shrink-0"
                        >
                          {isOut ? "Out" : "Low"}
                        </Badge>
                      </Link>
                    )
                  })}
                </div>
              </section>
            )}

            {/* Recent Enquiries */}
            <section className="overflow-hidden rounded-md border border-border bg-card">
              <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-4 sm:px-6 sm:py-5">
                <div>
                  <h2 className="text-base font-semibold text-foreground sm:text-lg">
                    Recent Bulk Quote Enquiries
                  </h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Institutional procurement requests awaiting quotation
                    assignment
                  </p>
                </div>
                <Link
                  href="/admin/enquiries"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border px-4 py-2 text-xs font-semibold text-primary transition-colors hover:bg-muted"
                >
                  <span>View All ({enquiries.length})</span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>

              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="px-6">Enquiry ID</TableHead>
                      <TableHead>Institution</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Est. Volume</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="px-6 text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {enquiries.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={6}
                          className="py-8 text-center text-muted-foreground"
                        >
                          No enquiries yet.
                        </TableCell>
                      </TableRow>
                    ) : (
                      enquiries.slice(0, 5).map((enq) => (
                        <TableRow key={enq.id}>
                          <TableCell className="px-6 font-mono text-xs text-primary">
                            {enq.referenceCode}
                          </TableCell>
                          <TableCell>
                            <span className="block font-semibold text-foreground">
                              {enq.institutionName}
                            </span>
                            <span className="block text-xs text-muted-foreground">
                              {enq.contactPerson} · {enq.relativeTime}
                            </span>
                          </TableCell>
                          <TableCell>{enq.primaryCategory}</TableCell>
                          <TableCell className="tabular-nums">
                            {enq.estimatedVolume}
                          </TableCell>
                          <TableCell>
                            <Badge variant={statusBadgeVariant(enq.status)}>
                              {enq.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="px-6 text-right">
                            <Link
                              href={`/admin/enquiries/${enq.id}`}
                              className="text-xs font-semibold text-primary hover:underline"
                            >
                              {enq.status === "Quoted" ? "View" : "Review"}
                            </Link>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>

              <div className="divide-y divide-border md:hidden">
                {enquiries.slice(0, 4).map((enq) => (
                  <Link
                    key={enq.id}
                    href={`/admin/enquiries/${enq.id}`}
                    className="block space-y-1.5 p-4 hover:bg-muted/40"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs text-primary">
                        {enq.referenceCode}
                      </span>
                      <Badge variant={statusBadgeVariant(enq.status)}>
                        {enq.status}
                      </Badge>
                    </div>
                    <p className="text-sm font-semibold text-foreground">
                      {enq.institutionName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {enq.primaryCategory} · {enq.estimatedVolume}
                    </p>
                  </Link>
                ))}
              </div>
            </section>

            {/* Recent Stock Movements */}
            <section className="space-y-4 rounded-md border border-border bg-card p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-foreground">
                  Recent Stock Movements
                </h2>
                <Link
                  href="/admin/inventory"
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  Full Audit Log →
                </Link>
              </div>
              {inventoryTransactions.length === 0 ? (
                <p className="py-4 text-xs text-muted-foreground">
                  No stock movement records yet. Adjust inventory balances from
                  the Inventory page to start tracking receipts and dispatches.
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {inventoryTransactions.slice(0, 4).map((tx) => {
                    const isPositive = tx.quantityChange >= 0
                    return (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between gap-3 py-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={cn(
                              "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                              isPositive
                                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                : "bg-destructive/10 text-destructive"
                            )}
                          >
                            {isPositive ? (
                              <ArrowDownLeft
                                className="size-4"
                                aria-hidden="true"
                              />
                            ) : (
                              <ArrowUpRight
                                className="size-4"
                                aria-hidden="true"
                              />
                            )}
                          </span>
                          <div className="min-w-0">
                            <span className="block truncate text-sm font-semibold text-foreground">
                              {tx.sku} · {tx.productName}
                            </span>
                            <span className="block truncate text-xs text-muted-foreground">
                              {tx.reason} · {tx.performedBy}
                            </span>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <span
                            className={cn(
                              "block font-mono text-xs font-semibold tabular-nums",
                              isPositive
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-destructive"
                            )}
                          >
                            {isPositive ? "+" : ""}
                            {tx.quantityChange.toLocaleString()}
                          </span>
                          <span className="text-[11px] text-muted-foreground tabular-nums">
                            bal {tx.newStock.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>
          </div>

          {/* Right Column */}
          <div className="space-y-6 lg:col-span-4">
            <section className="rounded-md border border-border bg-card p-5 sm:p-6">
              <h2 className="mb-4 text-base font-semibold text-foreground">
                Quick Operations
              </h2>
              <div className="space-y-2.5">
                <Link
                  href="/admin/inventory"
                  className="flex h-10 w-full items-center justify-between rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  <span>Adjust Inventory Stock</span>
                  <Boxes className="size-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/admin/products/new"
                  className="flex h-10 w-full items-center justify-between rounded-md border border-border bg-muted/40 px-4 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
                >
                  <span>Add New Product SKU</span>
                  <Plus className="size-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/admin/catalogues"
                  className="flex h-10 w-full items-center justify-between rounded-md border border-border bg-muted/40 px-4 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
                >
                  <span>Upload PDF Catalogue</span>
                  <Upload className="size-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/admin/messages"
                  className="flex h-10 w-full items-center justify-between rounded-md border border-border bg-muted/40 px-4 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
                >
                  <span>View Contact Messages ({newMessagesCount})</span>
                  <Mail className="size-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/admin/content"
                  className="flex h-10 w-full items-center justify-between rounded-md border border-border bg-muted/40 px-4 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
                >
                  <span>Update Site Content</span>
                  <Pencil className="size-4" aria-hidden="true" />
                </Link>
              </div>
            </section>

            {/* Enquiry Pipeline */}
            <section className="space-y-4 rounded-md border border-border bg-card p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-foreground">
                  Enquiry Pipeline
                </h2>
                <Package
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
              </div>
              <div className="flex h-2.5 overflow-hidden rounded-md bg-muted">
                {pipelineItems.map((item) => {
                  const width = (item.count / totalPipeline) * 100
                  if (width <= 0) return null
                  return (
                    <div
                      key={item.label}
                      className={cn("h-full", item.color)}
                      style={{ width: `${width}%` }}
                      title={`${item.label}: ${item.count}`}
                    />
                  )
                })}
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                {pipelineItems.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between rounded-lg bg-muted/40 p-2"
                  >
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <span className={cn("h-2 w-2 rounded-md", item.color)} />
                      {item.label}
                    </span>
                    <span className="font-semibold text-foreground tabular-nums">
                      {item.count}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Inventory by Category */}
            <section className="rounded-md border border-border bg-card p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-semibold text-foreground">
                  Stock by Category
                </h2>
                <Link
                  href="/admin/categories"
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  Manage
                </Link>
              </div>
              <div className="space-y-3.5">
                {stockByCategory.map((cat) => {
                  const pct = Math.min(
                    100,
                    Math.round((cat.units / maxUnits) * 100)
                  )
                  return (
                    <div key={cat.id}>
                      <div className="mb-1 flex justify-between text-xs">
                        <span className="font-medium text-foreground">
                          {cat.name}
                        </span>
                        <span className="text-muted-foreground tabular-nums">
                          {cat.units.toLocaleString()} units ({cat.liveSkuCount}{" "}
                          SKUs)
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-md bg-muted">
                        <div
                          className="h-full rounded-md bg-primary"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          </div>
        </div>
      </div>
    </AdminShell>
  )
}
