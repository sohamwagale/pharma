import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { Eye, Flag, ShieldCheck } from "lucide-react"
import { PublicShell } from "@/components/layout/public-shell"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"

import { pageOpenGraph } from "@/lib/seo"

const TITLE = "About Us — Institutional Medical Supply Partner"
const DESCRIPTION =
  "Lumera supplies hospitals, central sterile services departments (CSSD), and pharmaceutical facilities with ISO 13485 certified medical consumables and surgical instrumentation."

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/about" },
  openGraph: pageOpenGraph({
    title: TITLE,
    description: DESCRIPTION,
    path: "/about",
    image: "/images/soham/about-portrait.jpg",
  }),
}

const SECTORS = [
  {
    title: "Hospitals & CSSDs",
    description: "Sterilization monitoring, OR instruments, and ward linen.",
  },
  {
    title: "Pharmaceutical Plants",
    description: "Cleanroom disposables, nitrile PPE, and sterile syringes.",
  },
  {
    title: "Clinics & Nursing Homes",
    description: "Recurring box-level supply of clinical disposables.",
  },
  {
    title: "Medical Distributors",
    description: "Palletized bulk fulfillment and OEM tender support.",
  },
]

export default function AboutPage() {
  return (
    <PublicShell>
      <PageBreadcrumb
        items={[{ label: "Home", href: "/" }, { label: "About Us" }]}
      />

      {/* 2-Column Company Introduction Split */}
      <section className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
        <div className="flex flex-col justify-between gap-6 rounded-lg border border-border bg-card p-6 sm:p-8 lg:col-span-5">
          <div className="flex flex-col gap-3">
            <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-widest text-primary uppercase">
              <span className="h-2 w-2 rounded-md bg-primary" />
              Institutional Supply Partner
            </div>
            <h1 className="text-3xl font-normal tracking-tight text-balance text-foreground sm:text-4xl">
              Reliable Medical Supply for Healthcare Systems
            </h1>
            <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
              Lumera supplies hospitals, central sterile services departments
              (CSSD), and pharmaceutical facilities with standardized medical
              consumables and surgical instrumentation.
            </p>
          </div>
          <Link
            href="/contact"
            className="inline-flex w-full items-center justify-center rounded-md bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-[background-color,transform] hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none active:scale-[0.98] sm:w-fit"
          >
            Partner With Our Team
          </Link>
        </div>

        <div className="relative min-h-[260px] overflow-hidden rounded-lg border border-border bg-muted lg:col-span-7 lg:min-h-[380px]">
          <Image
            src="/images/about_us_desktop/image_1.png"
            alt="Lumera Medical quality assurance specialists inspecting sterile surgical trays"
            fill
            sizes="(max-width: 1024px) 100vw, 58vw"
            className="object-cover"
          />
        </div>
      </section>

      {/* Mission, Vision & Quality Commitment */}
      <section className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-3">
        <article className="flex flex-col gap-3 rounded-lg border border-border bg-card p-6">
          <Flag className="size-6 text-primary" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-foreground">Our Mission</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Eliminate procurement friction for clinical teams by delivering
            batch-traceable sterile consumables on predictable institutional
            schedules.
          </p>
        </article>

        <article className="flex flex-col gap-3 rounded-lg border border-border bg-card p-6">
          <Eye className="size-6 text-primary" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-foreground">Our Vision</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Serve as the primary direct-supply backbone for regional hospital
            networks, surgical centers, and pharmaceutical cleanrooms.
          </p>
        </article>

        <article className="flex flex-col gap-3 rounded-lg border border-border bg-accent p-6 text-accent-foreground">
          <ShieldCheck className="size-6" aria-hidden="true" />
          <h2 className="text-lg font-semibold">Quality Commitment</h2>
          <p className="text-sm leading-relaxed">
            Every lot ships with ISO 13485 quality documentation, sterilization
            validation records, and full lot traceability.
          </p>
        </article>
      </section>

      {/* Industries Served */}
      <section className="flex flex-col gap-4 rounded-lg border border-border bg-card p-6 sm:p-8">
        <h2 className="text-xl font-semibold text-foreground sm:text-2xl">
          Healthcare Sectors We Serve
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SECTORS.map((sector) => (
            <div
              key={sector.title}
              className="flex flex-col gap-1 rounded-md border border-border bg-muted/40 p-4"
            >
              <h3 className="text-sm font-semibold text-foreground">
                {sector.title}
              </h3>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {sector.description}
              </p>
            </div>
          ))}
        </div>
      </section>
    </PublicShell>
  )
}
