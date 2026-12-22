"use client"

import * as React from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { useMutation, useQuery } from "convex/react"
import {
  ArrowLeft,
  Boxes,
  CheckCircle2,
  FileSpreadsheet,
  Send,
  Trash2,
} from "lucide-react"
import { toast } from "sonner"
import { AdminShell } from "@/components/admin/admin-shell"
import { EntityCollaboration } from "@/components/shared/entity-collaboration"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { api } from "@/convex/_generated/api"
import type { Id } from "@/convex/_generated/dataModel"
import { useAdminStore } from "@/lib/store/admin-store"
import { formatMoney } from "@/lib/store/cart-store"
import type { EnquiryStatus } from "@/lib/types"

const STATUS_OPTIONS: EnquiryStatus[] = [
  "New",
  "In Review",
  "Quoted",
  "Archived",
]

interface QuoteDraftRow {
  sku: string
  productName: string
  quantity: number
  unitPrice: number
}

export default function AdminEnquiryDetailPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const { products, deleteEnquiry, adjustStock } = useAdminStore()

  const enquiryId = params.id as Id<"enquiries">
  const enquiry = useQuery(api.enquiries.getById, { id: enquiryId })
  const updateStatusMutation = useMutation(api.enquiries.updateStatus)
  const sendFormalQuoteMutation = useMutation(api.enquiries.sendFormalQuote)

  const [statusDraft, setStatusDraft] = React.useState<EnquiryStatus | null>(
    null
  )
  const [noteDraft, setNoteDraft] = React.useState<string | null>(null)
  const [customerMessage, setCustomerMessage] = React.useState("")
  const [savingStatus, setSavingStatus] = React.useState(false)

  // Formal Quote Builder state
  const [quoteRowsDraft, setQuoteRowsDraft] = React.useState<
    QuoteDraftRow[] | null
  >(null)
  const [discount, setDiscount] = React.useState("0")
  const [freight, setFreight] = React.useState("0")
  const [validUntil, setValidUntil] = React.useState("2027-01-31")
  const [terms, setTerms] = React.useState("Net 30 · FOB Warehouse")
  const [sendingQuote, setSendingQuote] = React.useState(false)

  const status = statusDraft ?? enquiry?.status ?? "New"
  const internalNote = noteDraft ?? enquiry?.internalNote ?? ""

  const quoteRows = React.useMemo<QuoteDraftRow[]>(() => {
    if (quoteRowsDraft) return quoteRowsDraft
    if (!enquiry) return []
    if (enquiry.quoteLineItems && enquiry.quoteLineItems.length > 0) {
      return enquiry.quoteLineItems.map((li) => ({
        sku: li.sku,
        productName: li.productName,
        quantity: li.quantity,
        unitPrice: li.unitPrice,
      }))
    }
    return enquiry.lineItems.map((li) => {
      const matched = products.find((p) => p.sku === li.sku)
      const parsedQty = Number(li.quantity.replace(/[^0-9]/g, "")) || 1
      return {
        sku: li.sku,
        productName: li.productName,
        quantity: parsedQty,
        unitPrice: matched?.price ?? matched?.unitCost ?? 0,
      }
    })
  }, [quoteRowsDraft, enquiry, products])

  const quoteSubtotal = React.useMemo(
    () =>
      Math.round(
        quoteRows.reduce((s, r) => s + r.quantity * r.unitPrice, 0) * 100
      ) / 100,
    [quoteRows]
  )
  const quoteTotal = Math.max(
    0,
    Math.round(
      (quoteSubtotal - (Number(discount) || 0) + (Number(freight) || 0)) * 100
    ) / 100
  )

  if (enquiry === undefined) {
    return (
      <AdminShell title="Loading Enquiry...">
        <div className="rounded-md border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          Loading enquiry details...
        </div>
      </AdminShell>
    )
  }

  if (enquiry === null) {
    return (
      <AdminShell title="Enquiry Not Found">
        <div className="space-y-3 rounded-md border border-border bg-card p-8 text-center">
          <p className="text-base font-semibold text-foreground">
            Enquiry not found
          </p>
          <Link
            href="/admin/enquiries"
            className="text-sm font-semibold text-primary hover:underline"
          >
            Back to Enquiries
          </Link>
        </div>
      </AdminShell>
    )
  }

  async function handleSaveStatus(e: React.FormEvent) {
    e.preventDefault()
    if (!enquiry) return
    setSavingStatus(true)
    try {
      await updateStatusMutation({
        id: enquiry._id,
        status,
        internalNote,
        customerMessage: customerMessage.trim() || undefined,
      })
      setCustomerMessage("")
      toast.success(`${enquiry.referenceCode} updated to ${status}`, {
        description: "Buyer has been notified in-app and via email (if configured).",
      })
    } catch (err) {
      toast.error("Failed to update status", {
        description: err instanceof Error ? err.message : undefined,
      })
    } finally {
      setSavingStatus(false)
    }
  }

  async function handleSendQuote(e: React.FormEvent) {
    e.preventDefault()
    if (!enquiry) return
    setSendingQuote(true)
    try {
      const res = await sendFormalQuoteMutation({
        id: enquiry._id,
        lineItems: quoteRows.map((r) => ({
          sku: r.sku,
          productName: r.productName,
          quantity: Math.max(1, Math.floor(r.quantity)),
          unitPrice: Math.max(0, r.unitPrice),
        })),
        discount: Math.max(0, Number(discount) || 0),
        freight: Math.max(0, Number(freight) || 0),
        validUntil,
        terms,
      })
      toast.success(`Formal quote ${res.quoteNumber} sent!`, {
        description: `Total ${formatMoney(res.quoteTotal)}. Buyer can now accept & place a PO.`,
      })
    } catch (err) {
      toast.error("Failed to send formal quote", {
        description: err instanceof Error ? err.message : undefined,
      })
    } finally {
      setSendingQuote(false)
    }
  }

  function updateQuoteRow(
    idx: number,
    patch: Partial<QuoteDraftRow>
  ) {
    setQuoteRowsDraft((prev) => {
      const base = prev ? [...prev] : [...quoteRows]
      base[idx] = { ...base[idx], ...patch }
      return base
    })
  }

  async function handleStockAction(
    sku: string,
    quantityLabel: string,
    type: "RESERVED" | "OUT"
  ) {
    if (!enquiry) return
    const prod = products.find(
      (p) => p.sku === sku || p.variants.some((v) => v.sku === sku)
    )
    if (!prod) {
      toast.error(`SKU ${sku} not found in product catalogue`)
      return
    }
    const parsedQty = Number(quantityLabel.replace(/[^0-9]/g, ""))
    if (!parsedQty || parsedQty < 1) {
      toast.error(`Could not parse numeric quantity from "${quantityLabel}"`)
      return
    }
    try {
      await adjustStock({
        productId: prod.id,
        type,
        quantity: parsedQty,
        reference: enquiry.referenceCode,
        reason:
          type === "RESERVED"
            ? `Reserved for ${enquiry.institutionName}`
            : `Dispatched for ${enquiry.institutionName}`,
      })
      toast.success(
        `${type === "RESERVED" ? "Reserved" : "Dispatched"} ${parsedQty} units of ${prod.sku}`
      )
    } catch (err) {
      toast.error("Failed to update stock", {
        description: err instanceof Error ? err.message : "Please retry.",
      })
    }
  }

  function handleDelete() {
    if (!enquiry) return
    deleteEnquiry(enquiry._id)
    toast.success(`Deleted ${enquiry.referenceCode}`)
    router.push("/admin/enquiries")
  }

  return (
    <AdminShell
      title={`Enquiry ${enquiry.referenceCode}`}
      subtitleBadge={enquiry.status}
    >
      <div className="space-y-6">
        <Link
          href="/admin/enquiries"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>Back to Enquiries</span>
        </Link>

        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
          <div className="space-y-6 xl:col-span-7">
            {/* Overview Card */}
        <section className="space-y-5 rounded-md border border-border bg-card p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-primary">
                  {enquiry.referenceCode}
                </span>
                {enquiry.quoteNumber && (
                  <Badge variant="default" className="text-[10px]">
                    {enquiry.quoteNumber} · {enquiry.quoteStatus}
                  </Badge>
                )}
                {enquiry.convertedOrderNumber && (
                  <Link href="/admin/orders">
                    <Badge variant="secondary" className="text-[10px]">
                      Order: {enquiry.convertedOrderNumber}
                    </Badge>
                  </Link>
                )}
              </div>
              <h2 className="mt-1 text-xl font-semibold text-foreground">
                {enquiry.institutionName}
              </h2>
              <p className="text-sm text-muted-foreground">
                {enquiry.institutionType} · {enquiry.contactPerson} (
                {enquiry.contactRole})
              </p>
            </div>
            <Badge variant="secondary">{enquiry.status}</Badge>
          </div>

          <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div>
              <span className="block text-xs text-muted-foreground">Email</span>
              <span className="font-medium">{enquiry.email}</span>
            </div>
            <div>
              <span className="block text-xs text-muted-foreground">Phone</span>
              <span className="font-medium tabular-nums">{enquiry.phone}</span>
            </div>
            <div>
              <span className="block text-xs text-muted-foreground">
                Delivery Region
              </span>
              <span className="font-medium">{enquiry.deliveryRegion}</span>
            </div>
            <div>
              <span className="block text-xs text-muted-foreground">
                Target Delivery
              </span>
              <span className="font-medium">{enquiry.targetDelivery}</span>
            </div>
          </div>

          <div className="space-y-2 rounded-lg border border-border bg-muted/50 p-4">
            <span className="text-xs font-semibold text-muted-foreground uppercase">
              Requested Line Items
            </span>
            {enquiry.lineItems.map((item) => (
              <div
                key={item.sku}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-border/50 pb-2 text-sm last:border-0 last:pb-0"
              >
                <span>
                  <span className="mr-2 font-mono text-xs text-primary">
                    {item.sku}
                  </span>
                  {item.productName}
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{item.quantity}</span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      void handleStockAction(
                        item.sku,
                        item.quantity,
                        "RESERVED"
                      )
                    }
                    className="h-7 gap-1 rounded-md px-2.5 text-[11px]"
                  >
                    <Boxes className="size-3" aria-hidden="true" />
                    Reserve
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      void handleStockAction(item.sku, item.quantity, "OUT")
                    }
                    className="h-7 rounded-md px-2.5 text-[11px]"
                  >
                    Dispatch
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {enquiry.notes && (
            <div className="text-sm">
              <span className="mb-1 block text-xs font-semibold text-muted-foreground uppercase">
                Buyer Notes
              </span>
              <p className="text-muted-foreground">{enquiry.notes}</p>
            </div>
          )}
        </section>

        {/* Formal Quote Builder (Quote → Order Conversion) */}
        <form
          onSubmit={handleSendQuote}
          className="space-y-4 rounded-md border border-border bg-card p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="size-4 text-primary" aria-hidden="true" />
              <h3 className="text-base font-semibold text-foreground">
                Formal Quote Builder
              </h3>
            </div>
            {enquiry.quoteNumber && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="size-3.5" aria-hidden="true" />
                Sent as {enquiry.quoteNumber} ({enquiry.quoteStatus})
              </span>
            )}
          </div>

          <div className="space-y-2">
            {quoteRows.map((row, idx) => (
              <div
                key={`${row.sku}-${idx}`}
                className="grid grid-cols-1 items-center gap-2 rounded-md border border-border bg-muted/20 p-3 sm:grid-cols-12"
              >
                <div className="sm:col-span-5">
                  <span className="block truncate text-xs font-semibold text-foreground">
                    {row.productName}
                  </span>
                  <span className="font-mono text-[11px] text-primary">
                    {row.sku}
                  </span>
                </div>
                <div className="sm:col-span-2">
                  <Label className="text-[10px] text-muted-foreground">
                    Qty
                  </Label>
                  <Input
                    type="number"
                    min={1}
                    value={row.quantity}
                    onChange={(e) =>
                      updateQuoteRow(idx, {
                        quantity: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    className="h-8 font-mono text-xs"
                  />
                </div>
                <div className="sm:col-span-3">
                  <Label className="text-[10px] text-muted-foreground">
                    Unit Price ($)
                  </Label>
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    value={row.unitPrice}
                    onChange={(e) =>
                      updateQuoteRow(idx, {
                        unitPrice: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="h-8 font-mono text-xs"
                  />
                </div>
                <div className="text-right font-mono text-xs font-semibold tabular-nums sm:col-span-2">
                  {formatMoney(row.quantity * row.unitPrice)}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div className="space-y-1">
              <Label htmlFor="q-discount" className="text-xs">
                Discount ($)
              </Label>
              <Input
                id="q-discount"
                type="number"
                min={0}
                step="0.01"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                className="h-9 font-mono text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="q-freight" className="text-xs">
                Freight ($)
              </Label>
              <Input
                id="q-freight"
                type="number"
                min={0}
                step="0.01"
                value={freight}
                onChange={(e) => setFreight(e.target.value)}
                className="h-9 font-mono text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="q-valid" className="text-xs">
                Valid Until
              </Label>
              <Input
                id="q-valid"
                type="date"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="q-terms" className="text-xs">
                Payment Terms
              </Label>
              <Input
                id="q-terms"
                value={terms}
                onChange={(e) => setTerms(e.target.value)}
                className="h-9 text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
            <div className="text-sm">
              <span className="text-muted-foreground">Quote Total: </span>
              <span className="font-mono text-lg font-semibold tabular-nums">
                {formatMoney(quoteTotal)}
              </span>
            </div>
            <Button
              type="submit"
              disabled={sendingQuote}
              className="gap-1.5 rounded-md font-semibold"
            >
              <Send className="size-4" aria-hidden="true" />
              <span>
                {sendingQuote
                  ? "Sending Quote..."
                  : enquiry.quoteNumber
                    ? "Re-send Updated Quote"
                    : "Send Formal Quote to Buyer"}
              </span>
            </Button>
          </div>
        </form>

        {/* Status Update + Buyer Notification */}
        <form
          onSubmit={handleSaveStatus}
          className="space-y-4 rounded-md border border-border bg-card p-6"
        >
          <h3 className="text-base font-semibold text-foreground">
            Update Status &amp; Notify Buyer
          </h3>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="enq-status">Enquiry Status</Label>
              <Select
                value={status}
                onValueChange={(v) => v && setStatusDraft(v as EnquiryStatus)}
              >
                <SelectTrigger id="enq-status" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((opt) => (
                    <SelectItem key={opt} value={opt}>
                      {opt}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="enq-note">Internal Note (Admin only)</Label>
              <Input
                id="enq-note"
                value={internalNote}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="e.g. Verified warehouse batch allocation"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="enq-cust-msg">
              Customer-Visible Update Message (optional — sent in notification)
            </Label>
            <Textarea
              id="enq-cust-msg"
              rows={2}
              value={customerMessage}
              onChange={(e) => setCustomerMessage(e.target.value)}
              placeholder="e.g. Your quote has been approved and is ready for PO."
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button
              type="submit"
              disabled={savingStatus}
              className="rounded-md px-6 font-semibold"
            >
              {savingStatus ? "Saving..." : "Save & Notify Buyer"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={handleDelete}
              className="gap-1.5 rounded-md text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="size-4" aria-hidden="true" />
              Delete Enquiry
            </Button>
          </div>
        </form>
          </div>

          {/* Top-Right Sticky: Timeline, Two-way Messages, & Compliance Docs */}
          <aside className="rounded-md border border-border bg-card p-6 xl:sticky xl:top-20 xl:col-span-5">
            <h3 className="mb-4 text-base font-semibold text-foreground">
              Activity Timeline, Messages &amp; Compliance Documents
            </h3>
            <EntityCollaboration
              entityType="enquiry"
              entityId={enquiry._id}
              isAdmin
            />
          </aside>
        </div>
      </div>
    </AdminShell>
  )
}
