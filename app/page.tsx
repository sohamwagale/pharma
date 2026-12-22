import type { Metadata } from "next"
import { SohamLanding } from "@/components/home/soham-landing"
import { JsonLd } from "@/components/seo/json-ld"
import { breadcrumbJsonLd, pageOpenGraph } from "@/lib/seo"
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site"

export const metadata: Metadata = {
  title: {
    absolute: `${SITE_NAME} — Surgical Instruments & Medical Equipment`,
  },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: pageOpenGraph({
    title: `${SITE_NAME} — Surgical Instruments & Medical Equipment`,
    description: SITE_DESCRIPTION,
    path: "/",
  }),
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — Surgical Instruments & Medical Equipment`,
    description: SITE_DESCRIPTION,
  },
}

export default function HomePage() {
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([{ name: "Home", path: "/" }])}
      />
      <SohamLanding />
    </>
  )
}
