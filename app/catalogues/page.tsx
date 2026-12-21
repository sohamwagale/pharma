import type { Metadata } from "next"
import { CataloguesView } from "@/components/catalogues/catalogues-view"
import { PublicShell } from "@/components/layout/public-shell"

export const metadata: Metadata = {
  title: "Technical PDF Catalogues",
  description:
    "Download 2026 institutional medical equipment PDF catalogues for syringes, CSSD sterilization products, consumer disposables, hospital linen, and surgical instruments.",
}

export default function CataloguesPage() {
  return (
    <PublicShell>
      <CataloguesView />
    </PublicShell>
  )
}
