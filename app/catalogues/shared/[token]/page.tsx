"use client"

import Link from "next/link"
import { useParams } from "next/navigation"
import { useQuery } from "convex/react"
import { ArrowLeft, Download, FileText } from "lucide-react"
import { api } from "@/convex/_generated/api"
import { PublicShell } from "@/components/layout/public-shell"
import { Badge } from "@/components/ui/badge"

export default function SharedCataloguePage() {
  const params = useParams<{ token: string }>()
  const doc = useQuery(api.customCatalogues.getByShareToken, {
    token: params.token,
  })

  return (
    <PublicShell>
      {doc === undefined ? (
        <div className="bg-card border border-border rounded-md p-12 text-center text-sm text-muted-foreground">
          Loading shared catalogue...
        </div>
      ) : doc === null ? (
        <div className="bg-card border border-border rounded-md p-12 text-center space-y-4">
          <FileText
            className="size-10 text-muted-foreground mx-auto"
            aria-hidden="true"
          />
          <h1 className="text-xl font-semibold text-foreground">
            Catalogue Unavailable
          </h1>
          <p className="text-sm text-muted-foreground">
            This share link is invalid or sharing has been disabled by the owner.
          </p>
          <Link
            href="/catalogues"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>View Public Catalogues</span>
          </Link>
        </div>
      ) : (
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="bg-card border border-border rounded-md p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="secondary" className="font-mono">
                  {doc.referenceCode}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  Issued{" "}
                  {new Date(doc.createdAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
              </div>
              <h1 className="text-2xl font-semibold text-foreground">
                {doc.title}
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                Prepared for {doc.preparedFor} · {doc.itemsSnapshot.length} SKUs
              </p>
            </div>
            {doc.fileUrl && (
              <a
                href={doc.fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 shrink-0"
              >
                <Download className="size-4" aria-hidden="true" />
                <span>Download PDF</span>
              </a>
            )}
          </div>

          <section className="bg-card border border-border rounded-md overflow-hidden">
            <div className="px-6 py-4 border-b border-border">
              <h2 className="font-semibold text-base text-foreground">
                Included Equipment &amp; SKUs
              </h2>
            </div>
            <div className="divide-y divide-border">
              {doc.itemsSnapshot.map((item, idx) => (
                <div
                  key={`${item.sku}-${idx}`}
                  className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 text-sm"
                >
                  <div>
                    <span className="font-mono text-xs text-primary mr-2">
                      {item.sku}
                    </span>
                    <span className="font-semibold text-foreground">
                      {item.productName}
                    </span>
                    <span className="text-xs text-muted-foreground ml-2">
                      {item.categoryName}
                    </span>
                  </div>
                  <span className="font-semibold tabular-nums text-xs">
                    {item.quantity} {item.unit}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </PublicShell>
  )
}
