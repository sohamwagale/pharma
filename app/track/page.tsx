"use client"

import * as React from "react"
import Link from "next/link"
import { useQuery } from "convex/react"
import {
  ArrowRight,
  ExternalLink,
  Package,
  PackageSearch,
  Printer,
} from "lucide-react"
import { PublicShell } from "@/components/layout/public-shell"
import { OrderProgressBar } from "@/components/shared/order-progress-bar"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { api } from "@/convex/_generated/api"
import { useSession } from "@/lib/auth-client"
import { formatMoney } from "@/lib/store/cart-store"

export default function TrackOrderPage() {
  const { data: session } = useSession()
  const isAuthenticated = session?.user != null
  const userEmail = session?.user?.email ?? ""

  const [orderInput, setOrderInput] = React.useState("")
  const [emailDraft, setEmailDraft] = React.useState<string | null>(null)
  const emailInput = emailDraft ?? userEmail
  const [submitted, setSubmitted] = React.useState<{
    orderNumber: string
    email: string
  } | null>(null)

  const myOrders = useQuery(
    api.orders.listMine,
    isAuthenticated ? {} : "skip"
  )

  const result = useQuery(
    api.orders.trackPublic,
    submitted
      ? { orderNumber: submitted.orderNumber, email: submitted.email }
      : "skip"
  )

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!orderInput.trim() || !emailInput.trim()) return
    setSubmitted({
      orderNumber: orderInput.trim().toUpperCase(),
      email: emailInput.trim().toLowerCase(),
    })
  }

  function handleSelectOrder(orderNumber: string, customerEmail: string) {
    setOrderInput(orderNumber)
    setEmailDraft(customerEmail)
    setSubmitted({
      orderNumber: orderNumber.trim().toUpperCase(),
      email: customerEmail.trim().toLowerCase(),
    })
  }

  return (
    <PublicShell>
      <PageBreadcrumb
        items={[{ label: "Home", href: "/" }, { label: "Track Order" }]}
      />

      <section className="mx-auto max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-foreground sm:text-3xl">
            Track Your Order
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isAuthenticated
              ? "Select one of your placed orders below, or look up any order by number and email."
              : "Enter your order number and the email address used at checkout to view live fulfillment and courier tracking."}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-card p-5 sm:grid-cols-12 sm:items-end"
        >
          <div className="space-y-1.5 sm:col-span-5">
            <Label htmlFor="track-order-num">Order Number</Label>
            <Input
              id="track-order-num"
              required
              value={orderInput}
              onChange={(e) => setOrderInput(e.target.value)}
              placeholder="ORD-2026-1001"
              className="font-mono"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-5">
            <Label htmlFor="track-email">Email Address</Label>
            <Input
              id="track-email"
              type="email"
              required
              value={emailInput}
              onChange={(e) => setEmailDraft(e.target.value)}
              placeholder="buyer@hospital.org"
            />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" className="h-9 w-full font-semibold">
              Track
            </Button>
          </div>
        </form>

        {/* Signed-in user's placed orders */}
        {isAuthenticated && (
          <section className="space-y-3 rounded-lg border border-border bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Package className="size-4 text-primary" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-foreground">
                  Your Orders {myOrders ? `(${myOrders.length})` : ""}
                </h2>
              </div>
              <Link
                href="/my-quotes?tab=orders"
                className="text-xs font-semibold text-primary hover:underline"
              >
                View full order history →
              </Link>
            </div>

            {myOrders === undefined ? (
              <p className="py-4 text-center text-xs text-muted-foreground">
                Loading your orders...
              </p>
            ) : myOrders.length === 0 ? (
              <p className="py-4 text-center text-xs text-muted-foreground">
                You haven&apos;t placed any orders under this account yet.
              </p>
            ) : (
              <div className="divide-y divide-border">
                {myOrders.map((order) => {
                  const isSelected =
                    submitted?.orderNumber === order.orderNumber.toUpperCase()
                  return (
                    <div
                      key={order._id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-primary">
                            {order.orderNumber}
                          </span>
                          <Badge variant="secondary" className="text-[10px]">
                            {order.status}
                          </Badge>
                          <Badge variant="outline" className="text-[10px]">
                            {order.paymentStatus}
                          </Badge>
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                          {new Date(order.createdAt).toLocaleDateString()} ·{" "}
                          {order.items.length} item
                          {order.items.length === 1 ? "" : "s"} ·{" "}
                          {formatMoney(order.totalAmount, order.currency)}
                          {order.trackingNumber
                            ? ` · Tracking #${order.trackingNumber}`
                            : ""}
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant={isSelected ? "default" : "outline"}
                        onClick={() =>
                          handleSelectOrder(
                            order.orderNumber,
                            order.customerEmail
                          )
                        }
                        className="h-8 gap-1 rounded-md text-xs"
                      >
                        <span>{isSelected ? "Viewing" : "Track Order"}</span>
                        <ArrowRight className="size-3" aria-hidden="true" />
                      </Button>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        )}

        {submitted && result === undefined && (
          <div className="rounded-lg border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            Looking up {submitted.orderNumber}...
          </div>
        )}

        {submitted && result === null && (
          <div className="space-y-2 rounded-lg border border-border bg-card p-8 text-center">
            <PackageSearch
              className="mx-auto size-8 text-muted-foreground"
              aria-hidden="true"
            />
            <p className="font-semibold text-foreground">
              No matching order found
            </p>
            <p className="text-xs text-muted-foreground">
              Double-check that both the order number ({submitted.orderNumber})
              and email address ({submitted.email}) match your confirmation.
            </p>
          </div>
        )}

        {result && (
          <article className="space-y-5 rounded-lg border border-border bg-card p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-semibold text-primary">
                    {result.orderNumber}
                  </span>
                  <Badge variant="outline">{result.orderType}</Badge>
                  <Badge variant="secondary">
                    Payment: {result.paymentStatus}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Placed {new Date(result.createdAt).toLocaleDateString()} ·{" "}
                  {result.organization || result.customerName}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => window.print()}
                className="gap-1.5 print:hidden"
              >
                <Printer className="size-3.5" aria-hidden="true" />
                <span>Print Receipt</span>
              </Button>
            </div>

            <OrderProgressBar status={result.status} />

            {result.trackingNumber && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-muted/30 px-4 py-3 text-xs">
                <div>
                  <span className="font-semibold text-foreground">
                    {result.carrier || "Carrier"} Tracking:{" "}
                  </span>
                  <span className="font-mono text-primary">
                    {result.trackingNumber}
                  </span>
                  {result.estimatedDelivery && (
                    <span className="ml-2 text-muted-foreground">
                      · ETA: {result.estimatedDelivery}
                    </span>
                  )}
                </div>
                {result.trackingUrl && (
                  <a
                    href={result.trackingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                  >
                    <span>Open Carrier Link</span>
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
            )}

            <div className="space-y-2 border-t border-border pt-4 text-sm">
              {result.items.map((item, idx) => (
                <div
                  key={`${item.sku}-${idx}`}
                  className="flex items-center justify-between gap-2"
                >
                  <span>
                    <span className="mr-2 font-mono text-xs text-primary">
                      {item.sku}
                    </span>
                    {item.name} × {item.quantity}
                  </span>
                  <span className="font-mono text-xs font-semibold tabular-nums">
                    {formatMoney(item.lineTotal, result.currency)}
                  </span>
                </div>
              ))}
              <div className="flex justify-between border-t border-border pt-2 font-semibold">
                <span>Total</span>
                <span className="font-mono tabular-nums">
                  {formatMoney(result.totalAmount, result.currency)}
                </span>
              </div>
            </div>

            {result.events.length > 0 && (
              <div className="space-y-3 border-t border-border pt-4">
                <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  Tracking Updates
                </h2>
                <ol className="space-y-2.5 border-l border-border pl-4 text-xs">
                  {result.events.map((ev) => (
                    <li key={ev._id} className="relative">
                      <span className="absolute top-1.5 -left-[21px] h-2 w-2 rounded-full bg-primary" />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-foreground">
                          {ev.status}
                        </span>
                        <span className="text-[11px] text-muted-foreground tabular-nums">
                          {new Date(ev.createdAt).toLocaleString()}
                        </span>
                      </div>
                      {ev.note && (
                        <p className="text-muted-foreground">{ev.note}</p>
                      )}
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </article>
        )}
      </section>
    </PublicShell>
  )
}
