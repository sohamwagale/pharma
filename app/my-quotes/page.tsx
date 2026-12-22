"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMutation, useQuery } from "convex/react"
import {
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  FileDown,
  LogIn,
  Printer,
  RefreshCw,
  ShoppingBag,
  XCircle,
} from "lucide-react"
import { toast } from "sonner"
import { PublicShell } from "@/components/layout/public-shell"
import { EntityCollaboration } from "@/components/shared/entity-collaboration"
import { OrderProgressBar } from "@/components/shared/order-progress-bar"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { api } from "@/convex/_generated/api"
import type { Id } from "@/convex/_generated/dataModel"
import { useSession } from "@/lib/auth-client"
import { useAdminStore } from "@/lib/store/admin-store"
import { formatMoney, useCart } from "@/lib/store/cart-store"
import { useQuoteCart } from "@/lib/store/quote-cart-store"

function statusVariant(status: string) {
  switch (status) {
    case "New":
      return "secondary" as const
    case "Quoted":
    case "Confirmed":
    case "Delivered":
      return "default" as const
    default:
      return "outline" as const
  }
}

export default function MyQuotesPage() {
  const router = useRouter()
  const { data: session, isPending } = useSession()
  const { products } = useAdminStore()
  const { addItem, setIsOpen } = useQuoteCart()
  const { addItem: addCartItem } = useCart()
  const isAuthenticated = session?.user != null

  const quotes = useQuery(api.enquiries.listMine, isAuthenticated ? {} : "skip")
  const orders = useQuery(api.orders.listMine, isAuthenticated ? {} : "skip")
  const respondToQuote = useMutation(api.enquiries.respondToQuote)

  const [acceptingId, setAcceptingId] =
    React.useState<Id<"enquiries"> | null>(null)
  const [poNumber, setPoNumber] = React.useState("")
  const [submittingDecision, setSubmittingDecision] = React.useState(false)
  const [expandedEnquiryId, setExpandedEnquiryId] = React.useState<string | null>(
    null
  )
  const [expandedOrderId, setExpandedOrderId] = React.useState<string | null>(
    null
  )

  function handleReorderQuote(
    referenceCode: string,
    lineItems: Array<{ sku: string; productName: string; quantity: string }>
  ) {
    for (const li of lineItems) {
      const numeric = li.quantity.replace(/[^0-9]/g, "") || "1"
      const unitPart = li.quantity.replace(/[0-9,\s]+/g, "").trim() || "Cases"
      addItem({
        sku: li.sku,
        productName: li.productName,
        quantity: numeric,
        unit: unitPart.charAt(0).toUpperCase() + unitPart.slice(1),
      })
    }
    setIsOpen(true)
    toast.success(`Loaded ${lineItems.length} item(s) from ${referenceCode}`)
  }

  function handleReorderOrder(
    orderNumber: string,
    items: Array<{
      productId: Id<"products">
      sku: string
      name: string
      variantLabel?: string
      quantity: number
      unitPrice: number
    }>
  ) {
    let addedToCart = 0
    for (const item of items) {
      const prod = products.find((p) => p.sku === item.sku)
      if (prod?.isDirectBuyable && typeof prod.price === "number") {
        addCartItem({
          productId: prod.id,
          slug: prod.slug,
          sku: prod.sku,
          name: prod.name,
          image: prod.images[0] || "/images/homepage_desktop/image_4.png",
          variantLabel: item.variantLabel,
          unitPrice: prod.price,
          currency: prod.currency ?? "USD",
          quantity: item.quantity,
          maxStock: prod.stockQuantity,
        })
        addedToCart++
      } else {
        addItem({
          sku: item.sku,
          productName: item.name,
          quantity: String(item.quantity),
          unit: "Units",
        })
      }
    }
    if (addedToCart > 0) {
      toast.success(`Reordered items from ${orderNumber} into your cart`)
      router.push("/checkout")
    } else {
      setIsOpen(true)
      toast.success(`Loaded quote items from ${orderNumber}`)
    }
  }

  async function handleAcceptSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!acceptingId) return
    setSubmittingDecision(true)
    try {
      const res = await respondToQuote({
        id: acceptingId,
        decision: "accept",
        poNumber: poNumber.trim() || undefined,
      })
      setAcceptingId(null)
      setPoNumber("")
      toast.success(`Quote accepted! Order ${res.orderNumber} created.`)
    } catch (err) {
      toast.error("Could not accept quote", {
        description: err instanceof Error ? err.message : undefined,
      })
    } finally {
      setSubmittingDecision(false)
    }
  }

  async function handleRejectQuote(id: Id<"enquiries">) {
    setSubmittingDecision(true)
    try {
      await respondToQuote({ id, decision: "reject" })
      toast.success("Quote declined")
    } catch (err) {
      toast.error("Could not decline quote", {
        description: err instanceof Error ? err.message : undefined,
      })
    } finally {
      setSubmittingDecision(false)
    }
  }

  return (
    <PublicShell>
      <PageBreadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: "My Quotes & Orders" },
        ]}
      />

      <section className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-semibold text-foreground sm:text-3xl">
              My Quotes &amp; Orders
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Review formal quotes, convert them to purchase orders, track live
              shipments, message our team, and download compliance documents.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/track"
              className="inline-flex shrink-0 items-center justify-center rounded-md border border-border px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-muted"
            >
              Track by Order #
            </Link>
            <Link
              href="/request-quote"
              className="inline-flex shrink-0 items-center justify-center rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
            >
              New Quote Request
            </Link>
          </div>
        </div>

        {isPending ? (
          <div className="rounded-md border border-border bg-card p-10 text-center text-sm text-muted-foreground">
            Checking session...
          </div>
        ) : !isAuthenticated ? (
          <div className="space-y-4 rounded-md border border-border bg-card p-10 text-center">
            <LogIn
              className="mx-auto size-8 text-muted-foreground"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-foreground">
                Sign in to view your quotes &amp; orders
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Guest buyers can still track orders anytime using{" "}
                <Link href="/track" className="font-semibold text-primary hover:underline">
                  Order Tracking
                </Link>
                .
              </p>
            </div>
            <Link
              href="/login?redirect=/my-quotes"
              className="inline-flex items-center justify-center rounded-md bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
            >
              Sign In
            </Link>
          </div>
        ) : (
          <Tabs defaultValue="quotes" className="w-full">
            <TabsList className="grid w-full max-w-md grid-cols-2">
              <TabsTrigger value="quotes" className="gap-1.5 text-xs">
                <ClipboardList className="size-3.5" aria-hidden="true" />
                <span>My Quotes ({quotes?.length ?? 0})</span>
              </TabsTrigger>
              <TabsTrigger value="orders" className="gap-1.5 text-xs">
                <ShoppingBag className="size-3.5" aria-hidden="true" />
                <span>My Orders ({orders?.length ?? 0})</span>
              </TabsTrigger>
            </TabsList>

            {/* QUOTES TAB */}
            <TabsContent value="quotes" className="mt-5">
              {!quotes ? (
                <div className="rounded-md border border-border bg-card p-10 text-center text-sm text-muted-foreground">
                  Loading your enquiries...
                </div>
              ) : quotes.length === 0 ? (
                <div className="space-y-3 rounded-md border border-border bg-card p-10 text-center">
                  <ClipboardList
                    className="mx-auto size-8 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <p className="font-semibold text-foreground">
                    No quote enquiries found for {session.user.email}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  {quotes.map((enq) => {
                    const isExpanded = expandedEnquiryId === enq._id
                    return (
                      <article
                        key={enq._id}
                        className="space-y-4 rounded-md border border-border bg-card p-5 sm:p-6"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs text-primary">
                                {enq.referenceCode}
                              </span>
                              {enq.quoteNumber && (
                                <Badge variant="default" className="text-[10px]">
                                  {enq.quoteNumber} · {enq.quoteStatus}
                                </Badge>
                              )}
                              {enq.convertedOrderNumber && (
                                <Badge variant="secondary" className="text-[10px]">
                                  Order: {enq.convertedOrderNumber}
                                </Badge>
                              )}
                            </div>
                            <h2 className="mt-0.5 text-lg font-semibold text-foreground">
                              {enq.institutionName}
                            </h2>
                            <p className="text-xs text-muted-foreground">
                              Submitted {enq.submittedAt} · Target:{" "}
                              {enq.targetDelivery}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant={statusVariant(enq.status)}>
                              {enq.status}
                            </Badge>
                            <Link
                              href={`/catalogues/builder?enquiry=${encodeURIComponent(enq._id)}`}
                              className="inline-flex h-7 items-center gap-1 rounded-md border border-border px-3 text-xs font-semibold text-foreground hover:bg-muted"
                            >
                              <FileDown className="size-3" aria-hidden="true" />
                              <span>Catalogue PDF</span>
                            </Link>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                handleReorderQuote(
                                  enq.referenceCode,
                                  enq.lineItems
                                )
                              }
                              className="h-7 gap-1 rounded-md text-xs"
                            >
                              <RefreshCw className="size-3" aria-hidden="true" />
                              <span>Reorder</span>
                            </Button>
                          </div>
                        </div>

                        {/* Formal Quote Offer Box */}
                        {enq.quoteNumber && enq.quoteTotal !== undefined && (
                          <div className="space-y-3 rounded-md border border-primary/30 bg-primary/5 p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <p className="text-xs font-semibold text-foreground">
                                  Formal Quote {enq.quoteNumber}
                                </p>
                                <p className="text-[11px] text-muted-foreground">
                                  {enq.quoteTerms} · Valid until{" "}
                                  {enq.quoteValidUntil}
                                </p>
                              </div>
                              <span className="font-mono text-lg font-semibold text-foreground tabular-nums">
                                {formatMoney(enq.quoteTotal)}
                              </span>
                            </div>

                            {enq.quoteStatus === "Sent" && (
                              <div className="flex flex-wrap gap-2">
                                <Button
                                  type="button"
                                  size="sm"
                                  disabled={submittingDecision}
                                  onClick={() => setAcceptingId(enq._id)}
                                  className="h-8 gap-1.5 text-xs font-semibold"
                                >
                                  <CheckCircle2
                                    className="size-3.5"
                                    aria-hidden="true"
                                  />
                                  <span>Accept &amp; Place PO Order</span>
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  disabled={submittingDecision}
                                  onClick={() => void handleRejectQuote(enq._id)}
                                  className="h-8 gap-1.5 text-xs text-destructive hover:bg-destructive/10"
                                >
                                  <XCircle
                                    className="size-3.5"
                                    aria-hidden="true"
                                  />
                                  <span>Decline</span>
                                </Button>
                              </div>
                            )}
                          </div>
                        )}

                        <div className="space-y-1.5 text-sm">
                          {enq.lineItems.map((li) => (
                            <div
                              key={`${enq._id}-${li.sku}`}
                              className="flex items-center justify-between gap-2"
                            >
                              <span>
                                <span className="mr-2 font-mono text-xs text-primary">
                                  {li.sku}
                                </span>
                                {li.productName}
                              </span>
                              <span className="text-xs font-semibold tabular-nums">
                                {li.quantity}
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="border-t border-border pt-3">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              setExpandedEnquiryId(isExpanded ? null : enq._id)
                            }
                            className="h-8 text-xs font-semibold text-primary"
                          >
                            {isExpanded
                              ? "Hide Timeline, Messages & Docs"
                              : "View Timeline, Messages & Docs"}
                          </Button>
                          {isExpanded && (
                            <div className="mt-3">
                              <EntityCollaboration
                                entityType="enquiry"
                                entityId={enq._id}
                              />
                            </div>
                          )}
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </TabsContent>

            {/* ORDERS TAB */}
            <TabsContent value="orders" className="mt-5">
              {!orders ? (
                <div className="rounded-md border border-border bg-card p-10 text-center text-sm text-muted-foreground">
                  Loading your orders...
                </div>
              ) : orders.length === 0 ? (
                <div className="space-y-3 rounded-md border border-border bg-card p-10 text-center">
                  <ShoppingBag
                    className="mx-auto size-8 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <p className="font-semibold text-foreground">
                    No orders found yet for {session.user.email}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  {orders.map((order) => {
                    const isExpanded = expandedOrderId === order._id
                    return (
                      <article
                        key={order._id}
                        className="space-y-4 rounded-md border border-border bg-card p-5 sm:p-6"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-semibold text-primary">
                                {order.orderNumber}
                              </span>
                              <Badge variant="outline" className="text-[10px]">
                                {order.orderType}
                              </Badge>
                              <Badge variant="secondary" className="text-[10px]">
                                Payment: {order.paymentStatus}
                              </Badge>
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {new Date(order.createdAt).toLocaleDateString()} ·{" "}
                              {order.paymentMethod}
                              {order.poNumber ? ` · PO: ${order.poNumber}` : ""}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-base font-semibold tabular-nums">
                              {formatMoney(order.totalAmount, order.currency)}
                            </span>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => window.print()}
                              className="h-7 gap-1 text-xs print:hidden"
                            >
                              <Printer className="size-3" aria-hidden="true" />
                              <span>Print</span>
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                handleReorderOrder(
                                  order.orderNumber,
                                  order.items
                                )
                              }
                              className="h-7 gap-1 text-xs print:hidden"
                            >
                              <RefreshCw className="size-3" aria-hidden="true" />
                              <span>Reorder</span>
                            </Button>
                          </div>
                        </div>

                        <OrderProgressBar status={order.status} />

                        {order.trackingNumber && (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-muted/30 px-3 py-2 text-xs">
                            <span>
                              <strong>{order.carrier || "Carrier"}:</strong>{" "}
                              <span className="font-mono">
                                {order.trackingNumber}
                              </span>
                              {order.estimatedDelivery && (
                                <span className="ml-2 text-muted-foreground">
                                  ETA: {order.estimatedDelivery}
                                </span>
                              )}
                            </span>
                            {order.trackingUrl && (
                              <a
                                href={order.trackingUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                              >
                                <span>Track Package</span>
                                <ExternalLink
                                  className="size-3"
                                  aria-hidden="true"
                                />
                              </a>
                            )}
                          </div>
                        )}

                        <div className="border-t border-border pt-3 print:hidden">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              setExpandedOrderId(isExpanded ? null : order._id)
                            }
                            className="h-8 text-xs font-semibold text-primary"
                          >
                            {isExpanded
                              ? "Hide Timeline, Messages & Docs"
                              : "View Timeline, Messages & Docs"}
                          </Button>
                          {isExpanded && (
                            <div className="mt-3">
                              <EntityCollaboration
                                entityType="order"
                                entityId={order._id}
                              />
                            </div>
                          )}
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </TabsContent>
          </Tabs>
        )}
      </section>

      {/* Accept Quote & Enter PO Number Dialog */}
      <Dialog
        open={Boolean(acceptingId)}
        onOpenChange={(open) => {
          if (!open) setAcceptingId(null)
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Accept Quote &amp; Create Order</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAcceptSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="accept-po">
                Purchase Order (PO) Number (optional)
              </Label>
              <Input
                id="accept-po"
                value={poNumber}
                onChange={(e) => setPoNumber(e.target.value)}
                placeholder="e.g. PO-2026-8841"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Confirming converts this formal quote into an active B2B order
              with Net 30 invoice billing and notifies our dispatch team.
            </p>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAcceptingId(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submittingDecision}>
                {submittingDecision ? "Confirming..." : "Confirm & Place Order"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </PublicShell>
  )
}
