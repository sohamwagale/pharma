import type { Metadata } from "next"
import { ContactView } from "@/components/enquiry/contact-view"
import { PublicShell } from "@/components/layout/public-shell"

export const metadata: Metadata = {
  title: "Contact Institutional Sales Desk",
  description:
    "Contact Lumera Medical for hospital procurement, distributor partnerships, and ISO 13485 regulatory documentation.",
}

export default function ContactPage() {
  return (
    <PublicShell>
      <ContactView />
    </PublicShell>
  )
}
