"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useMutation, useQuery } from "convex/react"
import {
  Check,
  Copy,
  Download,
  FileText,
  Save,
  Share2,
} from "lucide-react"
import { toast } from "sonner"
import { api } from "@/convex/_generated/api"
import type { Id } from "@/convex/_generated/dataModel"
import type {
  CatalogueItemInput,
  CustomCatalogueOptions,
} from "@/components/catalogues/custom-catalogue-pdf"
import { PublicShell } from "@/components/layout/public-shell"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useSession } from "@/lib/auth-client"
import { useAdminStore } from "@/lib/store/admin-store"
import { useQuoteCart } from "@/lib/store/quote-cart-store"

function CatalogueBuilderContent() {
  const searchParams = useSearchParams()
  const enquiryParam = searchParams.get("enquiry")
  const { data: session } = useSession()
  const isAuthenticated = session?.user != null

  const { products, siteContent } = useAdminStore()
  const { items: cartItems } = useQuoteCart()

  const publicSettings = useQuery(api.settings.getPublic)
  const myQuotes = useQuery(
    api.enquiries.listMine,
    isAuthenticated && enquiryParam ? {} : "skip"
  )
  const myProfile = useQuery(
    api.auth.getMyProfile,
    isAuthenticated ? {} : "skip"
  )

  const createCustomCatalogue = useMutation(api.customCatalogues.create)
  const generateUploadUrl = useMutation(api.files.generateAvatarUploadUrl)

  const matchedEnquiry = React.useMemo(
    () =>
      enquiryParam && myQuotes
        ? myQuotes.find((q) => q._id === enquiryParam)
        : undefined,
    [enquiryParam, myQuotes]
  )

  const resolvedItems = React.useMemo<CatalogueItemInput[]>(() => {
    const source = matchedEnquiry
      ? matchedEnquiry.lineItems.map((li) => {
          const numeric = li.quantity.replace(/[^0-9]/g, "") || "1"
          const unitPart =
            li.quantity.replace(/[0-9,\s]+/g, "").trim() || "Cases"
          return {
            sku: li.sku,
            productName: li.productName,
            variantLabel: undefined,
            categoryName: "Medical Equipment",
            quantity: numeric,
            unit: unitPart.charAt(0).toUpperCase() + unitPart.slice(1),
          }
        })
      : cartItems

    return source.map((item) => {
      const prod = products.find(
        (p) =>
          p.sku === item.sku || p.variants.some((v) => v.sku === item.sku)
      )
      return {
        ...item,
        categoryName: prod?.categoryName ?? item.categoryName ?? "General",
        product: prod,
      }
    })
  }, [matchedEnquiry, cartItems, products])

  const defaultTitle = matchedEnquiry
    ? `${matchedEnquiry.institutionName} — Quote ${matchedEnquiry.referenceCode}`
    : myProfile && "organization" in myProfile && myProfile.organization
      ? `${myProfile.organization} — Custom Procurement Catalogue`
      : "Custom Institutional Equipment Catalogue"

  const [titleDraft, setTitleDraft] = React.useState<string | null>(null)
  const [preparedForDraft, setPreparedForDraft] = React.useState<string | null>(
    null
  )
  const title = titleDraft ?? defaultTitle
  const preparedFor =
    preparedForDraft ??
    matchedEnquiry?.institutionName ??
    (myProfile && "organization" in myProfile && myProfile.organization
      ? myProfile.organization
      : session?.user?.name || "")

  const [options, setOptions] = React.useState<CustomCatalogueOptions>({
    groupByCategory: true,
    includeCover: true,
    includeSummaryTable: true,
    includeImages: true,
    includeFullSpecs: true,
    includeApplications: true,
    includeQuantities: true,
    includeApprovalPage: true,
    pageSize: "A4",
    note: "",
  })
  const [isPublicShare, setIsPublicShare] = React.useState(true)
  const [isGenerating, setIsGenerating] = React.useState(false)
  const [isSaving, setIsSaving] = React.useState(false)
  const [savedShareUrl, setSavedShareUrl] = React.useState<string | null>(null)
  const [copied, setCopied] = React.useState(false)

  const brandName = publicSettings?.brandName ?? "Lumera Medical"
  const legalName = publicSettings?.legalName ?? "Lumera Medical Pvt. Ltd."
  const tendersEmail =
    publicSettings?.tendersEmail ?? siteContent.contactEmail
  const hotline = publicSettings?.hotline ?? siteContent.procurementHotline
  const headquartersAddress =
    publicSettings?.headquartersAddress ?? siteContent.headquartersAddress
  const isoCertNumber =
    publicSettings?.isoCertNumber ?? "ISO 13485:2016 Certified"

  async function buildBlob(refCode: string) {
    const { generateCustomCataloguePdfBlob } = await import(
      "@/components/catalogues/custom-catalogue-pdf"
    )
    const siteUrl =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://lumera-medical.com"
    const preparedDate = new Date().toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    })
    return generateCustomCataloguePdfBlob({
      title: title.trim() || "Custom Equipment Catalogue",
      referenceCode: refCode,
      preparedFor: preparedFor.trim() || "Institutional Procurement Team",
      preparedDate,
      brandName,
      legalName,
      tendersEmail,
      hotline,
      headquartersAddress,
      isoCertNumber,
      siteUrl,
      options,
      items: resolvedItems,
    })
  }

  async function handleDownload() {
    if (resolvedItems.length === 0) {
      toast.error("Add at least one SKU to your Quote List first.")
      return
    }
    setIsGenerating(true)
    try {
      const refCode = matchedEnquiry?.referenceCode ?? `CAT-DRAFT`
      const blob = await buildBlob(refCode)
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `${title.trim().replace(/[^a-zA-Z0-9]+/g, "-").slice(0, 48) || "lumera-catalogue"}.pdf`
      a.click()
      URL.revokeObjectURL(url)
      toast.success("Custom PDF catalogue downloaded")
    } catch (err) {
      toast.error("PDF generation failed", {
        description: err instanceof Error ? err.message : "Please retry.",
      })
    } finally {
      setIsGenerating(false)
    }
  }

  async function handleSaveAndShare() {
    if (!isAuthenticated) {
      toast.error("Sign in to save & share custom catalogues.")
      return
    }
    if (resolvedItems.length === 0) {
      toast.error("Add at least one SKU to your Quote List first.")
      return
    }
    setIsSaving(true)
    try {
      const blob = await buildBlob(
        matchedEnquiry?.referenceCode ?? `CAT-${new Date().getFullYear()}`
      )
      let storageId: Id<"_storage"> | undefined
      if (process.env.NEXT_PUBLIC_CONVEX_URL) {
        const postUrl = await generateUploadUrl({})
        const res = await fetch(postUrl, {
          method: "POST",
          headers: { "Content-Type": "application/pdf" },
          body: blob,
        })
        if (!res.ok) throw new Error("Failed to upload PDF to storage.")
        const json = (await res.json()) as { storageId: string }
        storageId = json.storageId as Id<"_storage">
      }

      const saved = await createCustomCatalogue({
        title: title.trim() || "Custom Equipment Catalogue",
        preparedFor: preparedFor.trim() || "Institutional Procurement Team",
        enquiryId: matchedEnquiry?._id,
        isPublicShare,
        options,
        itemsSnapshot: resolvedItems.map((i) => ({
          sku: i.sku,
          productName: i.productName,
          variantLabel: i.variantLabel,
          categoryName: i.categoryName,
          quantity: i.quantity,
          unit: i.unit,
        })),
        storageId,
        fileSizeBytes: blob.size,
      })

      const shareUrl = `${window.location.origin}/catalogues/shared/${saved.shareToken}`
      setSavedShareUrl(shareUrl)
      toast.success(`Saved ${saved.referenceCode}`, {
        description: "PDF stored securely in Convex File Storage.",
      })
    } catch (err) {
      toast.error("Failed to save catalogue", {
        description: err instanceof Error ? err.message : "Please retry.",
      })
    } finally {
      setIsSaving(false)
    }
  }

  function handleCopyLink() {
    if (!savedShareUrl) return
    void navigator.clipboard.writeText(savedShareUrl)
    setCopied(true)
    toast.success("Share link copied to clipboard")
    setTimeout(() => setCopied(false), 1800)
  }

  function toggleOpt<K extends keyof CustomCatalogueOptions>(
    key: K,
    val: CustomCatalogueOptions[K]
  ) {
    setOptions((prev) => ({ ...prev, [key]: val }))
  }

  return (
    <div className="space-y-6">
      <PageBreadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: "Catalogues", href: "/catalogues" },
          { label: "Custom PDF Builder" },
        ]}
      />

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-semibold text-2xl sm:text-3xl text-foreground">
            Custom Catalogue PDF Builder
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Auto-generate a print-ready specification PDF from your saved Quote
            List ({resolvedItems.length} SKU
            {resolvedItems.length === 1 ? "" : "s"}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            disabled={isSaving || resolvedItems.length === 0}
            onClick={() => void handleSaveAndShare()}
            className="rounded-md gap-1.5"
          >
            <Save className="size-4" aria-hidden="true" />
            <span>{isSaving ? "Saving..." : "Save & Share"}</span>
          </Button>
          <Button
            type="button"
            disabled={isGenerating || resolvedItems.length === 0}
            onClick={() => void handleDownload()}
            className="rounded-md gap-1.5 px-6 font-semibold"
          >
            <Download className="size-4" aria-hidden="true" />
            <span>{isGenerating ? "Generating..." : "Download PDF"}</span>
          </Button>
        </div>
      </div>

      {savedShareUrl && (
        <div
          role="status"
          className="p-4 rounded-md bg-accent text-accent-foreground border border-border flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 text-sm min-w-0">
            <Share2 className="size-4 shrink-0" aria-hidden="true" />
            <span className="truncate font-mono text-xs">{savedShareUrl}</span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={handleCopyLink}
            className="rounded-md gap-1.5 shrink-0"
          >
            {copied ? (
              <Check className="size-3.5" aria-hidden="true" />
            ) : (
              <Copy className="size-3.5" aria-hidden="true" />
            )}
            <span>{copied ? "Copied" : "Copy Link"}</span>
          </Button>
        </div>
      )}

      {resolvedItems.length === 0 ? (
        <div className="bg-card border border-border rounded-md p-12 text-center space-y-4">
          <FileText
            className="size-10 text-muted-foreground mx-auto"
            aria-hidden="true"
          />
          <div>
            <p className="font-semibold text-base text-foreground">
              Your Quote List is empty
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              Add equipment SKUs to your Quote List first to generate a custom
              PDF catalogue.
            </p>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center justify-center px-6 py-2.5 rounded-md bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90"
          >
            Browse Equipment
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: Builder Controls */}
          <section className="lg:col-span-5 bg-card border border-border rounded-md p-5 sm:p-6 space-y-5">
            <h2 className="font-semibold text-base text-foreground border-b border-border pb-3">
              Catalogue Options
            </h2>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="cb-title">Catalogue Title</Label>
                <Input
                  id="cb-title"
                  value={title}
                  onChange={(e) => setTitleDraft(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cb-for">Prepared For</Label>
                <Input
                  id="cb-for"
                  value={preparedFor}
                  onChange={(e) => setPreparedForDraft(e.target.value)}
                  placeholder="Hospital / Institution Name"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cb-page">Page Size</Label>
                <Select
                  value={options.pageSize}
                  onValueChange={(v) =>
                    v && toggleOpt("pageSize", v as "A4" | "LETTER")
                  }
                >
                  <SelectTrigger id="cb-page" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="A4">A4 (International)</SelectItem>
                    <SelectItem value="LETTER">US Letter</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cb-note">Cover Note (Optional)</Label>
                <Textarea
                  id="cb-note"
                  rows={2}
                  value={options.note ?? ""}
                  onChange={(e) => toggleOpt("note", e.target.value)}
                  placeholder="e.g. Prepared for Q1 2027 tender committee review."
                />
              </div>
            </div>

            <div className="pt-3 border-t border-border space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Sections &amp; Layout
              </p>
              {(
                [
                  ["groupByCategory", "Group SKUs by category"],
                  ["includeCover", "Include cover page"],
                  ["includeSummaryTable", "Include order summary table"],
                  ["includeImages", "Include product photos"],
                  ["includeFullSpecs", "Include full technical specs"],
                  ["includeApplications", "Include clinical applications"],
                  ["includeQuantities", "Show requested quantities"],
                  ["includeApprovalPage", "Include sign-off approval page"],
                ] as const
              ).map(([key, label]) => (
                <Label
                  key={key}
                  className="flex items-center gap-2.5 text-sm font-normal cursor-pointer"
                >
                  <Checkbox
                    checked={Boolean(options[key])}
                    onCheckedChange={(c) => toggleOpt(key, Boolean(c))}
                  />
                  <span>{label}</span>
                </Label>
              ))}
              <Label className="flex items-center gap-2.5 text-sm font-normal cursor-pointer pt-2 border-t border-border">
                <Checkbox
                  checked={isPublicShare}
                  onCheckedChange={(c) => setIsPublicShare(Boolean(c))}
                />
                <span>Allow sharing via read-only link</span>
              </Label>
            </div>
          </section>

          {/* RIGHT: Live Preview */}
          <section className="lg:col-span-7 bg-muted/40 border border-border rounded-md p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-sm text-foreground">
                Live Document Preview ({options.pageSize})
              </h2>
              <Badge variant="outline">
                {resolvedItems.length} SKU
                {resolvedItems.length === 1 ? "" : "s"}
              </Badge>
            </div>

            <div className="bg-white text-slate-900 rounded-sm border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
              {options.includeCover && (
                <div className="border-b-2 border-slate-900 pb-5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold tracking-widest uppercase text-slate-500">
                    <span>{brandName}</span>
                    <span className="font-mono text-slate-700">
                      {matchedEnquiry?.referenceCode ?? "CAT-PREVIEW"}
                    </span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
                    {title}
                  </h3>
                  <p className="text-xs text-slate-600">
                    Prepared for{" "}
                    <strong>
                      {preparedFor || "Institutional Procurement Team"}
                    </strong>{" "}
                    · {isoCertNumber}
                  </p>
                  {options.note && (
                    <p className="text-xs bg-teal-50 text-teal-900 border-l-2 border-teal-700 p-2.5 mt-2">
                      {options.note}
                    </p>
                  )}
                </div>
              )}

              {options.includeSummaryTable && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wide text-slate-700">
                    Order Summary Matrix
                  </h4>
                  <div className="border border-slate-200 rounded overflow-hidden text-xs">
                    <div className="bg-slate-900 text-white grid grid-cols-12 px-3 py-1.5 font-semibold">
                      <span className="col-span-3">SKU</span>
                      <span className="col-span-5">Product</span>
                      <span className="col-span-2">Category</span>
                      {options.includeQuantities && (
                        <span className="col-span-2 text-right">Qty</span>
                      )}
                    </div>
                    {resolvedItems.map((item) => (
                      <div
                        key={item.sku}
                        className="grid grid-cols-12 px-3 py-1.5 border-t border-slate-100 items-center"
                      >
                        <span className="col-span-3 font-mono text-teal-700 font-semibold">
                          {item.sku}
                        </span>
                        <span className="col-span-5 font-medium truncate">
                          {item.productName}
                        </span>
                        <span className="col-span-2 text-slate-500 truncate">
                          {item.categoryName}
                        </span>
                        {options.includeQuantities && (
                          <span className="col-span-2 text-right font-semibold tabular-nums">
                            {item.quantity} {item.unit}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wide text-slate-700">
                  Included Spec Sheets (
                  {options.groupByCategory ? "Grouped by Category" : "Flat Order"}
                  )
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {resolvedItems.map((item) => (
                    <div
                      key={`prev-${item.sku}`}
                      className="p-3 rounded border border-slate-200 bg-slate-50 text-xs space-y-1"
                    >
                      <span className="font-mono text-teal-700 font-semibold block">
                        {item.sku}
                      </span>
                      <span className="font-bold text-slate-900 block truncate">
                        {item.productName}
                      </span>
                      <span className="text-slate-500 block">
                        {item.product?.complianceBadge ?? "ISO 13485"} ·{" "}
                        {item.product?.moq ?? "MOQ"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {options.includeApprovalPage && (
                <div className="border-t border-slate-200 pt-4 text-[11px] text-slate-500">
                  Includes final <strong>Quality Assurance &amp; Internal Sign-Off</strong> page for hospital committee approval.
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  )
}

export default function CatalogueBuilderPage() {
  return (
    <PublicShell>
      <React.Suspense
        fallback={
          <div className="p-10 text-center text-sm text-muted-foreground">
            Loading catalogue builder...
          </div>
        }
      >
        <CatalogueBuilderContent />
      </React.Suspense>
    </PublicShell>
  )
}
