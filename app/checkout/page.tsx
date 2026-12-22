import type { Metadata } from "next"
import { CheckoutView } from "@/components/checkout/checkout-view"
import { PublicShell } from "@/components/layout/public-shell"

export const metadata: Metadata = {
  title: "Checkout — Direct & Institutional Orders",
  description:
    "Complete your B2C direct purchase or B2B institutional purchase order with Lumera Medical.",
  robots: { index: false, follow: false },
  alternates: { canonical: "/checkout" },
}

export default function CheckoutPage() {
  return (
    <PublicShell>
      <CheckoutView />
    </PublicShell>
  )
}
