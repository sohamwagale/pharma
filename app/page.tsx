import type { Metadata } from "next"
import { SohamLanding } from "@/components/home/soham-landing"

export const metadata: Metadata = {
  title: "Lumera Medical — Surgical Instruments & Medical Equipment",
  description:
    "Lumera Medical designs and supplies precision surgical instruments, diagnostic machines and critical-care equipment for modern hospitals and clinics. ISO 13485 certified, CE marked, FDA cleared.",
  openGraph: {
    title: "Lumera Medical — Surgical Instruments & Medical Equipment",
    description:
      "Precision surgical instruments, clinical machines and pharmaceutical supplies for modern healthcare.",
    type: "website",
  },
}

export default function HomePage() {
  return <SohamLanding />
}
