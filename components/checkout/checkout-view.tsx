"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { useMutation } from "convex/react"
import {
  Building2,
  CheckCircle2,
  Minus,
  Plus,
  Printer,
  ShoppingBag,
  Trash2,
  User,
} from "lucide-react"
import { toast } from "sonner"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { api } from "@/convex/_generated/api"
import type { Id } from "@/convex/_generated/dataModel"
import { useSession } from "@/lib/auth-client"
import { formatMoney, useCart } from "@/lib/store/cart-store"
import type { OrderType, PaymentMethod } from "@/lib/types"
import { cn } from "@/lib/utils"

const TAX_RATE = 0.08
const FREE_SHIPPING_THRESHOLD = 500
const FLAT_SHIPPING_FEE = 25

interface OrderConfirmation {
  orderNumber: string
  orderType: OrderType
  paymentMethod: PaymentMethod
  paymentStatus: string
  subtotal: number
  taxAmount: number
  shippingAmount: number
  totalAmount: number
  currency: string
  customerName: string
  customerEmail: string
  organization?: string
  poNumber?: string
}

export function CheckoutView() {
  const { items, subtotal, updateQuantity, removeItem, clearCart } = useCart()
  const { data: session } = useSession()
  const placeOrderMutation = useMutation(api.orders.placeOrder)

  const [orderType, setOrderType] = React.useState<OrderType>("B2C")
  const [paymentMethod, setPaymentMethod] =
    React.useState<PaymentMethod>("Card")
  const [customerName, setCustomerName] = React.useState("")
  const [customerEmail, setCustomerEmail] = React.useState("")
  const [customerPhone, setCustomerPhone] = React.useState("")
  const [organization, setOrganization] = React.useState("")
  const [poNumber, setPoNumber] = React.useState("")
  const [line1, setLine1] = React.useState("")
  const [line2, setLine2] = React.useState("")
  const [city, setCity] = React.useState("")
  const [state, setState] = React.useState("")
  const [postalCode, setPostalCode] = React.useState("")
  const [country, setCountry] = React.useState("United States")
  const [notes, setNotes] = React.useState("")
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [confirmation, setConfirmation] =
    React.useState<OrderConfirmation | null>(null)

  const effectiveName = customerName || session?.user?.name || ""
  const effectiveEmail = customerEmail || session?.user?.email || ""

  function switchOrderType(next: OrderType) {
    setOrderType(next)
    if (next === "B2B" && paymentMethod === "Cash on Delivery") {
      setPaymentMethod("Purchase Order (Net 30)")
    } else if (
      next === "B2C" &&
      paymentMethod === "Purchase Order (Net 30)"
    ) {
      setPaymentMethod("Card")
    }
  }

  const taxAmount = Math.round(subtotal * TAX_RATE * 100) / 100
  const shippingAmount =
    subtotal === 0 ? 0 : subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING_FEE
  const totalAmount =
    Math.round((subtotal + taxAmount + shippingAmount) * 100) / 100

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (items.length === 0) {
      toast.error("Your cart is empty.")
      return
    }
    if (orderType === "B2B" && !organization.trim()) {
      toast.error("Organization name is required for B2B orders.")
      return
    }

    setIsSubmitting(true)
    try {
      const result = await placeOrderMutation({
        orderType,
        paymentMethod,
        poNumber: orderType === "B2B" ? poNumber.trim() || undefined : undefined,
        customerName: effectiveName.trim(),
        customerEmail: effectiveEmail.trim(),
        customerPhone: customerPhone.trim(),
        organization:
          orderType === "B2B" ? organization.trim() : undefined,
        shippingAddress: {
          line1: line1.trim(),
          line2: line2.trim() || undefined,
          city: city.trim(),
          state: state.trim(),
          postalCode: postalCode.trim(),
          country: country.trim(),
        },
        items: items.map((item) => ({
          productId: item.productId as Id<"products">,
          variantLabel: item.variantLabel,
          quantity: item.quantity,
        })),
        notes: notes.trim() || undefined,
      })

      setConfirmation({
        ...result,
        orderType,
        paymentMethod,
        customerName: effectiveName.trim(),
        customerEmail: effectiveEmail.trim(),
        organization: orderType === "B2B" ? organization.trim() : undefined,
        poNumber: orderType === "B2B" ? poNumber.trim() || undefined : undefined,
      })
      clearCart()
      toast.success(`Order ${result.orderNumber} placed!`)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not place order."
      toast.error("Order failed", { description: message })
    } finally {
      setIsSubmitting(false)
    }
  }

  if (confirmation) {
    return (
      <>
        <PageBreadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Order Confirmation" },
          ]}
        />
        <section className="mx-auto max-w-2xl rounded-lg border border-border bg-card p-6 sm:p-10">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="size-6" aria-hidden="true" />
            </span>
            <div>
              <Badge variant="secondary" className="mb-2">
                {confirmation.orderType} Order · {confirmation.paymentStatus}
              </Badge>
              <h1 className="text-2xl font-semibold text-foreground">
                Thank you, {confirmation.customerName}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Your order{" "}
                <span className="font-mono font-semibold text-foreground">
                  {confirmation.orderNumber}
                </span>{" "}
                has been recorded. A confirmation &amp; invoice copy will be
                sent to{" "}
                <span className="font-medium text-foreground">
                  {confirmation.customerEmail}
                </span>
                .
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-2 rounded-md border border-border bg-muted/30 p-4 text-sm">
            {confirmation.organization && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Organization</span>
                <span className="font-medium">{confirmation.organization}</span>
              </div>
            )}
            {confirmation.poNumber && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">PO Number</span>
                <span className="font-mono">{confirmation.poNumber}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-muted-foreground">Payment Method</span>
              <span className="font-medium">{confirmation.paymentMethod}</span>
            </div>
            <div className="flex justify-between border-t border-border pt-2">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-mono tabular-nums">
                {formatMoney(confirmation.subtotal, confirmation.currency)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tax (8%)</span>
              <span className="font-mono tabular-nums">
                {formatMoney(confirmation.taxAmount, confirmation.currency)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Shipping</span>
              <span className="font-mono tabular-nums">
                {confirmation.shippingAmount === 0
                  ? "FREE"
                  : formatMoney(
                      confirmation.shippingAmount,
                      confirmation.currency
                    )}
              </span>
            </div>
            <div className="flex justify-between border-t border-border pt-2 text-base font-semibold">
              <span>Total</span>
              <span className="font-mono tabular-nums">
                {formatMoney(confirmation.totalAmount, confirmation.currency)}
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 print:hidden">
            <Button
              type="button"
              variant="outline"
              onClick={() => window.print()}
            >
              <Printer className="size-4" aria-hidden="true" />
              <span>Print Receipt</span>
            </Button>
            <Link
              href="/products"
              className="inline-flex items-center justify-center rounded-md bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
            >
              Continue Browsing
            </Link>
          </div>
        </section>
      </>
    )
  }

  return (
    <>
      <PageBreadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: "Products", href: "/products" },
          { label: "Checkout" },
        ]}
      />

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-normal tracking-tight text-foreground sm:text-3xl">
            Checkout &amp; Billing
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Switch between B2C direct checkout and B2B institutional purchase
            orders.
          </p>
        </div>

        {/* Hybrid Mode Switcher */}
        <div className="inline-flex rounded-lg border border-border bg-muted/50 p-1">
          <button
            type="button"
            onClick={() => switchOrderType("B2C")}
            className={cn(
              "inline-flex cursor-pointer items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold transition-all",
              orderType === "B2C"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <User className="size-3.5" aria-hidden="true" />
            <span>B2C Direct Buy</span>
          </button>
          <button
            type="button"
            onClick={() => switchOrderType("B2B")}
            className={cn(
              "inline-flex cursor-pointer items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold transition-all",
              orderType === "B2B"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Building2 className="size-3.5" aria-hidden="true" />
            <span>B2B / Institutional PO</span>
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <section className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-card px-6 py-16 text-center">
          <ShoppingBag
            className="mb-3 size-10 text-muted-foreground"
            aria-hidden="true"
          />
          <h2 className="text-lg font-semibold text-foreground">
            Your shopping cart is empty
          </h2>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Browse direct-buyable consumables and supplies, or use our B2B
            Request Quote flow for restricted surgical &amp; CSSD equipment.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/products"
              className="rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
            >
              Browse Products
            </Link>
            <Link
              href="/request-quote"
              className="rounded-md border border-border px-5 py-2.5 text-sm font-semibold text-foreground hover:bg-muted"
            >
              Request B2B Quote
            </Link>
          </div>
        </section>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12"
        >
          {/* Left: Billing & Shipping Form */}
          <div className="space-y-6 lg:col-span-7">
            <section className="rounded-lg border border-border bg-card p-5 sm:p-6">
              <h2 className="mb-4 text-base font-semibold text-foreground">
                1. Contact &amp; Billing Details ({orderType})
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="checkout-name">
                    Full Name
                    <span className="ml-0.5 text-destructive" aria-hidden="true">*</span>
                  </Label>
                  <Input
                    id="checkout-name"
                    required
                    value={effectiveName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Dr. Elena Vance"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="checkout-email">
                    Email Address
                    <span className="ml-0.5 text-destructive" aria-hidden="true">*</span>
                  </Label>
                  <Input
                    id="checkout-email"
                    type="email"
                    required
                    value={effectiveEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="orders@hospital.org"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="checkout-phone">
                    Phone Number
                    <span className="ml-0.5 text-destructive" aria-hidden="true">*</span>
                  </Label>
                  <Input
                    id="checkout-phone"
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+1 (555) 014-8291"
                  />
                </div>

                {orderType === "B2B" && (
                  <>
                    <div className="space-y-1.5">
                      <Label htmlFor="checkout-org">
                        Organization / Hospital Name
                        <span className="ml-0.5 text-destructive" aria-hidden="true">*</span>
                      </Label>
                      <Input
                        id="checkout-org"
                        required
                        value={organization}
                        onChange={(e) => setOrganization(e.target.value)}
                        placeholder="St. Jude Medical Center"
                      />
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor="checkout-po">
                        Purchase Order (PO) Number (optional)
                      </Label>
                      <Input
                        id="checkout-po"
                        value={poNumber}
                        onChange={(e) => setPoNumber(e.target.value)}
                        placeholder="PO-2026-4418"
                      />
                    </div>
                  </>
                )}
              </div>
            </section>

            <section className="rounded-lg border border-border bg-card p-5 sm:p-6">
              <h2 className="mb-4 text-base font-semibold text-foreground">
                2. Shipping Address
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="addr-line1">
                    Street Address / Dock
                    <span className="ml-0.5 text-destructive" aria-hidden="true">*</span>
                  </Label>
                  <Input
                    id="addr-line1"
                    required
                    value={line1}
                    onChange={(e) => setLine1(e.target.value)}
                    placeholder="4800 Medical Logistics Pkwy"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="addr-line2">Suite / Building (optional)</Label>
                  <Input
                    id="addr-line2"
                    value={line2}
                    onChange={(e) => setLine2(e.target.value)}
                    placeholder="Central Receiving Dock B"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="addr-city">
                    City
                    <span className="ml-0.5 text-destructive" aria-hidden="true">*</span>
                  </Label>
                  <Input
                    id="addr-city"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Columbus"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="addr-state">
                    State / Province
                    <span className="ml-0.5 text-destructive" aria-hidden="true">*</span>
                  </Label>
                  <Input
                    id="addr-state"
                    required
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    placeholder="OH"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="addr-zip">
                    Postal Code
                    <span className="ml-0.5 text-destructive" aria-hidden="true">*</span>
                  </Label>
                  <Input
                    id="addr-zip"
                    required
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="43215"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="addr-country">
                    Country
                    <span className="ml-0.5 text-destructive" aria-hidden="true">*</span>
                  </Label>
                  <Input
                    id="addr-country"
                    required
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="United States"
                  />
                </div>
              </div>
            </section>

            <section className="rounded-lg border border-border bg-card p-5 sm:p-6">
              <h2 className="mb-4 text-base font-semibold text-foreground">
                3. Payment &amp; Billing Method
              </h2>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {(orderType === "B2B"
                  ? ([
                      "Purchase Order (Net 30)",
                      "Bank Transfer",
                      "Card",
                    ] as PaymentMethod[])
                  : ([
                      "Card",
                      "Bank Transfer",
                      "Cash on Delivery",
                    ] as PaymentMethod[])
                ).map((method) => {
                  const active = paymentMethod === method
                  return (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={cn(
                        "cursor-pointer rounded-md border px-3 py-3 text-center text-xs font-semibold transition-colors",
                        active
                          ? "border-2 border-primary bg-primary/5 text-primary"
                          : "border-border bg-background text-foreground hover:bg-muted"
                      )}
                    >
                      {method}
                    </button>
                  )
                })}
              </div>

              <div className="mt-4 space-y-1.5">
                <Label htmlFor="checkout-notes">
                  Delivery / Billing Notes (optional)
                </Label>
                <Textarea
                  id="checkout-notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Certificate of Analysis required, receiving hours, etc."
                />
              </div>
            </section>
          </div>

          {/* Right: Order Summary */}
          <aside className="rounded-lg border border-border bg-card p-4 sm:p-6 lg:sticky lg:top-24 lg:col-span-5">
            <h2 className="mb-4 text-base font-semibold text-foreground">
              Order Summary ({items.length} line
              {items.length === 1 ? "" : "s"})
            </h2>

            {/* Free shipping progress */}
            <div
              className="mb-4 rounded-md border border-border bg-muted/40 p-3"
              role="status"
              aria-live="polite"
            >
              {subtotal >= FREE_SHIPPING_THRESHOLD ? (
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  You unlocked free shipping on this order.
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Add{" "}
                  <span className="font-semibold text-foreground tabular-nums">
                    {formatMoney(FREE_SHIPPING_THRESHOLD - subtotal)}
                  </span>{" "}
                  more for free shipping.
                </p>
              )}
              <div
                className="mt-2 h-2 overflow-hidden rounded-full bg-background"
                aria-hidden="true"
              >
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out"
                  style={{
                    width: `${Math.min(
                      100,
                      (subtotal / FREE_SHIPPING_THRESHOLD) * 100
                    )}%`,
                  }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-muted-foreground tabular-nums">
                {formatMoney(Math.min(subtotal, FREE_SHIPPING_THRESHOLD))} /{" "}
                {formatMoney(FREE_SHIPPING_THRESHOLD)}
              </p>
            </div>

            <div className="divide-y divide-border">
              {items.map((item) => (
                <div
                  key={`${item.productId}-${item.variantLabel ?? ""}`}
                  className="flex items-start gap-3 py-3"
                >
                  <Image
                    src={item.image}
                    alt={item.name}
                    width={56}
                    height={56}
                    className="h-14 w-14 shrink-0 rounded-md border border-border bg-muted object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/products/${item.slug}`}
                      className="block truncate text-sm font-medium text-foreground hover:text-primary"
                    >
                      {item.name}
                    </Link>
                    <p className="truncate font-mono text-[11px] text-muted-foreground">
                      {item.sku}
                      {item.variantLabel ? ` · ${item.variantLabel}` : ""}
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="inline-flex h-7 items-center rounded border border-border">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() =>
                            updateQuantity(
                              item.productId,
                              item.variantLabel,
                              item.quantity - 1
                            )
                          }
                          className="flex h-full w-7 cursor-pointer items-center justify-center hover:bg-muted"
                        >
                          <Minus className="size-3" aria-hidden="true" />
                        </button>
                        <span className="w-7 text-center font-mono text-xs tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() =>
                            updateQuantity(
                              item.productId,
                              item.variantLabel,
                              item.quantity + 1
                            )
                          }
                          className="flex h-full w-7 cursor-pointer items-center justify-center hover:bg-muted"
                        >
                          <Plus className="size-3" aria-hidden="true" />
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold tabular-nums">
                          {formatMoney(
                            item.unitPrice * item.quantity,
                            item.currency
                          )}
                        </span>
                        <button
                          type="button"
                          aria-label={`Remove ${item.name}`}
                          onClick={() =>
                            removeItem(item.productId, item.variantLabel)
                          }
                          className="cursor-pointer text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-mono tabular-nums">
                  {formatMoney(subtotal)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Estimated Tax (8%)</span>
                <span className="font-mono tabular-nums">
                  {formatMoney(taxAmount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  Shipping{" "}
                  {subtotal >= FREE_SHIPPING_THRESHOLD && (
                    <span className="text-xs text-emerald-600 dark:text-emerald-400">
                      (Free over $500)
                    </span>
                  )}
                </span>
                <span className="font-mono tabular-nums">
                  {shippingAmount === 0 ? "FREE" : formatMoney(shippingAmount)}
                </span>
              </div>
              <div className="flex justify-between border-t border-border pt-3 text-base font-semibold">
                <span>Total</span>
                <span className="font-mono tabular-nums">
                  {formatMoney(totalAmount)}
                </span>
              </div>
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="mt-5 h-11 w-full rounded-md font-semibold"
            >
              {isSubmitting
                ? "Processing Order..."
                : orderType === "B2B"
                  ? "Submit B2B Order & Issue Invoice"
                  : `Place Order · ${formatMoney(totalAmount)}`}
            </Button>

            <p className="mt-3 text-center text-[11px] text-muted-foreground">
              Need custom volume pricing?{" "}
              <Link
                href="/request-quote"
                className="font-semibold text-primary hover:underline"
              >
                Request a B2B Quote
              </Link>
            </p>
          </aside>
        </form>
      )}
    </>
  )
}
