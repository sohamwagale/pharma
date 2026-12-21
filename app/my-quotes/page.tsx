"use client"

import * as React from "react"
import Link from "next/link"
import { useQuery } from "convex/react"
import { ClipboardList, LogIn, RefreshCw } from "lucide-react"
import { toast } from "sonner"
import { api } from "@/convex/_generated/api"
import { PublicShell } from "@/components/layout/public-shell"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useSession } from "@/lib/auth-client"
import { useQuoteCart } from "@/lib/store/quote-cart-store"

function statusVariant(status: string) {
  switch (status) {
    case "New":
      return "secondary" as const
    case "Quoted":
      return "default" as const
    default:
      return "outline" as const
  }
}

export default function MyQuotesPage() {
  const { data: session, isPending } = useSession()
  const { addItem, setIsOpen } = useQuoteCart()
  const isAuthenticated = session?.user != null

  function handleReorder(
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

  const quotes = useQuery(api.enquiries.listMine, isAuthenticated ? {} : "skip")

  return (
    <PublicShell>
      <PageBreadcrumb
        items={[{ label: "Home", href: "/" }, { label: "My Quotes" }]}
      />

      <section className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-semibold text-foreground sm:text-3xl">
              My Quotation Enquiries
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Track the status of institutional quotes submitted with your
              account email.
            </p>
          </div>
          <Link
            href="/request-quote"
            className="inline-flex shrink-0 items-center justify-center rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
          >
            New Quote Request
          </Link>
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
                Sign in to view your quote history
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                We match submitted enquiries using your account email address.
              </p>
            </div>
            <Link
              href="/login?redirect=/my-quotes"
              className="inline-flex items-center justify-center rounded-md bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
            >
              Sign In
            </Link>
          </div>
        ) : !quotes ? (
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
            <p className="text-xs text-muted-foreground">
              Submit an RFQ using this email address to track its progress here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {quotes.map((enq) => (
              <article
                key={enq._id}
                className="space-y-4 rounded-md border border-border bg-card p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3">
                  <div>
                    <span className="font-mono text-xs text-primary">
                      {enq.referenceCode}
                    </span>
                    <h2 className="mt-0.5 text-lg font-semibold text-foreground">
                      {enq.institutionName}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Submitted {enq.submittedAt} · Target: {enq.targetDelivery}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={statusVariant(enq.status)}>
                      {enq.status}
                    </Badge>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        handleReorder(enq.referenceCode, enq.lineItems)
                      }
                      className="h-7 gap-1 rounded-full text-xs"
                    >
                      <RefreshCw className="size-3" aria-hidden="true" />
                      <span>Reorder All</span>
                    </Button>
                  </div>
                </div>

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
              </article>
            ))}
          </div>
        )}
      </section>
    </PublicShell>
  )
}
