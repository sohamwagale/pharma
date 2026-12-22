"use client"

import Image from "next/image"
import Link from "next/link"
import { useMutation, useQuery } from "convex/react"
import {
  BookOpen,
  Copy,
  Download,
  File,
  FilePlus2,
  FileText,
  Trash2,
} from "lucide-react"
import { toast } from "sonner"
import { api } from "@/convex/_generated/api"
import type { Id } from "@/convex/_generated/dataModel"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
import { ScrollReveal } from "@/components/shared/scroll-reveal"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useSession } from "@/lib/auth-client"
import { useAdminStore } from "@/lib/store/admin-store"
import { useQuoteCart } from "@/lib/store/quote-cart-store"

export function CataloguesView() {
  const { catalogues, incrementCatalogueDownload } = useAdminStore()
  const { totalItems } = useQuoteCart()
  const { data: session } = useSession()
  const isAuthenticated = session?.user != null

  const myCustomCatalogues = useQuery(
    api.customCatalogues.listMine,
    isAuthenticated ? {} : "skip"
  )
  const removeCustomCatalogue = useMutation(api.customCatalogues.remove)
  const published = catalogues.filter((c) => c.status === "Published")

  function handleDownload(
    id: string,
    title: string,
    size: string,
    fileUrl?: string
  ) {
    incrementCatalogueDownload(id)
    if (fileUrl) {
      window.open(fileUrl, "_blank", "noopener,noreferrer")
      toast.success(`Opening ${title} (${size} PDF)`)
    } else {
      toast.info(`${title} (${size})`, {
        description:
          "No PDF binary uploaded yet. Upload the PDF in Admin → Catalogues to enable direct download.",
      })
    }
  }

  return (
    <>
      <section className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex flex-col gap-2">
          <PageBreadcrumb
            items={[{ label: "Home", href: "/" }, { label: "PDF Catalogues" }]}
          />
          <h1 className="text-2xl font-semibold text-foreground sm:text-3xl">
            Technical PDF Catalogues
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Download complete institutional product matrices, sterilization
            compliance sheets, and packaging specifications for tender
            preparation.
          </p>
        </div>
        <Link
          href="/catalogues/builder"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <FilePlus2 className="size-4" aria-hidden="true" />
          <span>
            Build Custom PDF{totalItems > 0 ? ` (${totalItems})` : ""}
          </span>
        </Link>
      </section>

      {isAuthenticated &&
        myCustomCatalogues &&
        myCustomCatalogues.length > 0 && (
          <section className="space-y-4 rounded-lg border border-border bg-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
              <h2 className="text-lg font-semibold text-foreground">
                My Custom Catalogues ({myCustomCatalogues.length})
              </h2>
              <Link
                href="/catalogues/builder"
                className="text-xs font-semibold text-primary hover:underline"
              >
                + New Custom PDF
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {myCustomCatalogues.map((cc) => (
                <div
                  key={cc._id}
                  className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-muted/30 p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-primary">
                        {cc.referenceCode}
                      </span>
                      <Badge variant="outline">
                        {cc.itemsSnapshot.length} SKUs
                      </Badge>
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-foreground">
                      {cc.title}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Prepared for {cc.preparedFor}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 border-t border-border pt-2">
                    {cc.fileUrl && (
                      <a
                        href={cc.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-7 items-center gap-1 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                      >
                        <Download className="size-3" aria-hidden="true" />
                        PDF
                      </a>
                    )}
                    {cc.isPublicShare && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const shareUrl = `${window.location.origin}/catalogues/shared/${cc.shareToken}`
                          void navigator.clipboard.writeText(shareUrl)
                          toast.success("Share link copied")
                        }}
                        className="h-7 gap-1 rounded-md text-xs"
                      >
                        <Copy className="size-3" aria-hidden="true" />
                        Share
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${cc.title}`}
                      onClick={() => {
                        void removeCustomCatalogue({
                          id: cc._id as Id<"customCatalogues">,
                        })
                        toast.success("Deleted custom catalogue")
                      }}
                      className="ml-auto h-7 w-7 rounded-md text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

      <section
        aria-label="Downloadable PDF Catalogues"
        className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 lg:grid-cols-3"
      >
        {published.map((cat, idx) => (
          <ScrollReveal
            key={cat.id}
            delayMs={Math.min(idx % 3, 2) * 55}
            className="h-full"
          >
            <article className="flex h-full flex-col justify-between gap-4 rounded-md border border-border bg-card p-4 shadow-sm transition-shadow hover:shadow-md">
              <div className="space-y-4">
                <div className="relative aspect-[4/3] overflow-hidden rounded-md border border-border/50 bg-muted">
                  <Image
                    src={cat.previewImage}
                    alt={`${cat.title} Preview`}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover dark:brightness-95"
                  />
                  <span className="absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 rounded-sm border border-border/60 bg-card/85 px-2.5 py-1 text-[11px] font-semibold tracking-wider text-foreground uppercase backdrop-blur-sm">
                    <FileText className="size-3.5" aria-hidden="true" />
                    <span>Document</span>
                  </span>
                </div>

                <div className="flex flex-col gap-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-sm border border-primary/20 bg-accent/70 px-2.5 py-1 text-xs font-medium text-accent-foreground">
                      <BookOpen
                        className="size-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{cat.categoryScope}</span>
                    </span>

                    <div className="inline-flex items-center gap-2 text-xs text-muted-foreground tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <FileText className="size-3.5" aria-hidden="true" />
                        {cat.pageCount} Pages
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <File className="size-3.5" aria-hidden="true" />
                        {cat.fileSize}
                      </span>
                    </div>
                  </div>

                  <h2 className="text-lg leading-snug font-semibold tracking-tight text-foreground">
                    {cat.title}
                  </h2>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {cat.description}
                  </p>
                </div>
              </div>

              <Button
                type="button"
                onClick={() =>
                  handleDownload(cat.id, cat.title, cat.fileSize, cat.fileUrl)
                }
                className="h-10 w-full gap-2 rounded-md font-semibold"
              >
                <Download className="size-4" aria-hidden="true" />
                <span>Download PDF ({cat.fileSize})</span>
              </Button>
            </article>
          </ScrollReveal>
        ))}
      </section>

      <section className="flex flex-col justify-between gap-5 rounded-lg border border-border bg-card p-6 sm:p-8 md:flex-row md:items-center">
        <div>
          <h2 className="text-xl font-semibold text-foreground sm:text-2xl">
            Need Custom Tender Pricing?
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Reference any catalogue SKU in your quotation enquiry for
            institutional volume pricing.
          </p>
        </div>
        <Link
          href="/request-quote"
          className="inline-flex shrink-0 items-center justify-center rounded-md bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Request a Quote
        </Link>
      </section>
    </>
  )
}
