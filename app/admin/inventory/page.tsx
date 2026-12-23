"use client"

import * as React from "react"
import Link from "next/link"
import { useMutation, useQuery } from "convex/react"
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Boxes,
  Download,
  History,
  Layers,
  PackageX,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
} from "lucide-react"
import { toast } from "sonner"
import { AdminShell } from "@/components/admin/admin-shell"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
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
import { api } from "@/convex/_generated/api"
import type { Id } from "@/convex/_generated/dataModel"
import { useAdminStore } from "@/lib/store/admin-store"
import type { BatchStatus, InventoryTxType, Product } from "@/lib/types"
import { cn } from "@/lib/utils"

const SORT_LABELS: Record<
  "default" | "stock-asc" | "expiry-asc" | "value-desc",
  string
> = {
  default: "Sort: Default",
  "stock-asc": "Lowest Stock",
  "expiry-asc": "Soonest Expiry",
  "value-desc": "Highest Value",
}

function getExpiryState(expiryDate?: string): "expired" | "expiring" | "ok" {
  if (!expiryDate) return "ok"
  const parsed = Date.parse(expiryDate)
  if (Number.isNaN(parsed)) return "ok"
  const daysLeft = (parsed - Date.now()) / (1000 * 60 * 60 * 24)
  if (daysLeft < 0) return "expired"
  if (daysLeft <= 120) return "expiring"
  return "ok"
}

function getStockStatus(
  product: Product
): "Expired" | "Out of Stock" | "Low Stock" | "In Stock" {
  if (getExpiryState(product.expiryDate) === "expired") return "Expired"
  const stock = product.stockQuantity ?? 0
  const reorder = product.reorderLevel ?? 100
  if (stock <= 0) return "Out of Stock"
  if (stock <= reorder) return "Low Stock"
  return "In Stock"
}

function stockBadgeVariant(
  status: "Expired" | "Out of Stock" | "Low Stock" | "In Stock"
) {
  switch (status) {
    case "Expired":
    case "Out of Stock":
      return "destructive" as const
    case "Low Stock":
      return "secondary" as const
    default:
      return "outline" as const
  }
}

function defaultReasonForType(type: InventoryTxType): string {
  switch (type) {
    case "IN":
      return "Warehouse restock delivery"
    case "OUT":
      return "Institutional order dispatch"
    case "ADJUSTMENT":
      return "Cycle count reconciliation"
    case "RESERVED":
      return "Reserved for institutional quote"
    case "RELEASED":
      return "Released expired reservation"
    case "QUARANTINE":
      return "Quality hold / recall quarantine"
    case "EXPIRED_WRITEOFF":
      return "Expired lot write-off & disposal"
    default:
      return "Inventory update"
  }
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
    isLoading,
  } = useAdminStore()

  const batches = useQuery(api.inventory.listBatches, {})
  const addBatchMutation = useMutation(api.inventory.addBatch)
  const updateBatchStatusMutation = useMutation(api.inventory.updateBatchStatus)
  const updateMetaMutation = useMutation(api.inventory.updateInventoryMeta)

  const [searchQuery, setSearchQuery] = React.useState("")
  const [categoryFilter, setCategoryFilter] = React.useState("all")
  const [healthFilter, setHealthFilter] = React.useState("all")
  const [sortBy, setSortBy] = React.useState<
    "default" | "stock-asc" | "expiry-asc" | "value-desc"
  >("default")

  // Movement log filters
  const [txSearch, setTxSearch] = React.useState("")
  const [txTypeFilter, setTxTypeFilter] = React.useState("ALL")

  // Adjust modal
  const [adjustTarget, setAdjustTarget] = React.useState<Product | null>(null)
  const [txType, setTxType] = React.useState<InventoryTxType>("IN")
  const [quantity, setQuantity] = React.useState("50")
  const [reason, setReason] = React.useState("")
  const [reference, setReference] = React.useState("")
  const [lotNumber, setLotNumber] = React.useState("")
  const [expiryDate, setExpiryDate] = React.useState("")
  const [warehouseLocation, setWarehouseLocation] = React.useState("")
  const [isSaving, setIsSaving] = React.useState(false)

  // Settings / Meta modal (includes price & directBuyable)
  const [metaTarget, setMetaTarget] = React.useState<Product | null>(null)
  const [metaReorder, setMetaReorder] = React.useState("100")
  const [metaCost, setMetaCost] = React.useState("0")
  const [metaPrice, setMetaPrice] = React.useState("")
  const [metaDirectBuy, setMetaDirectBuy] = React.useState(false)
  const [metaLot, setMetaLot] = React.useState("")
  const [metaExpiry, setMetaExpiry] = React.useState("")
  const [metaLocation, setMetaLocation] = React.useState("")

  // New Batch modal
  const [batchModalOpen, setBatchModalOpen] = React.useState(false)
  const [batchProductId, setBatchProductId] = React.useState("")
  const [batchLot, setBatchLot] = React.useState("")
  const [batchExpiry, setBatchExpiry] = React.useState("")
  const [batchQty, setBatchQty] = React.useState("100")
  const [batchCost, setBatchCost] = React.useState("0")
  const [batchLoc, setBatchLoc] = React.useState("")
  const [batchRef, setBatchRef] = React.useState("")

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
  const expiredCount = products.filter(
    (p) => getExpiryState(p.expiryDate) === "expired"
  ).length
  const expiringCount = products.filter(
    (p) => getExpiryState(p.expiryDate) === "expiring"
  ).length

  const filtered = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const list = products.filter((p) => {
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.lotNumber ?? "").toLowerCase().includes(q) ||
        (p.warehouseLocation ?? "").toLowerCase().includes(q)
      const matchesCat =
        categoryFilter === "all" || p.categorySlug === categoryFilter
      const status = getStockStatus(p)
      const expState = getExpiryState(p.expiryDate)
      const matchesHealth =
        healthFilter === "all" ||
        (healthFilter === "low" && status === "Low Stock") ||
        (healthFilter === "out" && status === "Out of Stock") ||
        (healthFilter === "expired" && expState === "expired") ||
        (healthFilter === "expiring" && expState === "expiring") ||
        (healthFilter === "healthy" && status === "In Stock")
      return matchesSearch && matchesCat && matchesHealth
    })

    if (sortBy === "stock-asc") {
      return [...list].sort(
        (a, b) => (a.stockQuantity ?? 0) - (b.stockQuantity ?? 0)
      )
    }
    if (sortBy === "expiry-asc") {
      return [...list].sort((a, b) =>
        (a.expiryDate ?? "9999-12-31").localeCompare(
          b.expiryDate ?? "9999-12-31"
        )
      )
    }
    if (sortBy === "value-desc") {
      return [...list].sort(
        (a, b) =>
          (b.stockQuantity ?? 0) * (b.unitCost ?? 0) -
          (a.stockQuantity ?? 0) * (a.unitCost ?? 0)
      )
    }
    return list
  }, [products, searchQuery, categoryFilter, healthFilter, sortBy])

  const filteredMovements = React.useMemo(() => {
    const q = txSearch.trim().toLowerCase()
    return inventoryTransactions.filter((tx) => {
      if (txTypeFilter !== "ALL" && tx.type !== txTypeFilter) return false
      if (!q) return true
      return (
        tx.sku.toLowerCase().includes(q) ||
        tx.productName.toLowerCase().includes(q) ||
        tx.reason.toLowerCase().includes(q) ||
        (tx.reference ?? "").toLowerCase().includes(q) ||
        (tx.lotNumber ?? "").toLowerCase().includes(q)
      )
    })
  }, [inventoryTransactions, txSearch, txTypeFilter])

  function openAdjust(product: Product, defaultType: InventoryTxType = "IN") {
    setAdjustTarget(product)
    setTxType(defaultType)
    setQuantity(
      defaultType === "ADJUSTMENT" ? String(product.stockQuantity ?? 0) : "100"
    )
    setReason(defaultReasonForType(defaultType))
    setReference("")
    setLotNumber(product.lotNumber ?? "")
    setExpiryDate(product.expiryDate ?? "")
    setWarehouseLocation(product.warehouseLocation ?? "")
  }

  function handleTxTypeChange(nextType: InventoryTxType) {
    setTxType(nextType)
    setReason(defaultReasonForType(nextType))
    if (nextType === "ADJUSTMENT" && adjustTarget) {
      setQuantity(String(adjustTarget.stockQuantity ?? 0))
    }
  }

  function openMeta(product: Product) {
    setMetaTarget(product)
    setMetaReorder(String(product.reorderLevel ?? 100))
    setMetaCost(String(product.unitCost ?? 0))
    setMetaPrice(product.price !== undefined ? String(product.price) : "")
    setMetaDirectBuy(Boolean(product.isDirectBuyable))
    setMetaLot(product.lotNumber ?? "")
    setMetaExpiry(product.expiryDate ?? "")
    setMetaLocation(product.warehouseLocation ?? "")
  }

  // Preview resulting balance inside Adjust modal
  const currentStock = adjustTarget?.stockQuantity ?? 0
  const qtyNum = Number(quantity) || 0
  const previewNewStock = React.useMemo(() => {
    switch (txType) {
      case "IN":
      case "RELEASED":
        return currentStock + qtyNum
      case "OUT":
      case "RESERVED":
      case "QUARANTINE":
      case "EXPIRED_WRITEOFF":
        return currentStock - qtyNum
      case "ADJUSTMENT":
        return qtyNum
      default:
        return currentStock
    }
  }, [txType, currentStock, qtyNum])

  async function handleAdjustSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!adjustTarget) return
    const qty = Number(quantity)
    const minAllowed = txType === "ADJUSTMENT" ? 0 : 1
    if (Number.isNaN(qty) || qty < minAllowed) {
      toast.error(`Please enter a quantity of at least ${minAllowed}.`)
      return
    }
    const qtyInt = Math.round(qty)
    const availableStock = adjustTarget.stockQuantity ?? 0
    const availableReserved = adjustTarget.reservedQuantity ?? 0
    if (
      (txType === "OUT" ||
        txType === "RESERVED" ||
        txType === "QUARANTINE" ||
        txType === "EXPIRED_WRITEOFF") &&
      qtyInt > availableStock
    ) {
      toast.error(
        `Insufficient stock${txType === "RESERVED" ? " to reserve" : ""}`,
        {
          description: `Requested ${qtyInt}, but only ${availableStock} available for ${adjustTarget.sku}.`,
        }
      )
      return
    }
    if (txType === "RELEASED" && qtyInt > availableReserved) {
      toast.error("Insufficient reserved stock", {
        description: `Cannot release ${qtyInt}: only ${availableReserved} reserved for ${adjustTarget.sku}.`,
      })
      return
    }
    setIsSaving(true)
    try {
      await adjustStock({
        productId: adjustTarget.id,
        type: txType,
        quantity: Math.round(qty),
        reason: reason.trim() || defaultReasonForType(txType),
        reference: reference.trim() || undefined,
        lotNumber: lotNumber.trim() || undefined,
        expiryDate: expiryDate.trim() || undefined,
        warehouseLocation: warehouseLocation.trim() || undefined,
      })
      toast.success(`Stock updated for ${adjustTarget.sku}`, {
        description: `${txType} recorded in the audit log.`,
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
      await updateMetaMutation({
        productId: metaTarget.id as Id<"products">,
        reorderLevel: Math.max(0, Math.round(Number(metaReorder) || 0)),
        unitCost: Math.max(0, Number(metaCost) || 0),
        price: metaPrice.trim()
          ? Math.max(0, Number(metaPrice) || 0)
          : undefined,
        isDirectBuyable: metaDirectBuy,
        lotNumber: metaLot.trim() || undefined,
        expiryDate: metaExpiry.trim() || undefined,
        warehouseLocation: metaLocation.trim() || undefined,
      })
      toast.success(`Updated inventory settings for ${metaTarget.sku}`, {
        description: "Change logged in movement audit trail.",
      })
      setMetaTarget(null)
    } catch (err) {
      toast.error("Failed to update settings", {
        description: err instanceof Error ? err.message : "Please retry.",
      })
    } finally {
      setIsSaving(false)
    }
  }

  async function handleAddBatch(e: React.FormEvent) {
    e.preventDefault()
    if (!batchProductId || !batchLot.trim() || !batchExpiry) {
      toast.error("Select a product, lot number, and expiry date.")
      return
    }
    setIsSaving(true)
    try {
      await addBatchMutation({
        productId: batchProductId as Id<"products">,
        lotNumber: batchLot.trim(),
        expiryDate: batchExpiry,
        quantity: Math.max(1, Math.round(Number(batchQty) || 1)),
        unitCost: Math.max(0, Number(batchCost) || 0),
        warehouseLocation: batchLoc.trim() || "Zone A · Receiving",
        reference: batchRef.trim() || undefined,
      })
      toast.success(`Batch ${batchLot.trim()} received!`)
      setBatchModalOpen(false)
      setBatchLot("")
      setBatchExpiry("")
      setBatchQty("100")
      setBatchRef("")
    } catch (err) {
      toast.error("Failed to add batch", {
        description: err instanceof Error ? err.message : undefined,
      })
    } finally {
      setIsSaving(false)
    }
  }

  async function handleBatchStatus(
    batchId: Id<"inventoryBatches">,
    status: BatchStatus
  ) {
    try {
      await updateBatchStatusMutation({ batchId, status })
      toast.success(`Batch marked as ${status}`)
    } catch (err) {
      toast.error("Failed to update batch", {
        description: err instanceof Error ? err.message : undefined,
      })
    }
  }

  function exportCsv() {
    const header = [
      "SKU",
      "Product Name",
      "Category",
      "Available Stock",
      "Reserved",
      "Reorder Level",
      "Status",
      "Unit Cost",
      "List Price",
      "Direct Buy",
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
        p.price !== undefined ? p.price.toFixed(2) : "",
        p.isDirectBuyable ? "Yes" : "No",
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

  function exportMovementsCsv() {
    const header = [
      "Date",
      "SKU",
      "Product",
      "Type",
      "Change",
      "Previous",
      "New Balance",
      "Lot",
      "Reference",
      "Reason",
      "By",
    ]
    const rows = filteredMovements.map((tx) =>
      [
        tx.createdAt,
        tx.sku,
        `"${tx.productName.replace(/"/g, '""')}"`,
        tx.type,
        tx.quantityChange,
        tx.previousStock,
        tx.newStock,
        tx.lotNumber ?? "",
        tx.reference ?? "",
        `"${tx.reason.replace(/"/g, '""')}"`,
        `"${tx.performedBy.replace(/"/g, '""')}"`,
      ].join(",")
    )
    const csv = [header.join(","), ...rows].join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `inventory-movements-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
    toast.success("Exported movement audit CSV")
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
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setBatchProductId(products[0]?.id ?? "")
              setBatchModalOpen(true)
            }}
            className="rounded-md font-semibold"
          >
            <Layers className="size-4" aria-hidden="true" />
            <span>Receive Batch</span>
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
                Available Units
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
                Low Stock / Expiring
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
                Out / Expired
              </span>
              <PackageX
                className="size-4 text-destructive"
                aria-hidden="true"
              />
            </div>
            <p className="text-2xl font-semibold text-foreground tabular-nums sm:text-3xl">
              {outOfStockCount}{" "}
              <span className="text-base font-normal text-muted-foreground">
                / {expiredCount} exp
              </span>
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Blocked from dispatch/checkout
            </p>
          </div>
        </section>

        <Tabs defaultValue="levels" className="space-y-4">
          <TabsList>
            <TabsTrigger value="levels" className="gap-1.5">
              <Boxes className="size-3.5" aria-hidden="true" />
              <span>Stock Levels</span>
            </TabsTrigger>
            <TabsTrigger value="batches" className="gap-1.5">
              <Layers className="size-3.5" aria-hidden="true" />
              <span>Batches FEFO ({batches?.length ?? 0})</span>
            </TabsTrigger>
            <TabsTrigger value="movements" className="gap-1.5">
              <History className="size-3.5" aria-hidden="true" />
              <span>Movement Log ({inventoryTransactions.length})</span>
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: STOCK LEVELS */}
          <TabsContent value="levels" className="space-y-4">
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
                  <SelectTrigger className="w-40 rounded-md">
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
                  <SelectTrigger className="w-36 rounded-md">
                    <SelectValue placeholder="All Health" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All States</SelectItem>
                    <SelectItem value="healthy">In Stock</SelectItem>
                    <SelectItem value="low">Low Stock</SelectItem>
                    <SelectItem value="out">Out of Stock</SelectItem>
                    <SelectItem value="expiring">Expiring ≤120d</SelectItem>
                    <SelectItem value="expired">Expired</SelectItem>
                  </SelectContent>
                </Select>

                <Select
                  value={sortBy}
                  onValueChange={(v) =>
                    v &&
                    setSortBy(
                      v as "default" | "stock-asc" | "expiry-asc" | "value-desc"
                    )
                  }
                >
                  <SelectTrigger className="w-44 rounded-md">
                    <SelectValue placeholder="Sort by">
                      {SORT_LABELS[sortBy] ?? "Sort by"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default">Sort: Default</SelectItem>
                    <SelectItem value="stock-asc">Lowest Stock</SelectItem>
                    <SelectItem value="expiry-asc">Soonest Expiry</SelectItem>
                    <SelectItem value="value-desc">Highest Value</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <span className="text-xs text-muted-foreground tabular-nums">
                {filtered.length} of {products.length} SKUs
              </span>
            </section>

            <section className="overflow-hidden rounded-md border border-border bg-card">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="px-5">SKU / Product</TableHead>
                      <TableHead>Location &amp; Lot</TableHead>
                      <TableHead className="text-right">
                        Available / Resv
                      </TableHead>
                      <TableHead className="text-right">Cost / Price</TableHead>
                      <TableHead>Expiry</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="px-5 text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? (
                      <TableRow>
                        <TableCell
                          colSpan={7}
                          className="py-10 text-center text-muted-foreground"
                        >
                          Loading inventory data...
                        </TableCell>
                      </TableRow>
                    ) : filtered.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={7}
                          className="py-10 text-center text-muted-foreground"
                        >
                          No inventory records match your filter.
                        </TableCell>
                      </TableRow>
                    ) : (
                      filtered.map((product) => {
                        const status = getStockStatus(product)
                        const stock = product.stockQuantity ?? 0
                        const reserved = product.reservedQuantity ?? 0
                        const reorder = product.reorderLevel ?? 100
                        const expState = getExpiryState(product.expiryDate)
                        const cost = product.unitCost ?? 0
                        const margin =
                          product.price && product.price > 0
                            ? Math.round(
                                ((product.price - cost) / product.price) * 100
                              )
                            : null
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
                                {reserved > 0 && (
                                  <span className="ml-1 text-[11px] font-normal text-muted-foreground">
                                    / {reserved} resv
                                  </span>
                                )}
                              </span>
                              <div className="mt-1 ml-auto h-1.5 w-20 overflow-hidden rounded-md bg-muted">
                                <div
                                  className={cn(
                                    "h-full rounded-md",
                                    status === "Out of Stock" ||
                                      status === "Expired"
                                      ? "bg-destructive"
                                      : status === "Low Stock"
                                        ? "bg-amber-500"
                                        : "bg-primary"
                                  )}
                                  style={{ width: `${barPct}%` }}
                                />
                              </div>
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              <span className="block text-xs text-muted-foreground">
                                Cost ${cost.toFixed(2)}
                              </span>
                              {product.price !== undefined ? (
                                <span className="block text-xs font-semibold text-foreground">
                                  ${product.price.toFixed(2)}{" "}
                                  {margin !== null && (
                                    <span className="text-[10px] font-normal text-emerald-600 dark:text-emerald-400">
                                      ({margin}%)
                                    </span>
                                  )}
                                </span>
                              ) : (
                                <span className="text-[10px] text-muted-foreground">
                                  Quote only
                                </span>
                              )}
                            </TableCell>
                            <TableCell>
                              <span
                                className={cn(
                                  "text-xs tabular-nums",
                                  expState === "expired"
                                    ? "font-semibold text-destructive"
                                    : expState === "expiring"
                                      ? "font-semibold text-amber-600 dark:text-amber-400"
                                      : "text-muted-foreground"
                                )}
                              >
                                {formatDate(product.expiryDate)}
                              </span>
                              {expState === "expired" && (
                                <span className="block text-[10px] font-semibold text-destructive">
                                  Expired — blocked
                                </span>
                              )}
                              {expState === "expiring" && (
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

          {/* TAB 2: MULTI-BATCH FEFO */}
          <TabsContent value="batches" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-card p-4 text-xs text-muted-foreground">
              <span>
                Sorted by <strong>FEFO (First Expired, First Out)</strong> —
                quarantined or expired batches are excluded from available
                stock.
              </span>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setBatchProductId(products[0]?.id ?? "")
                  setBatchModalOpen(true)
                }}
                className="gap-1.5 text-xs"
              >
                <Plus className="size-3.5" aria-hidden="true" />
                <span>Receive New Batch</span>
              </Button>
            </div>
            <section className="overflow-hidden rounded-md border border-border bg-card">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="px-5">SKU</TableHead>
                      <TableHead>Lot Number</TableHead>
                      <TableHead>Expiry (FEFO)</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="px-5 text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(batches ?? []).length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={7}
                          className="py-10 text-center text-muted-foreground"
                        >
                          No batches recorded yet.
                        </TableCell>
                      </TableRow>
                    ) : (
                      (batches ?? []).map((b) => (
                        <TableRow key={b._id}>
                          <TableCell className="px-5 font-mono text-xs text-primary">
                            {b.sku}
                          </TableCell>
                          <TableCell className="font-mono text-xs font-semibold">
                            {b.lotNumber}
                          </TableCell>
                          <TableCell className="text-xs tabular-nums">
                            {formatDate(b.expiryDate)}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs font-semibold tabular-nums">
                            {b.quantity.toLocaleString()}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {b.warehouseLocation}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                b.status === "Active"
                                  ? "secondary"
                                  : b.status === "Quarantined" ||
                                      b.status === "Expired"
                                    ? "destructive"
                                    : "outline"
                              }
                            >
                              {b.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="px-5 text-right">
                            {b.status === "Active" ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  void handleBatchStatus(b._id, "Quarantined")
                                }
                                className="h-7 gap-1 text-[11px] text-destructive hover:bg-destructive/10"
                              >
                                <ShieldAlert
                                  className="size-3"
                                  aria-hidden="true"
                                />
                                <span>Quarantine</span>
                              </Button>
                            ) : b.status === "Quarantined" ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  void handleBatchStatus(b._id, "Active")
                                }
                                className="h-7 text-[11px]"
                              >
                                Release Hold
                              </Button>
                            ) : null}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </section>
          </TabsContent>

          {/* TAB 3: MOVEMENT LOG */}
          <TabsContent value="movements" className="space-y-4">
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-card p-4">
              <div className="flex flex-1 flex-wrap items-center gap-3">
                <div className="relative max-w-sm min-w-[200px] flex-1">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    type="search"
                    value={txSearch}
                    onChange={(e) => setTxSearch(e.target.value)}
                    placeholder="Search SKU, lot, reference, or reason..."
                    className="rounded-md pl-10"
                  />
                </div>
                <Select
                  value={txTypeFilter}
                  onValueChange={(v) => v && setTxTypeFilter(v)}
                >
                  <SelectTrigger className="w-44 rounded-md">
                    <SelectValue placeholder="All Types" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Types</SelectItem>
                    <SelectItem value="IN">IN (Receipt)</SelectItem>
                    <SelectItem value="OUT">OUT (Dispatch)</SelectItem>
                    <SelectItem value="ADJUSTMENT">ADJUSTMENT</SelectItem>
                    <SelectItem value="RESERVED">RESERVED</SelectItem>
                    <SelectItem value="RELEASED">RELEASED</SelectItem>
                    <SelectItem value="QUARANTINE">QUARANTINE</SelectItem>
                    <SelectItem value="EXPIRED_WRITEOFF">
                      EXPIRED_WRITEOFF
                    </SelectItem>
                    <SelectItem value="META_UPDATE">META_UPDATE</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={exportMovementsCsv}
                className="gap-1.5 rounded-md"
              >
                <Download className="size-3.5" aria-hidden="true" />
                <span>Export Log CSV</span>
              </Button>
            </section>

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
                    {filteredMovements.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={7}
                          className="py-10 text-center text-muted-foreground"
                        >
                          No matching movement transactions found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredMovements.map((tx) => {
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
                                    : tx.type === "OUT" ||
                                        tx.type === "QUARANTINE" ||
                                        tx.type === "EXPIRED_WRITEOFF"
                                      ? "destructive"
                                      : "outline"
                                }
                                className="gap-1 text-[10px]"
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
                                tx.quantityChange === 0
                                  ? "text-muted-foreground"
                                  : isPositive
                                    ? "text-emerald-600 dark:text-emerald-400"
                                    : "text-destructive"
                              )}
                            >
                              {tx.quantityChange > 0 ? "+" : ""}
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
              {adjustTarget?.name} — Current:{" "}
              <span className="font-semibold text-foreground">
                {currentStock.toLocaleString()}
              </span>{" "}
              → Projected:{" "}
              <span
                className={cn(
                  "font-semibold",
                  previewNewStock < 0 ? "text-destructive" : "text-primary"
                )}
              >
                {previewNewStock.toLocaleString()}
              </span>
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAdjustSubmit} className="space-y-4 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="tx-type">Movement Type</Label>
                <Select
                  value={txType}
                  onValueChange={(v) =>
                    v && handleTxTypeChange(v as InventoryTxType)
                  }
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
                    <SelectItem value="QUARANTINE">Quarantine Hold</SelectItem>
                    <SelectItem value="EXPIRED_WRITEOFF">
                      Expired Write-off
                    </SelectItem>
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
                  min={txType === "ADJUSTMENT" ? 0 : 1}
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
              <Button type="submit" disabled={isSaving || previewNewStock < 0}>
                {isSaving ? "Saving..." : "Record Adjustment"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Inventory & Pricing Settings Dialog */}
      <Dialog
        open={Boolean(metaTarget)}
        onOpenChange={(open) => !open && setMetaTarget(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Inventory &amp; Pricing · {metaTarget?.sku}
            </DialogTitle>
            <DialogDescription>
              All changes are logged in the movement audit trail.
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
                <Label htmlFor="meta-price">Public List Price ($)</Label>
                <Input
                  id="meta-price"
                  type="number"
                  min={0}
                  step="0.01"
                  value={metaPrice}
                  onChange={(e) => setMetaPrice(e.target.value)}
                  placeholder="Optional"
                  className="tabular-nums"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
                  <Checkbox
                    checked={metaDirectBuy}
                    onCheckedChange={(v) => setMetaDirectBuy(Boolean(v))}
                  />
                  <span>Direct Buy (Cart/Checkout)</span>
                </label>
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
                {isSaving ? "Saving..." : "Save & Audit"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Receive New Batch Dialog */}
      <Dialog open={batchModalOpen} onOpenChange={setBatchModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Receive New Lot / Batch</DialogTitle>
            <DialogDescription>
              Adds a separate FEFO batch record and increments the SKU stock.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddBatch} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label>Product SKU</Label>
              <Select
                value={batchProductId}
                onValueChange={(v) => v && setBatchProductId(v)}
              >
                <SelectTrigger className="w-full overflow-hidden">
                  <SelectValue placeholder="Select product...">
                    {(() => {
                      const selected = products.find(
                        (p) => p.id === batchProductId
                      )
                      return selected
                        ? `${selected.sku} — ${selected.name}`
                        : "Select product..."
                    })()}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {products.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.sku} — {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Lot Number *</Label>
                <Input
                  required
                  value={batchLot}
                  onChange={(e) => setBatchLot(e.target.value)}
                  placeholder="LOT-2027-01A"
                  className="font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Expiry Date *</Label>
                <Input
                  required
                  type="date"
                  value={batchExpiry}
                  onChange={(e) => setBatchExpiry(e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Quantity *</Label>
                <Input
                  required
                  type="number"
                  min={1}
                  value={batchQty}
                  onChange={(e) => setBatchQty(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Unit Cost ($)</Label>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={batchCost}
                  onChange={(e) => setBatchCost(e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Warehouse Zone</Label>
                <Input
                  value={batchLoc}
                  onChange={(e) => setBatchLoc(e.target.value)}
                  placeholder="Zone B · Rack 02"
                />
              </div>
              <div className="space-y-1.5">
                <Label>PO Reference</Label>
                <Input
                  value={batchRef}
                  onChange={(e) => setBatchRef(e.target.value)}
                  placeholder="PO-2027-001"
                  className="font-mono"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setBatchModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? "Receiving..." : "Receive Batch"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AdminShell>
  )
}
