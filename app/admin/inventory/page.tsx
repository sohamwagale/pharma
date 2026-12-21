"use client"

import * as React from "react"
import Link from "next/link"
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Boxes,
  Download,
  History,
  PackageX,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
} from "lucide-react"
import { toast } from "sonner"
import { AdminShell } from "@/components/admin/admin-shell"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useAdminStore } from "@/lib/store/admin-store"
import type { InventoryTxType, Product } from "@/lib/types"
import { cn } from "@/lib/utils"

function getStockStatus(
  product: Product
): "Out of Stock" | "Low Stock" | "In Stock" {
  const stock = product.stockQuantity ?? 0
  const reorder = product.reorderLevel ?? 100
  if (stock <= 0) return "Out of Stock"
  if (stock <= reorder) return "Low Stock"
  return "In Stock"
}

function stockBadgeVariant(status: "Out of Stock" | "Low Stock" | "In Stock") {
  switch (status) {
    case "Out of Stock":
      return "destructive" as const
    case "Low Stock":
      return "secondary" as const
    default:
      return "outline" as const
  }
}

function isExpiringSoon(expiryDate?: string): boolean {
  if (!expiryDate) return false
  const parsed = Date.parse(expiryDate)
  if (Number.isNaN(parsed)) return false
  const daysLeft = (parsed - Date.now()) / (1000 * 60 * 60 * 24)
  return daysLeft >= 0 && daysLeft <= 120
}

function formatDate(iso?: string): string {
  if (!iso) return "—"
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

export default function AdminInventoryPage() {
  const {
    products,
    categories,
    inventoryTransactions,
    adjustStock,
    updateInventoryMeta,
  } = useAdminStore()

  const [searchQuery, setSearchQuery] = React.useState("")
  const [categoryFilter, setCategoryFilter] = React.useState("all")
  const [healthFilter, setHealthFilter] = React.useState("all")

  const [adjustTarget, setAdjustTarget] = React.useState<Product | null>(null)
  const [txType, setTxType] = React.useState<InventoryTxType>("IN")
  const [quantity, setQuantity] = React.useState("50")
  const [reason, setReason] = React.useState("")
  const [reference, setReference] = React.useState("")
  const [lotNumber, setLotNumber] = React.useState("")
  const [expiryDate, setExpiryDate] = React.useState("")
  const [warehouseLocation, setWarehouseLocation] = React.useState("")
  const [isSaving, setIsSaving] = React.useState(false)

  const [metaTarget, setMetaTarget] = React.useState<Product | null>(null)
  const [metaReorder, setMetaReorder] = React.useState("100")
  const [metaCost, setMetaCost] = React.useState("0")
  const [metaLot, setMetaLot] = React.useState("")
  const [metaExpiry, setMetaExpiry] = React.useState("")
  const [metaLocation, setMetaLocation] = React.useState("")

  const totalUnits = products.reduce(
    (sum, p) => sum + (p.stockQuantity ?? 0),
    0
  )
  const totalReserved = products.reduce(
    (sum, p) => sum + (p.reservedQuantity ?? 0),
    0
  )
  const totalValue = products.reduce(
    (sum, p) => sum + (p.stockQuantity ?? 0) * (p.unitCost ?? 0),
    0
  )
  const lowStockCount = products.filter(
    (p) => getStockStatus(p) === "Low Stock"
  ).length
  const outOfStockCount = products.filter(
    (p) => getStockStatus(p) === "Out of Stock"
  ).length
  const expiringCount = products.filter((p) =>
    isExpiringSoon(p.expiryDate)
  ).length

  const filtered = products.filter((p) => {
    const q = searchQuery.trim().toLowerCase()
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      (p.lotNumber ?? "").toLowerCase().includes(q) ||
      (p.warehouseLocation ?? "").toLowerCase().includes(q)
    const matchesCat =
      categoryFilter === "all" || p.categorySlug === categoryFilter
    const status = getStockStatus(p)
    const matchesHealth =
      healthFilter === "all" ||
      (healthFilter === "low" && status === "Low Stock") ||
      (healthFilter === "out" && status === "Out of Stock") ||
      (healthFilter === "expiring" && isExpiringSoon(p.expiryDate)) ||
      (healthFilter === "healthy" && status === "In Stock")
    return matchesSearch && matchesCat && matchesHealth
  })

  function openAdjust(product: Product, defaultType: InventoryTxType = "IN") {
    setAdjustTarget(product)
    setTxType(defaultType)
    setQuantity(
      defaultType === "ADJUSTMENT" ? String(product.stockQuantity ?? 0) : "100"
    )
    setReason(
      defaultType === "IN"
        ? "Warehouse restock delivery"
        : defaultType === "OUT"
          ? "Institutional order dispatch"
          : "Cycle count reconciliation"
    )
    setReference("")
    setLotNumber(product.lotNumber ?? "")
    setExpiryDate(product.expiryDate ?? "")
    setWarehouseLocation(product.warehouseLocation ?? "")
  }

  function openMeta(product: Product) {
    setMetaTarget(product)
    setMetaReorder(String(product.reorderLevel ?? 100))
    setMetaCost(String(product.unitCost ?? 0))
    setMetaLot(product.lotNumber ?? "")
    setMetaExpiry(product.expiryDate ?? "")
    setMetaLocation(product.warehouseLocation ?? "")
  }

  async function handleAdjustSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!adjustTarget) return
    const qty = Number(quantity)
    if (Number.isNaN(qty) || qty < 0) {
      toast.error("Please enter a valid non-negative quantity.")
      return
    }
    setIsSaving(true)
    try {
      await adjustStock({
        productId: adjustTarget.id,
        type: txType,
        quantity: Math.round(qty),
        reason: reason.trim() || "Manual inventory update",
        reference: reference.trim() || undefined,
        lotNumber: lotNumber.trim() || undefined,
        expiryDate: expiryDate.trim() || undefined,
        warehouseLocation: warehouseLocation.trim() || undefined,
      })
      toast.success(`Stock updated for ${adjustTarget.sku}`, {
        description: `${txType} adjustment recorded in the audit log.`,
      })
      setAdjustTarget(null)
    } catch (err) {
      toast.error("Failed to adjust stock", {
        description: err instanceof Error ? err.message : "Please retry.",
      })
    } finally {
      setIsSaving(false)
    }
  }

  async function handleMetaSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!metaTarget) return
    setIsSaving(true)
    try {
      await updateInventoryMeta(metaTarget.id, {
        reorderLevel: Math.max(0, Math.round(Number(metaReorder) || 0)),
        unitCost: Math.max(0, Number(metaCost) || 0),
        lotNumber: metaLot.trim() || undefined,
        expiryDate: metaExpiry.trim() || undefined,
        warehouseLocation: metaLocation.trim() || undefined,
      })
      toast.success(`Updated inventory settings for ${metaTarget.sku}`)
      setMetaTarget(null)
    } catch (err) {
      toast.error("Failed to update settings", {
        description: err instanceof Error ? err.message : "Please retry.",
      })
    } finally {
      setIsSaving(false)
    }
  }

  function exportCsv() {
    const header = [
      "SKU",
      "Product Name",
      "Category",
      "Stock Qty",
      "Reserved",
      "Reorder Level",
      "Status",
      "Unit Cost",
      "Inventory Value",
      "Lot Number",
      "Expiry Date",
      "Location",
    ]
    const rows = filtered.map((p) => {
      const stock = p.stockQuantity ?? 0
      const cost = p.unitCost ?? 0
      return [
        p.sku,
        `"${p.name.replace(/"/g, '""')}"`,
        `"${p.categoryName}"`,
        stock,
        p.reservedQuantity ?? 0,
        p.reorderLevel ?? 100,
        getStockStatus(p),
        cost.toFixed(2),
        (stock * cost).toFixed(2),
        p.lotNumber ?? "",
        p.expiryDate ?? "",
        `"${(p.warehouseLocation ?? "").replace(/"/g, '""')}"`,
      ].join(",")
    })
    const csv = [header.join(","), ...rows].join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `inventory-snapshot-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
    toast.success("Exported inventory CSV snapshot")
  }

  return (
    <AdminShell
      title="Inventory Control"
      subtitleBadge={`${products.length} Tracked SKUs`}
      headerAction={
        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={exportCsv}
            className="rounded-md font-semibold"
          >
            <Download className="size-4" aria-hidden="true" />
            <span>Export CSV</span>
          </Button>
          <Link
            href="/admin/products/new"
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>New SKU</span>
          </Link>
        </div>
      }
    >
      <div className="space-y-6">
        {/* KPI Row */}
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-md border border-border bg-card p-4 sm:p-5">
            <div className="mb-2 flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-semibold tracking-wide uppercase">
                On-Hand Units
              </span>
              <Boxes className="size-4 text-primary" aria-hidden="true" />
            </div>
            <p className="text-2xl font-semibold text-foreground tabular-nums sm:text-3xl">
              {totalUnits.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
              {totalReserved.toLocaleString()} reserved for orders
            </p>
          </div>

          <div className="rounded-md border border-border bg-card p-4 sm:p-5">
            <div className="mb-2 flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-semibold tracking-wide uppercase">
                Inventory Value
              </span>
              <ArrowUpRight
                className="size-4 text-primary"
                aria-hidden="true"
              />
            </div>
            <p className="text-2xl font-semibold text-foreground tabular-nums sm:text-3xl">
              $
              {totalValue.toLocaleString(undefined, {
                maximumFractionDigits: 0,
              })}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Based on SKU unit cost
            </p>
          </div>

          <div className="rounded-md border border-border bg-card p-4 sm:p-5">
            <div className="mb-2 flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-semibold tracking-wide uppercase">
                Low Stock Alerts
              </span>
              <AlertTriangle
                className="size-4 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
            </div>
            <p className="text-2xl font-semibold text-foreground tabular-nums sm:text-3xl">
              {lowStockCount}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {expiringCount} lot{expiringCount === 1 ? "" : "s"} expiring ≤120d
            </p>
          </div>

          <div className="rounded-md border border-border bg-card p-4 sm:p-5">
            <div className="mb-2 flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-semibold tracking-wide uppercase">
                Out of Stock
              </span>
              <PackageX
                className="size-4 text-destructive"
                aria-hidden="true"
              />
            </div>
            <p className="text-2xl font-semibold text-foreground tabular-nums sm:text-3xl">
              {outOfStockCount}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Requires immediate restock
            </p>
          </div>
        </section>

        <Tabs defaultValue="levels" className="space-y-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <TabsList>
              <TabsTrigger value="levels" className="gap-1.5">
                <Boxes className="size-3.5" aria-hidden="true" />
                <span>Stock Levels</span>
              </TabsTrigger>
              <TabsTrigger value="movements" className="gap-1.5">
                <History className="size-3.5" aria-hidden="true" />
                <span>Movement Log ({inventoryTransactions.length})</span>
              </TabsTrigger>
            </TabsList>

            <div className="flex gap-2 sm:hidden">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={exportCsv}
                className="rounded-md"
              >
                <Download className="size-3.5" aria-hidden="true" />
                <span>CSV</span>
              </Button>
            </div>
          </div>

          <TabsContent value="levels" className="space-y-4">
            {/* Filters */}
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-card p-4">
              <div className="flex min-w-[240px] flex-1 flex-wrap items-center gap-3">
                <div className="relative max-w-sm min-w-[200px] flex-1">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search SKU, name, lot, or zone..."
                    className="rounded-md pl-10"
                  />
                </div>

                <Select
                  value={categoryFilter}
                  onValueChange={(v) => v && setCategoryFilter(v)}
                >
                  <SelectTrigger className="w-44 rounded-md">
                    <SelectValue placeholder="All Categories" />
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
                  value={healthFilter}
                  onValueChange={(v) => v && setHealthFilter(v)}
                >
                  <SelectTrigger className="w-40 rounded-md">
                    <SelectValue placeholder="All Health" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Stock States</SelectItem>
                    <SelectItem value="healthy">In Stock</SelectItem>
                    <SelectItem value="low">Low Stock</SelectItem>
                    <SelectItem value="out">Out of Stock</SelectItem>
                    <SelectItem value="expiring">Expiring Soon</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <span className="text-xs text-muted-foreground tabular-nums">
                {filtered.length} of {products.length} SKUs
              </span>
            </section>

            {/* Stock Table */}
            <section className="overflow-hidden rounded-md border border-border bg-card">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="px-5">SKU / Product</TableHead>
                      <TableHead>Location &amp; Lot</TableHead>
                      <TableHead className="text-right">On Hand</TableHead>
                      <TableHead className="text-right">Reorder At</TableHead>
                      <TableHead className="text-right">Unit Cost</TableHead>
                      <TableHead>Expiry</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="px-5 text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={8}
                          className="py-10 text-center text-muted-foreground"
                        >
                          No inventory records match your filter.
                        </TableCell>
                      </TableRow>
                    ) : (
                      filtered.map((product) => {
                        const status = getStockStatus(product)
                        const stock = product.stockQuantity ?? 0
                        const reorder = product.reorderLevel ?? 100
                        const expiring = isExpiringSoon(product.expiryDate)
                        const barPct = Math.min(
                          100,
                          Math.round((stock / Math.max(reorder * 2, 1)) * 100)
                        )
                        return (
                          <TableRow key={product.id}>
                            <TableCell className="px-5">
                              <span className="block font-mono text-xs text-primary">
                                {product.sku}
                              </span>
                              <span className="text-sm font-semibold text-foreground">
                                {product.name}
                              </span>
                            </TableCell>
                            <TableCell>
                              <span className="block text-xs text-foreground">
                                {product.warehouseLocation || "Unassigned"}
                              </span>
                              <span className="block font-mono text-[11px] text-muted-foreground">
                                {product.lotNumber || "No lot"}
                              </span>
                            </TableCell>
                            <TableCell className="text-right">
                              <span className="block font-semibold tabular-nums">
                                {stock.toLocaleString()}
                              </span>
                              <div className="mt-1 ml-auto h-1.5 w-20 overflow-hidden rounded-md bg-muted">
                                <div
                                  className={cn(
                                    "h-full rounded-md",
                                    status === "Out of Stock"
                                      ? "bg-destructive"
                                      : status === "Low Stock"
                                        ? "bg-amber-500"
                                        : "bg-primary"
                                  )}
                                  style={{ width: `${barPct}%` }}
                                />
                              </div>
                            </TableCell>
                            <TableCell className="text-right text-muted-foreground tabular-nums">
                              {reorder.toLocaleString()}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              ${(product.unitCost ?? 0).toFixed(2)}
                            </TableCell>
                            <TableCell>
                              <span
                                className={cn(
                                  "text-xs tabular-nums",
                                  expiring
                                    ? "font-semibold text-amber-600 dark:text-amber-400"
                                    : "text-muted-foreground"
                                )}
                              >
                                {formatDate(product.expiryDate)}
                              </span>
                              {expiring && (
                                <span className="block text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                                  Expiring soon
                                </span>
                              )}
                            </TableCell>
                            <TableCell>
                              <Badge variant={stockBadgeVariant(status)}>
                                {status}
                              </Badge>
                            </TableCell>
                            <TableCell className="px-5 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="secondary"
                                  onClick={() => openAdjust(product, "IN")}
                                  className="h-8 rounded-md px-3 text-xs font-semibold"
                                >
                                  <RefreshCw
                                    className="size-3"
                                    aria-hidden="true"
                                  />
                                  <span>Adjust</span>
                                </Button>
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="ghost"
                                  aria-label={`Edit inventory settings for ${product.sku}`}
                                  onClick={() => openMeta(product)}
                                  className="h-8 w-8 rounded-md"
                                >
                                  <SlidersHorizontal
                                    className="size-3.5"
                                    aria-hidden="true"
                                  />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        )
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </section>
          </TabsContent>

          <TabsContent value="movements">
            <section className="overflow-hidden rounded-md border border-border bg-card">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="px-5">Date</TableHead>
                      <TableHead>SKU / Product</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead className="text-right">Change</TableHead>
                      <TableHead className="text-right">Balance</TableHead>
                      <TableHead>Reference / Reason</TableHead>
                      <TableHead className="px-5">By</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {inventoryTransactions.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={7}
                          className="py-10 text-center text-muted-foreground"
                        >
                          No stock movement transactions recorded yet. Use
                          Adjust Stock on any SKU to log receipts or dispatches.
                        </TableCell>
                      </TableRow>
                    ) : (
                      inventoryTransactions.map((tx) => {
                        const isPositive = tx.quantityChange >= 0
                        return (
                          <TableRow key={tx.id}>
                            <TableCell className="px-5 text-xs text-muted-foreground tabular-nums">
                              {formatDate(tx.createdAt)}
                            </TableCell>
                            <TableCell>
                              <span className="block font-mono text-xs text-primary">
                                {tx.sku}
                              </span>
                              <span className="text-xs font-medium text-foreground">
                                {tx.productName}
                              </span>
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={
                                  tx.type === "IN" || tx.type === "RELEASED"
                                    ? "secondary"
                                    : tx.type === "OUT"
                                      ? "destructive"
                                      : "outline"
                                }
                                className="gap-1"
                              >
                                {isPositive ? (
                                  <ArrowDownLeft
                                    className="size-3"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <ArrowUpRight
                                    className="size-3"
                                    aria-hidden="true"
                                  />
                                )}
                                {tx.type}
                              </Badge>
                            </TableCell>
                            <TableCell
                              className={cn(
                                "text-right font-mono text-xs font-semibold tabular-nums",
                                isPositive
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-destructive"
                              )}
                            >
                              {isPositive ? "+" : ""}
                              {tx.quantityChange.toLocaleString()}
                            </TableCell>
                            <TableCell className="text-right font-mono text-xs tabular-nums">
                              {tx.previousStock.toLocaleString()} →{" "}
                              <span className="font-semibold text-foreground">
                                {tx.newStock.toLocaleString()}
                              </span>
                            </TableCell>
                            <TableCell>
                              {tx.reference && (
                                <span className="block font-mono text-[11px] text-primary">
                                  {tx.reference}
                                </span>
                              )}
                              <span className="text-xs text-muted-foreground">
                                {tx.reason}
                              </span>
                            </TableCell>
                            <TableCell className="px-5 text-xs text-muted-foreground">
                              {tx.performedBy}
                            </TableCell>
                          </TableRow>
                        )
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </section>
          </TabsContent>
        </Tabs>
      </div>

      {/* Adjust Stock Dialog */}
      <Dialog
        open={Boolean(adjustTarget)}
        onOpenChange={(open) => !open && setAdjustTarget(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Adjust Stock · {adjustTarget?.sku}</DialogTitle>
            <DialogDescription>
              {adjustTarget?.name} — Current on-hand balance:{" "}
              <span className="font-semibold text-foreground">
                {(adjustTarget?.stockQuantity ?? 0).toLocaleString()} units
              </span>
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAdjustSubmit} className="space-y-4 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="tx-type">Movement Type</Label>
                <Select
                  value={txType}
                  onValueChange={(v) => v && setTxType(v as InventoryTxType)}
                >
                  <SelectTrigger id="tx-type" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="IN">Stock In (Receipt)</SelectItem>
                    <SelectItem value="OUT">Stock Out (Dispatch)</SelectItem>
                    <SelectItem value="ADJUSTMENT">Set Exact Count</SelectItem>
                    <SelectItem value="RESERVED">Reserve for Quote</SelectItem>
                    <SelectItem value="RELEASED">Release Reserved</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tx-qty">
                  {txType === "ADJUSTMENT" ? "New Exact Qty" : "Quantity"}
                </Label>
                <Input
                  id="tx-qty"
                  type="number"
                  min={0}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="tabular-nums"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tx-reason">Reason *</Label>
              <Input
                id="tx-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. PO received, order shipped, cycle count"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="tx-ref">PO / Enquiry Ref</Label>
                <Input
                  id="tx-ref"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="PO-2026-1024"
                  className="font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tx-lot">Lot Number</Label>
                <Input
                  id="tx-lot"
                  value={lotNumber}
                  onChange={(e) => setLotNumber(e.target.value)}
                  placeholder="LOT-2026-..."
                  className="font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="tx-expiry">Expiry Date</Label>
                <Input
                  id="tx-expiry"
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tx-loc">Warehouse Zone</Label>
                <Input
                  id="tx-loc"
                  value={warehouseLocation}
                  onChange={(e) => setWarehouseLocation(e.target.value)}
                  placeholder="Zone B · Rack 04"
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAdjustTarget(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? "Saving..." : "Record Adjustment"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Inventory Metadata Dialog */}
      <Dialog
        open={Boolean(metaTarget)}
        onOpenChange={(open) => !open && setMetaTarget(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Inventory Settings · {metaTarget?.sku}</DialogTitle>
            <DialogDescription>
              Configure reorder threshold, unit cost, and warehouse details.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleMetaSubmit} className="space-y-4 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="meta-reorder">Reorder Level</Label>
                <Input
                  id="meta-reorder"
                  type="number"
                  min={0}
                  value={metaReorder}
                  onChange={(e) => setMetaReorder(e.target.value)}
                  className="tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="meta-cost">Unit Cost ($)</Label>
                <Input
                  id="meta-cost"
                  type="number"
                  min={0}
                  step="0.01"
                  value={metaCost}
                  onChange={(e) => setMetaCost(e.target.value)}
                  className="tabular-nums"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="meta-lot">Lot Number</Label>
                <Input
                  id="meta-lot"
                  value={metaLot}
                  onChange={(e) => setMetaLot(e.target.value)}
                  className="font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="meta-expiry">Expiry Date</Label>
                <Input
                  id="meta-expiry"
                  type="date"
                  value={metaExpiry}
                  onChange={(e) => setMetaExpiry(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="meta-loc">Warehouse Location</Label>
              <Input
                id="meta-loc"
                value={metaLocation}
                onChange={(e) => setMetaLocation(e.target.value)}
                placeholder="Zone A · Rack 02 · Bin 1"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setMetaTarget(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? "Saving..." : "Save Settings"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AdminShell>
  )
}
