import type { Metadata } from "next"
import { ContactView } from "@/components/enquiry/contact-view"
import { PublicShell } from "@/components/layout/public-shell"
import { pageOpenGraph } from "@/lib/seo"

const TITLE = "Contact Institutional Sales Desk"
const DESCRIPTION =
  "Contact Lumera Medical for hospital procurement, distributor partnerships, and ISO 13485 regulatory documentation."

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/contact" },
  openGraph: pageOpenGraph({
    title: TITLE,
    description: DESCRIPTION,
    path: "/contact",
  }),
}

export default function ContactPage() {
  return (
    <PublicShell>
      <ContactView />
    </PublicShell>
  )
}
