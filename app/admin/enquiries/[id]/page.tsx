"use client"

import * as React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { ArrowLeft, Boxes, CheckCircle2, Trash2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { AdminShell } from "@/components/admin/admin-shell"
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
import { useAdminStore } from "@/lib/store/admin-store"
import type { EnquiryStatus } from "@/lib/types"

const STATUS_OPTIONS: EnquiryStatus[] = [
  "New",
  "In Review",
  "Quoted",
  "Archived",
]

export default function AdminEnquiryDetailPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const {
    enquiries,
    products,
    updateEnquiryStatus,
    deleteEnquiry,
    adjustStock,
  } = useAdminStore()
  const enquiry = enquiries.find((e) => e.id === params.id)

  const [statusDraft, setStatusDraft] = React.useState<EnquiryStatus | null>(
    null
  )
  const [noteDraft, setNoteDraft] = React.useState<string | null>(null)
  const [saved, setSaved] = React.useState(false)

  const status = statusDraft ?? enquiry?.status ?? "New"
  const internalNote = noteDraft ?? enquiry?.internalNote ?? ""

  if (!enquiry) {
    return (
      <AdminShell title="Enquiry Not Found">
        <div className="space-y-3 rounded-md border border-border bg-card p-8 text-center">
          <p className="text-base font-semibold text-foreground">
            Enquiry not found in current session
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

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!enquiry) return
    updateEnquiryStatus(enquiry.id, status, internalNote)
    setSaved(true)
    toast.success(`${enquiry.referenceCode} updated`, {
      description: `Status set to ${status}.`,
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
    deleteEnquiry(enquiry.id)
    toast.success(`Deleted ${enquiry.referenceCode}`)
    router.push("/admin/enquiries")
  }

  return (
    <AdminShell
      title={`Enquiry ${enquiry.referenceCode}`}
      subtitleBadge={enquiry.status}
    >
      <div className="max-w-4xl space-y-6">
        <Link
          href="/admin/enquiries"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>Back to Enquiries</span>
        </Link>

        <section className="space-y-5 rounded-md border border-border bg-card p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
            <div>
              <span className="font-mono text-xs text-primary">
                {enquiry.referenceCode}
              </span>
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

        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-md border border-border bg-card p-6"
        >
          <h3 className="text-base font-semibold text-foreground">
            Update Quotation Workflow
          </h3>

          {saved && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-lg bg-accent p-3 text-xs text-accent-foreground"
            >
              <CheckCircle2 className="size-4 shrink-0" />
              <span>Changes saved to local session state.</span>
            </div>
          )}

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
              <Label htmlFor="enq-note">Quote Reference / Internal Note</Label>
              <Input
                id="enq-note"
                value={internalNote}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="e.g. QT-2026-4410 dispatched"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button type="submit" className="rounded-md px-6 font-semibold">
              Save Status Update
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
    </AdminShell>
  )
}
