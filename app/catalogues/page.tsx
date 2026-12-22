import type { Metadata } from "next"
import { CataloguesView } from "@/components/catalogues/catalogues-view"
import { PublicShell } from "@/components/layout/public-shell"
import { pageOpenGraph } from "@/lib/seo"

const TITLE = "Technical PDF Catalogues"
const DESCRIPTION =
  "Download 2026 institutional medical equipment PDF catalogues for syringes, CSSD sterilization products, consumer disposables, hospital linen, and surgical instruments."

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/catalogues" },
  openGraph: pageOpenGraph({
    title: TITLE,
    description: DESCRIPTION,
    path: "/catalogues",
  }),
}

export default function CataloguesPage() {
  return (
    <PublicShell>
      <CataloguesView />
    </PublicShell>
  )
}
