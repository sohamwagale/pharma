"use client"

import * as React from "react"
import { useMutation, useQuery } from "convex/react"
import { Building2, Truck, User } from "lucide-react"
import { toast } from "sonner"
import { AdminShell } from "@/components/admin/admin-shell"
import { EntityCollaboration } from "@/components/shared/entity-collaboration"
import { OrderProgressBar } from "@/components/shared/order-progress-bar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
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
import { api } from "@/convex/_generated/api"
import type { Id } from "@/convex/_generated/dataModel"
import { formatMoney } from "@/lib/store/cart-store"
import type { OrderStatus, OrderType, PaymentStatus } from "@/lib/types"
import { cn } from "@/lib/utils"

const ORDER_STATUSES: OrderStatus[] = [
  "Pending",
  "Confirmed",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
]

const PAYMENT_STATUSES: PaymentStatus[] = [
  "Pending",
  "Invoice Issued",
  "Paid",
  "Refunded",
]

export default function AdminOrdersPage() {
  const [typeFilter, setTypeFilter] = React.useState<"ALL" | OrderType>("ALL")
  const [search, setSearch] = React.useState("")
  const [selectedOrderId, setSelectedOrderId] =
    React.useState<Id<"orders"> | null>(null)

  const [carrier, setCarrier] = React.useState("")
  const [trackingNumber, setTrackingNumber] = React.useState("")
  const [trackingUrl, setTrackingUrl] = React.useState("")
  const [estimatedDelivery, setEstimatedDelivery] = React.useState("")
  const [savingShipping, setSavingShipping] = React.useState(false)

  const orders = useQuery(api.orders.list, {})
  const updateStatus = useMutation(api.orders.updateStatus)
  const updateShipping = useMutation(api.orders.updateShipping)

  const selectedOrder = React.useMemo(
    () => (orders ?? []).find((o) => o._id === selectedOrderId) ?? null,
    [orders, selectedOrderId]
  )

  function openManage(order: NonNullable<typeof orders>[number]) {
    setSelectedOrderId(order._id)
    setCarrier(order.carrier ?? "")
    setTrackingNumber(order.trackingNumber ?? "")
    setTrackingUrl(order.trackingUrl ?? "")
    setEstimatedDelivery(order.estimatedDelivery ?? "")
  }

  const filtered = React.useMemo(() => {
    const list = orders ?? []
    const q = search.trim().toLowerCase()
    return list.filter((order) => {
      if (typeFilter !== "ALL" && order.orderType !== typeFilter) return false
      if (!q) return true
      return (
        order.orderNumber.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.customerEmail.toLowerCase().includes(q) ||
        (order.organization ?? "").toLowerCase().includes(q) ||
        (order.poNumber ?? "").toLowerCase().includes(q)
      )
    })
  }, [orders, typeFilter, search])

  async function handleOrderStatus(id: Id<"orders">, status: OrderStatus) {
    try {
      await updateStatus({ id, status })
      toast.success(`Order updated to ${status} (buyer notified)`)
    } catch (err) {
      toast.error("Failed to update order", {
        description: err instanceof Error ? err.message : undefined,
      })
    }
  }

  async function handlePaymentStatus(
    id: Id<"orders">,
    paymentStatus: PaymentStatus
  ) {
    try {
      await updateStatus({ id, paymentStatus })
      toast.success(`Payment status set to ${paymentStatus}`)
    } catch (err) {
      toast.error("Failed to update payment status", {
        description: err instanceof Error ? err.message : undefined,
      })
    }
  }

  async function handleSaveShipping(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedOrder) return
    setSavingShipping(true)
    try {
      await updateShipping({
        id: selectedOrder._id,
        carrier,
        trackingNumber,
        trackingUrl,
        estimatedDelivery,
      })
      toast.success("Tracking details saved & buyer notified")
    } catch (err) {
      toast.error("Failed to save shipping details", {
        description: err instanceof Error ? err.message : undefined,
      })
    } finally {
      setSavingShipping(false)
    }
  }

  const totalRevenue = React.useMemo(
    () =>
      (orders ?? [])
        .filter((o) => o.status !== "Cancelled")
        .reduce((sum, o) => sum + o.totalAmount, 0),
    [orders]
  )

  return (
    <AdminShell
      title="Orders & Billing"
      subtitleBadge={`${(orders ?? []).length} total`}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search ORD number, customer, PO..."
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-border bg-card p-5">
            <span className="text-xs font-medium text-muted-foreground">
              Total Orders
            </span>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">
              {(orders ?? []).length}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-card p-5">
            <span className="text-xs font-medium text-muted-foreground">
              B2B / B2C Split
            </span>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">
              {(orders ?? []).filter((o) => o.orderType === "B2B").length} B2B ·{" "}
              {(orders ?? []).filter((o) => o.orderType === "B2C").length} B2C
            </p>
          </div>
          <div className="rounded-lg border border-border bg-card p-5">
            <span className="text-xs font-medium text-muted-foreground">
              Gross Order Value
            </span>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">
              {formatMoney(totalRevenue)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["ALL", "B2C", "B2B"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={cn(
                "cursor-pointer rounded-md border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                typeFilter === t
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              )}
            >
              {t === "ALL" ? "All Orders" : `${t} Orders`}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order #</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Customer / Organization</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Fulfillment</TableHead>
                <TableHead className="text-right">Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders === undefined ? (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="py-10 text-center text-sm text-muted-foreground"
                  >
                    Loading orders...
                  </TableCell>
                </TableRow>
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="py-10 text-center text-sm text-muted-foreground"
                  >
                    No orders found yet.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((order) => (
                  <TableRow key={order._id}>
                    <TableCell>
                      <span className="font-mono text-xs font-semibold text-foreground">
                        {order.orderNumber}
                      </span>
                      {order.poNumber && (
                        <span className="block font-mono text-[11px] text-muted-foreground">
                          PO: {order.poNumber}
                        </span>
                      )}
                      {order.trackingNumber && (
                        <span className="block font-mono text-[10px] text-primary">
                          Track: {order.trackingNumber}
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          order.orderType === "B2B" ? "default" : "secondary"
                        }
                        className="gap-1 text-[10px]"
                      >
                        {order.orderType === "B2B" ? (
                          <Building2 className="size-3" aria-hidden="true" />
                        ) : (
                          <User className="size-3" aria-hidden="true" />
                        )}
                        {order.orderType}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className="block text-sm font-medium text-foreground">
                        {order.organization || order.customerName}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {order.customerEmail}
                      </span>
                    </TableCell>
                    <TableCell className="font-mono text-xs tabular-nums">
                      {order.items.reduce((s, i) => s + i.quantity, 0)} units (
                      {order.items.length} SKU
                      {order.items.length === 1 ? "" : "s"})
                    </TableCell>
                    <TableCell className="font-mono text-xs font-semibold tabular-nums">
                      {formatMoney(order.totalAmount, order.currency)}
                    </TableCell>
                    <TableCell>
                      <Select
                        value={order.paymentStatus}
                        onValueChange={(val) =>
                          handlePaymentStatus(order._id, val as PaymentStatus)
                        }
                      >
                        <SelectTrigger className="h-8 w-36 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {PAYMENT_STATUSES.map((ps) => (
                            <SelectItem key={ps} value={ps} className="text-xs">
                              {ps}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Select
                        value={order.status}
                        onValueChange={(val) =>
                          handleOrderStatus(order._id, val as OrderStatus)
                        }
                      >
                        <SelectTrigger className="h-8 w-32 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ORDER_STATUSES.map((st) => (
                            <SelectItem key={st} value={st} className="text-xs">
                              {st}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => openManage(order)}
                        className="h-8 gap-1.5 text-xs"
                      >
                        <Truck className="size-3.5" aria-hidden="true" />
                        <span>Manage</span>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Manage Order Dialog (Shipping, Timeline, Messages, Docs) */}
      <Dialog
        open={Boolean(selectedOrder)}
        onOpenChange={(open) => {
          if (!open) setSelectedOrderId(null)
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          {selectedOrder && (
            <>
              <DialogHeader>
                <DialogTitle className="flex flex-wrap items-center gap-2">
                  <span className="font-mono">{selectedOrder.orderNumber}</span>
                  <Badge variant="secondary">{selectedOrder.orderType}</Badge>
                  <Badge variant="outline">{selectedOrder.status}</Badge>
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-6">
                <OrderProgressBar status={selectedOrder.status} />

                <form
                  onSubmit={handleSaveShipping}
                  className="space-y-3 rounded-md border border-border bg-muted/20 p-4"
                >
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                    <Truck className="size-4 text-primary" aria-hidden="true" />
                    Shipment &amp; Tracking
                  </h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label className="text-xs">Carrier</Label>
                      <Input
                        value={carrier}
                        onChange={(e) => setCarrier(e.target.value)}
                        placeholder="FedEx / DHL / BlueDart"
                        className="h-9 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Tracking Number</Label>
                      <Input
                        value={trackingNumber}
                        onChange={(e) => setTrackingNumber(e.target.value)}
                        placeholder="1Z999AA10123456784"
                        className="h-9 font-mono text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Tracking URL (optional)</Label>
                      <Input
                        value={trackingUrl}
                        onChange={(e) => setTrackingUrl(e.target.value)}
                        placeholder="https://..."
                        className="h-9 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Estimated Delivery</Label>
                      <Input
                        type="date"
                        value={estimatedDelivery}
                        onChange={(e) => setEstimatedDelivery(e.target.value)}
                        className="h-9 text-xs"
                      />
                    </div>
                  </div>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={savingShipping}
                    className="rounded-md text-xs font-semibold"
                  >
                    {savingShipping ? "Saving..." : "Save & Notify Buyer"}
                  </Button>
                </form>

                <EntityCollaboration
                  entityType="order"
                  entityId={selectedOrder._id}
                  isAdmin
                />
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </AdminShell>
  )
}
