import * as React from "react"
import type { Metadata } from "next"
import { RequestQuoteView } from "@/components/enquiry/request-quote-view"
import { PublicShell } from "@/components/layout/public-shell"
import { Skeleton } from "@/components/ui/skeleton"

export const metadata: Metadata = {
  title: "Request a Bulk Quote",
  description:
    "Submit a bulk purchase and institutional quotation enquiry for ISO-certified medical equipment and consumables.",
}

export default function RequestQuotePage() {
  return (
    <PublicShell>
      <React.Suspense
        fallback={<Skeleton className="h-[520px] w-full rounded-lg" />}
      >
        <RequestQuoteView />
      </React.Suspense>
    </PublicShell>
  )
}
