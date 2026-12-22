"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { Activity, ArrowRight, Monitor, Plus, ShieldCheck } from "lucide-react"
import { toast } from "sonner"
import { PublicFooter } from "@/components/layout/public-footer"
import { PublicHeader } from "@/components/layout/public-header"
import { BackToTop } from "@/components/shared/back-to-top"
import { CopySkuButton } from "@/components/shared/copy-sku-button"
import { SlidingTabs } from "@/components/shared/sliding-tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useAdminStore } from "@/lib/store/admin-store"
import { cn } from "@/lib/utils"
import styles from "./soham-landing.module.css"

const TRUST_ITEMS = [
  "ISO 13485 Certified",
  "CE Marked",
  "FDA 510(k) Cleared",
  "EO & Gamma Sterilized",
  "Surgical-Grade Steel",
  "24/7 Biomedical Support",
]

const QUALITY_STEPS = [
  {
    num: "01",
    title: "Precision Manufacturing",
    description:
      "CNC-machined surgical-grade steel and medical polymers in ISO Class 7 cleanrooms.",
  },
  {
    num: "02",
    title: "Sterilization",
    description:
      "Validated EO and gamma sterilization with full batch traceability.",
  },
  {
    num: "03",
    title: "Performance Testing",
    description:
      "Electrical safety, calibration and stress testing to IEC 60601 standards.",
  },
  {
    num: "04",
    title: "Install & Support",
    description:
      "On-site installation, staff training and 24/7 biomedical engineering support.",
  },
]

const TECH_METRICS = [
  { label: "Reduction in alarm fatigue", value: 62 },
  { label: "Faster OR turnaround time", value: 38 },
  { label: "Clinician satisfaction score", value: 96 },
]

function StatCounter({
  target,
  decimals = 0,
  suffix = "",
  label,
  hasBorderLeft = false,
}: {
  target: number
  decimals?: number
  suffix?: string
  label: string
  hasBorderLeft?: boolean
}) {
  const [display, setDisplay] = React.useState("0")
  const ref = React.useRef<HTMLDivElement | null>(null)

  React.useEffect(() => {
    const node = ref.current
    if (!node) return
    let rafId = 0
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return
        const start = performance.now()
        const dur = 1400
        const tick = (now: number) => {
          const p = Math.min((now - start) / dur, 1)
          const eased = 1 - Math.pow(1 - p, 3)
          setDisplay((target * eased).toFixed(decimals))
          if (p < 1) {
            rafId = requestAnimationFrame(tick)
          }
        }
        rafId = requestAnimationFrame(tick)
        io.disconnect()
      },
      { threshold: 0.2 }
    )
    io.observe(node)
    return () => {
      io.disconnect()
      cancelAnimationFrame(rafId)
    }
  }, [target, decimals])

  return (
    <div
      ref={ref}
      className={cn(
        "pt-7 pb-4 lg:pr-7 lg:pb-0",
        hasBorderLeft && "lg:border-l lg:border-border lg:pl-7"
      )}
    >
      <div className="flex items-baseline gap-0.5 tabular-nums">
        <span className="text-4xl font-light tracking-tighter text-foreground sm:text-5xl lg:text-6xl">
          {display}
        </span>
        {suffix && (
          <span className="text-4xl font-light tracking-tighter text-primary sm:text-5xl lg:text-6xl">
            {suffix}
          </span>
        )}
      </div>
      <p className="mt-3 text-sm text-muted-foreground">{label}</p>
    </div>
  )
}

export function SohamLanding() {
  const { products, categories, siteContent, submitContactMessage } =
    useAdminStore()
  const publishedCategories = categories.filter((c) => c.status === "Published")
  const [activeFilter, setActiveFilter] = React.useState<string>("all")
  const [barsVisible, setBarsVisible] = React.useState(false)
  const [ctaEmail, setCtaEmail] = React.useState("")
  const [ctaSent, setCtaSent] = React.useState(false)
  const barsRef = React.useRef<HTMLDivElement | null>(null)

  React.useEffect(() => {
    const node = barsRef.current
    if (!node) return
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setBarsVisible(true)
          io.disconnect()
        }
      },
      { threshold: 0.2 }
    )
    io.observe(node)
    return () => io.disconnect()
  }, [])

  async function handleCtaSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = ctaEmail.trim()
    if (!trimmed) return
    try {
      await submitContactMessage({
        name: trimmed.split("@")[0] || "Homepage Lead",
        email: trimmed,
        organization: "Homepage Quick Quote Request",
        message: "Requested bulk quotation follow-up from the landing page.",
      })
      setCtaSent(true)
      toast.success("Quote request registered", {
        description: `Our biomedical desk will reach out to ${trimmed} within 24 hours.`,
      })
      setCtaEmail("")
    } catch {
      toast.error("Could not register your request. Please try again.")
    }
  }

  const activeProducts = React.useMemo(
    () => products.filter((p) => p.status === "Active"),
    [products]
  )

  const featuredProducts = React.useMemo(() => {
    const flagged = activeProducts.filter((p) => p.featured)
    return flagged.length >= 3 ? flagged : activeProducts
  }, [activeProducts])

  const filteredEquipment = React.useMemo(() => {
    const base =
      activeFilter === "all"
        ? featuredProducts
        : activeProducts.filter((item) => item.categorySlug === activeFilter)
    return base.slice(0, 6)
  }, [activeFilter, featuredProducts, activeProducts])

  return (
    <div className="min-h-screen overflow-x-hidden bg-background text-foreground">
      <a
        href="#main-content"
        className="fixed top-3 left-3 z-50 -translate-y-[220%] rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg transition-transform focus:translate-y-0"
      >
        Skip to main content
      </a>
      <PublicHeader />

      {/* ================= HERO ================= */}
      <main
        id="main-content"
        tabIndex={-1}
        className="outline-none"
      >
      <section className="mx-auto max-w-[1240px] px-5 pt-8 pb-8 sm:px-6 sm:pt-10">
        <div className="relative isolate overflow-hidden rounded-lg border border-border bg-muted p-6 sm:p-10 lg:p-12">
          {/* Optimized LCP Hero Background Image */}
          <Image
            src="/images/soham/hero-landscape.jpg"
            alt=""
            fill
            priority
            sizes="(max-width: 1240px) 100vw, 1240px"
            aria-hidden="true"
            className="pointer-events-none -z-20 object-cover object-bottom"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-gradient-to-r from-card/95 via-card/85 to-card/40"
          />

          <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
            {/* Left Content */}
            <div className="flex flex-col gap-5 lg:col-span-7">
              <div className="inline-flex items-center gap-2.5 text-xs font-semibold tracking-widest text-primary uppercase">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rounded-md bg-primary"
                />
                <span>{siteContent.heroBadge}</span>
              </div>

              <h1 className="text-3xl leading-[1.08] font-normal tracking-tight text-balance text-foreground sm:text-5xl lg:text-[52px]">
                {siteContent.heroHeadline}
              </h1>

              <p className="max-w-xl text-sm leading-relaxed text-pretty text-muted-foreground sm:text-base">
                {siteContent.heroSubheadline}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/products"
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  <span>{siteContent.heroPrimaryCta}</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/request-quote"
                  className="inline-flex items-center justify-center rounded-md border border-border bg-card px-6 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
                >
                  {siteContent.heroSecondaryCta}
                </Link>
              </div>
            </div>

            {/* Right Catalogue Directory Card */}
            <div className="lg:col-span-5">
              <div className="space-y-4 rounded-md border border-border bg-background p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3 border-b border-border pb-3.5">
                  <div>
                    <div className="mb-1 inline-flex items-center gap-2 text-xs font-semibold tracking-widest text-primary uppercase">
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 shrink-0 rounded-md bg-primary"
                      />
                      <span>B2B Supply Categories</span>
                    </div>
                    <h2 className="text-lg font-medium tracking-tight text-foreground">
                      Institutional Catalogue
                    </h2>
                  </div>
                  <Link
                    href="/products"
                    className="shrink-0 pt-1 text-xs font-semibold text-primary hover:underline"
                  >
                    View all
                  </Link>
                </div>

                <div className="divide-y divide-border">
                  {publishedCategories.map((cat) => (
                    <Link
                      key={cat.id}
                      href={`/products?category=${encodeURIComponent(cat.slug)}`}
                      className="group -mx-2 flex items-center justify-between rounded-md px-2 py-3 transition-colors hover:bg-accent hover:text-accent-foreground"
                    >
                      <span className="text-sm font-medium text-foreground group-hover:text-accent-foreground">
                        {cat.name}
                      </span>
                      <span className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                          {cat.skuCount}
                        </span>
                        <ArrowRight
                          className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-accent-foreground"
                          aria-hidden="true"
                        />
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= TRUST MARQUEE ================= */}
      <section
        aria-label="Certifications and Standards"
        className="overflow-hidden border-b border-border bg-background py-7"
      >
        <div className={styles.marqueeTrack}>
          {[...TRUST_ITEMS, ...TRUST_ITEMS].map((item, idx) => (
            <React.Fragment key={`${item}-${idx}`}>
              <span className="text-lg font-normal tracking-tight whitespace-nowrap text-muted-foreground sm:text-xl">
                {item}
              </span>
              <i
                aria-hidden="true"
                className="h-2.5 w-2.5 shrink-0 rotate-45 rounded-lg bg-primary"
              />
            </React.Fragment>
          ))}
        </div>
      </section>

      {/* ================= ABOUT / STATS ================= */}
      <section
        id="about"
        className="mx-auto max-w-[1240px] px-6 py-20 lg:py-28"
      >
        <div className="mb-5 inline-flex items-center gap-2.5 text-xs font-semibold tracking-widest text-primary uppercase">
          <span className="h-2 w-2 rounded-md bg-primary" />
          About Lumera
        </div>

        <h2 className="max-w-5xl text-2xl leading-[1.14] font-light tracking-tight text-foreground sm:text-4xl lg:text-5xl">
          From the first incision to the final reading, we engineer{" "}
          <em className="font-medium text-primary not-italic">
            surgical instruments and clinical machines
          </em>{" "}
          that hospitals rely on — precise, sterile and built to perform under
          pressure.
        </h2>

        <div className="mt-16 grid grid-cols-2 border-t border-border lg:mt-20 lg:grid-cols-4">
          <StatCounter
            target={2400}
            suffix="+"
            label="Hospitals & clinics equipped"
          />
          <StatCounter
            target={650}
            suffix="+"
            label="Devices & instruments in range"
            hasBorderLeft
          />
          <StatCounter
            target={48}
            label="Countries served worldwide"
            hasBorderLeft
          />
          <StatCounter
            target={99.9}
            decimals={1}
            suffix="%"
            label="Equipment uptime guaranteed"
            hasBorderLeft
          />
        </div>
      </section>

      {/* ================= EQUIPMENT SHOWCASE ================= */}
      <section
        id="equipment"
        className="rounded-t-lg border-t border-border bg-card py-20 sm:rounded-t-lg lg:py-24"
      >
        <div className="mx-auto max-w-[1240px] px-6">
          <div className="mb-12 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <div className="mb-4 inline-flex items-center gap-2.5 text-xs font-semibold tracking-widest text-primary uppercase">
                <span className="h-2 w-2 rounded-md bg-primary" />
                Our Equipment
              </div>
              <h2 className="text-3xl leading-[1.04] font-normal tracking-tight text-foreground sm:text-5xl">
                Every tool the modern
                <br />
                clinic depends on.
              </h2>
            </div>

            <SlidingTabs
              options={[
                { value: "all", label: "All" },
                ...publishedCategories.map((cat) => ({
                  value: cat.slug,
                  label: cat.shortName,
                })),
              ]}
              value={activeFilter}
              onChange={setActiveFilter}
              ariaLabel="Equipment categories"
            />
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredEquipment.map((item) => (
              <article key={item.id} className="group flex flex-col gap-4">
                <Link
                  href={`/products/${item.slug}`}
                  className="relative flex aspect-square items-center justify-center overflow-hidden rounded-lg border border-border bg-muted"
                >
                  <Badge
                    variant={
                      item.stockQuantity !== undefined &&
                      item.stockQuantity <= 0
                        ? "destructive"
                        : "secondary"
                    }
                    className="absolute top-4 left-4 z-10"
                  >
                    {item.complianceBadge}
                  </Badge>
                  <Image
                    src={
                      item.images[0] || "/images/homepage_desktop/image_4.png"
                    }
                    alt={item.name}
                    fill
                    className="object-cover mix-blend-multiply transition-transform duration-500 group-hover:scale-105 dark:mix-blend-normal dark:brightness-95"
                  />
                </Link>

                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Link
                      href={`/products/${item.slug}`}
                      className="text-lg font-medium tracking-tight text-foreground transition-colors hover:text-primary"
                    >
                      {item.name}
                    </Link>
                    <p className="text-sm text-muted-foreground">
                      {item.shortDescription}
                    </p>
                  </div>
                  <CopySkuButton
                    sku={item.sku}
                    showLabel
                    className="shrink-0 pt-1"
                  />
                </div>

                <Link
                  href={`/request-quote?product=${encodeURIComponent(item.sku)}`}
                  className="flex items-center justify-between rounded-md border border-border px-5 py-3 text-sm font-medium text-foreground transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground"
                >
                  <span>Request Bulk Quote</span>
                  <Plus className="size-4" aria-hidden="true" />
                </Link>
              </article>
            ))}
          </div>

          <div className="mt-12 text-center">
            <Link
              href="/products"
              className="inline-flex items-center gap-2 rounded-md bg-secondary px-7 py-3 text-sm font-semibold text-secondary-foreground transition-colors hover:bg-secondary/80"
            >
              <span>Browse Full Institutional Catalogue</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* ================= TECHNOLOGY ================= */}
      <section
        id="technology"
        className="overflow-hidden bg-primary py-20 text-primary-foreground lg:py-28"
      >
        <div className="mx-auto grid max-w-[1240px] grid-cols-1 items-center gap-12 px-6 lg:grid-cols-2 lg:gap-20">
          {/* Left Visual */}
          <div className="relative mx-auto flex aspect-square w-full max-w-[480px] items-center justify-center overflow-hidden rounded-md border border-primary-foreground/20 bg-card/15 p-6">
            <Image
              src="/images/soham/eq-infusion.jpg"
              alt="FlowSure connected infusion pump"
              width={420}
              height={420}
              className="h-auto w-[88%] rounded-md object-cover"
            />
            <div
              className={cn(
                "absolute top-[16%] left-3 rounded-lg border border-border bg-card px-4 py-3 text-xs text-card-foreground shadow-xl sm:left-5 sm:text-sm",
                styles.floatChip
              )}
            >
              <strong className="mr-1.5 text-lg font-semibold text-primary sm:text-xl">
                ±1%
              </strong>
              measurement accuracy
            </div>
            <div
              className={cn(
                "absolute right-3 bottom-[16%] rounded-lg border border-border bg-card px-4 py-3 text-xs text-card-foreground shadow-xl sm:right-5 sm:text-sm",
                styles.floatChipDelayed
              )}
            >
              <strong className="mr-1.5 text-lg font-semibold text-primary sm:text-xl">
                24/7
              </strong>
              remote monitoring
            </div>
          </div>

          {/* Right Content */}
          <div>
            <div className="mb-4 inline-flex items-center gap-2.5 text-xs font-semibold tracking-widest text-primary-foreground/80 uppercase">
              <span className="h-2 w-2 rounded-md bg-primary-foreground" />
              Technology
            </div>

            <h2 className="text-3xl leading-[1.05] font-normal tracking-tight sm:text-5xl">
              Connected machines that keep clinicians a step ahead.
            </h2>

            <p className="mt-5 mb-8 max-w-xl text-base text-primary-foreground/80 sm:text-lg">
              Our monitors, pumps and imaging systems share data in real time
              across your hospital network — so care teams see critical changes
              the moment they happen.
            </p>

            <ul className="mb-10 space-y-5">
              <li className="flex items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-primary-foreground/20 bg-primary-foreground/10">
                  <Activity className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-base font-medium">Real-time Vitals</h3>
                  <p className="text-sm text-primary-foreground/75">
                    Continuous ECG, SpO₂ and blood-pressure tracking with smart
                    alarms.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-primary-foreground/20 bg-primary-foreground/10">
                  <ShieldCheck className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-base font-medium">Sterile by Design</h3>
                  <p className="text-sm text-primary-foreground/75">
                    Single-use and autoclavable components validated to ISO
                    11135 &amp; 11137.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-primary-foreground/20 bg-primary-foreground/10">
                  <Monitor className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-base font-medium">EMR Integration</h3>
                  <p className="text-sm text-primary-foreground/75">
                    HL7 &amp; FHIR-ready devices that sync directly with your
                    records system.
                  </p>
                </div>
              </li>
            </ul>

            <div
              ref={barsRef}
              className="space-y-4 border-t border-primary-foreground/20 pt-7"
            >
              {TECH_METRICS.map((m) => (
                <div key={m.label}>
                  <div className="mb-1.5 flex justify-between text-xs text-primary-foreground/85 sm:text-sm">
                    <span>{m.label}</span>
                    <span className="font-semibold tabular-nums">
                      {m.value}%
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-md bg-primary-foreground/15">
                    <div
                      className="h-full rounded-md bg-primary-foreground transition-all duration-1000 ease-out"
                      style={{ width: barsVisible ? `${m.value}%` : "0%" }}
                    />
                  </div>
                </div>
              ))}
              <small className="block pt-1 text-xs text-primary-foreground/60">
                *Based on a 12-month evaluation across 40 partner hospitals
                (2025).
              </small>
            </div>
          </div>
        </div>
      </section>

      {/* ================= QUALITY ================= */}
      <section
        id="quality"
        className="mx-auto max-w-[1240px] px-6 py-20 lg:py-24"
      >
        <div className="mx-auto mb-12 max-w-3xl text-center">
          <div className="mb-4 inline-flex items-center gap-2.5 text-xs font-semibold tracking-widest text-primary uppercase">
            <span className="h-2 w-2 rounded-md bg-primary" />
            Quality &amp; Sterilization
          </div>
          <h2 className="text-3xl leading-[1.05] font-normal tracking-tight text-foreground sm:text-5xl">
            From factory floor to operating room,
            <br className="hidden sm:inline" /> every device is verified.
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {QUALITY_STEPS.map((step) => (
            <div
              key={step.num}
              className="group rounded-lg border border-border bg-card p-7 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-lg"
            >
              <span className="mb-14 inline-flex h-12 w-12 items-center justify-center rounded-md bg-accent text-sm font-semibold text-accent-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                {step.num}
              </span>
              <h3 className="mb-2 text-lg font-medium tracking-tight text-foreground">
                {step.title}
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ================= TESTIMONIAL ================= */}
      <section className="mx-auto max-w-[1240px] px-6 pb-20 lg:pb-24">
        <div className="grid min-h-[380px] grid-cols-1 overflow-hidden rounded-lg border border-border bg-accent text-accent-foreground lg:grid-cols-[0.9fr_1.3fr]">
          <div className="relative aspect-[16/10] min-h-[280px] lg:aspect-auto">
            <Image
              src="/images/soham/eq-ultrasound.jpg"
              alt="SonoLite portable ultrasound in use at partner hospital"
              fill
              className="object-cover"
            />
          </div>
          <div className="flex flex-col justify-center gap-6 p-8 sm:p-12 lg:p-16">
            <Image
              src="/images/soham/bow.svg"
              alt=""
              width={34}
              height={18}
              className="opacity-75"
            />
            <blockquote className="text-xl leading-snug font-normal tracking-tight sm:text-2xl lg:text-3xl">
              “We re-equipped four operating theatres with Lumera in a single
              weekend. The instruments are flawless, the monitors are intuitive,
              and their support team is there whenever we need them.”
            </blockquote>
            <div>
              <strong className="block text-base font-semibold">
                Dr. Meera Kulkarni, MS
              </strong>
              <span className="text-sm text-muted-foreground">
                Chief of Surgery, Sahyadri Multispeciality Hospital
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ================= CTA ================= */}
      <section className="mx-auto max-w-[1240px] px-5 pb-4 sm:px-6">
        <div className="relative isolate overflow-hidden rounded-lg border border-border bg-muted px-6 py-14 text-center sm:px-10 sm:py-16">
          {/* Preserved Landscape Background Image */}
          <div
            aria-hidden="true"
            className={cn("absolute inset-0 -z-20", styles.ctaBg)}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-card/82"
          />

          <div className="relative z-10 mx-auto max-w-xl">
            <div className="mb-3 inline-flex items-center gap-2.5 text-xs font-semibold tracking-widest text-primary uppercase">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-md bg-primary"
              />
              <span>Institutional Enquiries</span>
            </div>
            <h2 className="text-3xl leading-[1.08] font-normal tracking-tight text-foreground sm:text-5xl">
              Equip your hospital.
            </h2>
            <p className="mt-4 mb-8 text-sm text-muted-foreground sm:text-base">
              Request a tailored quote for bulk institutional supply and
              equipment procurement.
            </p>

            <form
              onSubmit={handleCtaSubmit}
              className="relative flex flex-col gap-2 rounded-lg border border-border bg-background p-1.5 sm:flex-row sm:rounded-md"
            >
              <input
                type="email"
                required
                value={ctaEmail}
                onChange={(e) => setCtaEmail(e.target.value)}
                placeholder="Enter your work email"
                aria-label="Work email address"
                className="min-w-0 flex-1 border-0 bg-transparent px-5 py-2.5 text-sm text-foreground outline-none placeholder:text-muted-foreground"
              />
              <Button
                type="submit"
                className="rounded-md px-6 py-2.5 font-semibold"
              >
                Request a Quote
              </Button>
              {ctaSent && (
                <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground sm:rounded-md">
                  Thank you! Our team will contact you shortly.
                </div>
              )}
            </form>
          </div>
        </div>
      </section>

      </main>

      <PublicFooter />
      <BackToTop />
    </div>
  )
}
