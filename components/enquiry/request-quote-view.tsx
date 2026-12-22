"use client"

import * as React from "react"
import { useSearchParams } from "next/navigation"
import { useQuery } from "convex/react"
import Link from "next/link"
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileDown,
  Mail,
  Plus,
  Printer,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react"
import { toast } from "sonner"
import { api } from "@/convex/_generated/api"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
import { Button } from "@/components/ui/button"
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
import { useAdminStore } from "@/lib/store/admin-store"
import { useQuoteCart } from "@/lib/store/quote-cart-store"

const INSTITUTION_TYPES = [
  "Hospital / Medical Center",
  "Pharmaceutical Manufacturer",
  "Clinic / Nursing Home",
  "Medical Equipment Distributor",
]

const UNITS = ["Boxes", "Cases", "Packs", "Units", "Pallets"]

interface RfqLineItem {
  id: string
  sku: string
  productName: string
  quantity: string
  unit: string
}

export function RequestQuoteView() {
  const searchParams = useSearchParams()
  const {
    products,
    siteContent,
    submitEnquiry,
    isAuthenticated,
    isConvexConnected,
  } = useAdminStore()
  const { items: cartItems, clearCart } = useQuoteCart()
  const preselectedSku = searchParams.get("product") || ""

  const myProfile = useQuery(
    api.auth.getMyProfile,
    isConvexConnected && isAuthenticated ? {} : "skip"
  )
  const savedAddresses = useQuery(
    api.addresses.listMine,
    isConvexConnected && isAuthenticated ? {} : "skip"
  )
  const defaultAddress = React.useMemo(
    () =>
      savedAddresses?.find((a) => a.isDefault) ?? savedAddresses?.[0] ?? null,
    [savedAddresses]
  )

  const profileOrg =
    myProfile && "organization" in myProfile ? myProfile.organization ?? "" : ""
  const profileInstType =
    myProfile && "institutionType" in myProfile && myProfile.institutionType
      ? myProfile.institutionType
      : INSTITUTION_TYPES[0]
  const profileName = myProfile?.name ?? ""
  const profileRole =
    myProfile && "jobTitle" in myProfile && myProfile.jobTitle
      ? myProfile.jobTitle
      : myProfile && "department" in myProfile && myProfile.department
        ? myProfile.department
        : "Procurement Lead"
  const profileEmail = myProfile?.email ?? ""
  const profilePhone =
    myProfile && "phone" in myProfile ? myProfile.phone ?? "" : ""
  const profileTaxId =
    myProfile && "taxId" in myProfile ? myProfile.taxId ?? "" : ""
  const profileCcEmail =
    myProfile && "ccEmail" in myProfile ? myProfile.ccEmail ?? "" : ""
  const profilePoPrefix =
    myProfile && "defaultPoPrefix" in myProfile
      ? myProfile.defaultPoPrefix ?? ""
      : ""
  const profileDefaultUnit =
    myProfile && "defaultUnit" in myProfile && myProfile.defaultUnit
      ? myProfile.defaultUnit
      : "Boxes"
  const profileDeliveryRegion = defaultAddress
    ? [defaultAddress.label, defaultAddress.address, defaultAddress.region]
        .filter(Boolean)
        .join(" · ")
    : ""

  const activeProducts = React.useMemo(
    () => products.filter((p) => p.status === "Active"),
    [products]
  )

  const [companyNameDraft, setCompanyName] = React.useState<string | null>(null)
  const [institutionTypeDraft, setInstitutionType] = React.useState<
    string | null
  >(null)
  const [contactPersonDraft, setContactPerson] = React.useState<string | null>(
    null
  )
  const [contactRoleDraft, setContactRole] = React.useState<string | null>(null)
  const [emailDraft, setEmail] = React.useState<string | null>(null)
  const [phoneDraft, setPhone] = React.useState<string | null>(null)
  const [deliveryRegionDraft, setDeliveryRegion] = React.useState<
    string | null
  >(null)
  const [targetDelivery, setTargetDelivery] = React.useState("")
  const [poReferenceDraft, setPoReference] = React.useState<string | null>(null)
  const [notes, setNotes] = React.useState("")

  const companyName = companyNameDraft ?? profileOrg
  const institutionType = institutionTypeDraft ?? profileInstType
  const contactPerson = contactPersonDraft ?? profileName
  const contactRole = contactRoleDraft ?? profileRole
  const email = emailDraft ?? profileEmail
  const phone = phoneDraft ?? profilePhone
  const deliveryRegion = deliveryRegionDraft ?? profileDeliveryRegion
  const poReference = poReferenceDraft ?? profilePoPrefix
  const hasProfileAutoFill = Boolean(
    profileOrg || profileName || profileEmail || profilePhone || defaultAddress
  )
  const [hasError, setHasError] = React.useState(false)
  const [submittedSummary, setSubmittedSummary] = React.useState<{
    referenceCode: string
    institutionName: string
    lineItems: Array<{ sku: string; productName: string; quantity: string }>
  } | null>(null)

  const [extraLines, setExtraLines] = React.useState<RfqLineItem[]>([])
  const [initialized, setInitialized] = React.useState(false)

  const lineItems = React.useMemo<RfqLineItem[]>(() => {
    if (extraLines.length > 0 || initialized) return extraLines
    if (cartItems.length > 0) {
      return cartItems.map((c) => ({
        id: `cart-${c.sku}`,
        sku: c.sku,
        productName: c.productName,
        quantity: c.quantity,
        unit: c.unit,
      }))
    }
    const matched =
      activeProducts.find(
        (p) =>
          p.sku === preselectedSku ||
          p.variants.some((v) => v.sku === preselectedSku)
      ) ?? activeProducts[0]
    if (!matched) return []
    return [
      {
        id: `init-${matched.sku}`,
        sku: preselectedSku || matched.sku,
        productName: matched.name,
        quantity: "100",
        unit: profileDefaultUnit,
      },
    ]
  }, [
    extraLines,
    initialized,
    cartItems,
    activeProducts,
    preselectedSku,
    profileDefaultUnit,
  ])

  function ensureMutable(): RfqLineItem[] {
    if (!initialized) {
      setInitialized(true)
      setExtraLines(lineItems)
      return lineItems
    }
    return extraLines
  }

  function addLineItem() {
    const base = ensureMutable()
    const nextProd = activeProducts[0]
    if (!nextProd) return
    setExtraLines([
      ...base,
      {
        id: `line-${Date.now()}`,
        sku: nextProd.sku,
        productName: nextProd.name,
        quantity: "50",
        unit: "Boxes",
      },
    ])
  }

  function updateLine(id: string, patch: Partial<RfqLineItem>) {
    const base = ensureMutable()
    setExtraLines(
      base.map((item) => (item.id === id ? { ...item, ...patch } : item))
    )
  }

  function downloadCsvTemplate() {
    const template =
      "sku,quantity,unit\nMV-SYR-005,100,Boxes\nMV-CSS-104,50,Packs\n"
    const blob = new Blob([template], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = "lumera-rfq-template.csv"
    link.click()
    URL.revokeObjectURL(url)
  }

  function handleCsvUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result ?? "")
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
      const dataLines = lines[0]?.toLowerCase().includes("sku")
        ? lines.slice(1)
        : lines
      const parsed: RfqLineItem[] = []
      const unknownSkus: string[] = []
      dataLines.forEach((row, idx) => {
        const [rawSku, rawQty, rawUnit] = row.split(",").map((c) => c.trim())
        if (!rawSku) return
        const skuUpper = rawSku.toUpperCase()
        const match = activeProducts.find(
          (p) =>
            p.sku.toUpperCase() === skuUpper ||
            p.variants.some((v) => v.sku.toUpperCase() === skuUpper)
        )
        if (!match) {
          unknownSkus.push(skuUpper)
          return
        }
        parsed.push({
          id: `csv-${Date.now()}-${idx}`,
          sku: skuUpper,
          productName: match.name,
          quantity: String(Math.max(1, Number(rawQty) || 1)),
          unit:
            UNITS.find(
              (u) => u.toLowerCase() === (rawUnit ?? "").toLowerCase()
            ) ?? "Boxes",
        })
      })
      if (parsed.length > 0) {
        setInitialized(true)
        setExtraLines(parsed)
        toast.success(`Imported ${parsed.length} SKU row(s) from CSV`, {
          description:
            unknownSkus.length > 0
              ? `Skipped unknown SKU(s): ${unknownSkus.join(", ")}`
              : "All SKUs matched the live catalogue.",
        })
      } else {
        toast.error("No valid SKUs found in CSV", {
          description:
            unknownSkus.length > 0
              ? `Unknown SKUs: ${unknownSkus.join(", ")}`
              : "Use columns: sku,quantity,unit",
        })
      }
    }
    reader.readAsText(file)
    e.target.value = ""
  }

  function removeLine(id: string) {
    const base = ensureMutable()
    setExtraLines(base.filter((item) => item.id !== id))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (
      !companyName.trim() ||
      !contactPerson.trim() ||
      !email.includes("@") ||
      !phone.trim() ||
      lineItems.length === 0 ||
      lineItems.some(
        (item) => !item.quantity.trim() || Number(item.quantity) < 1
      )
    ) {
      setHasError(true)
      setSubmittedSummary(null)
      return
    }

    setHasError(false)
    const primaryProd =
      activeProducts.find(
        (p) =>
          p.sku === lineItems[0].sku ||
          p.variants.some((v) => v.sku === lineItems[0].sku)
      ) ?? activeProducts[0]

    const formattedItems = lineItems.map((item) => ({
      sku: item.sku,
      productName: item.productName,
      quantity: `${item.quantity.trim()} ${item.unit.toLowerCase()}`,
    }))

    const noteParts = [notes.trim()]
    if (poReference.trim()) {
      noteParts.unshift(`PO/Cost Center: ${poReference.trim()}`)
    }
    if (profileTaxId.trim()) {
      noteParts.push(`Tax/License ID: ${profileTaxId.trim()}`)
    }
    if (profileCcEmail.trim()) {
      noteParts.push(`CC: ${profileCcEmail.trim()}`)
    }
    if (defaultAddress?.dockNotes) {
      noteParts.push(`Dock Note: ${defaultAddress.dockNotes}`)
    }

    try {
      const created = await submitEnquiry({
        institutionName: companyName.trim(),
        institutionType,
        contactPerson: contactPerson.trim(),
        contactRole: contactRole.trim() || "Procurement Lead",
        email: email.trim(),
        phone: phone.trim(),
        deliveryRegion: deliveryRegion.trim() || "Institutional Receiving Dock",
        targetDelivery: targetDelivery.trim() || "Standard Schedule",
        primaryCategory: primaryProd?.categoryName ?? "Medical Equipment",
        estimatedVolume:
          formattedItems.length === 1
            ? formattedItems[0].quantity
            : `${formattedItems.length} SKUs`,
        notes:
          noteParts.filter(Boolean).join(" · ") || "Bulk quotation request.",
        lineItems: formattedItems,
      })

      setSubmittedSummary({
        referenceCode: created.referenceCode,
        institutionName: companyName.trim(),
        lineItems: formattedItems,
      })
      clearCart()
      toast.success(`Enquiry ${created.referenceCode} Submitted`, {
        description: "Formal quotation SLA is 48 business hours.",
      })
    } catch (err) {
      toast.error("Failed to submit enquiry", {
        description:
          err instanceof Error ? err.message : "Please check fields and retry.",
      })
    }
  }

  return (
    <>
      <PageBreadcrumb
        items={[{ label: "Home", href: "/" }, { label: "Request a Quote" }]}
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left: Procurement Enquiry Form */}
        <section className="flex flex-col gap-6 rounded-lg border border-border bg-card p-6 sm:p-8 lg:col-span-8">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 text-xs font-semibold tracking-widest text-primary uppercase">
              <span className="h-2 w-2 rounded-md bg-primary" />
              Bulk Procurement
            </div>
            <h1 className="mb-1.5 text-3xl font-normal tracking-tight text-foreground sm:text-4xl">
              Submit Bulk Purchase &amp; Quotation Enquiry
            </h1>
            <p className="text-sm text-muted-foreground">
              Add one or more SKUs and specify your delivery dock and target
              schedule. Our desk replies with formal pricing within 48 business
              hours.
            </p>
            {hasProfileAutoFill && (
              <div className="mt-3 inline-flex flex-wrap items-center gap-2 rounded-md border border-border bg-accent/60 px-3 py-1.5 text-xs text-accent-foreground">
                <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
                <span>
                  Organization details auto-filled from your profile
                  {profileOrg ? ` (${profileOrg})` : ""}.
                </span>
                <Link
                  href="/settings"
                  className="font-semibold underline underline-offset-2"
                >
                  Edit in Settings
                </Link>
              </div>
            )}
          </div>

          {submittedSummary && (
            <div
              role="status"
              className="space-y-3 rounded-lg border border-border bg-accent p-5 text-accent-foreground"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <CheckCircle2
                    className="mt-0.5 size-5 shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-semibold">
                      Enquiry #{submittedSummary.referenceCode} Submitted
                    </p>
                    <p className="mt-0.5 text-xs">
                      Assigned to a procurement specialist for{" "}
                      {submittedSummary.institutionName}.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0 print:hidden">
                  <Link
                    href="/catalogues/builder"
                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
                  >
                    <FileDown className="size-3.5" aria-hidden="true" />
                    <span>Custom Catalogue PDF</span>
                  </Link>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => window.print()}
                    className="shrink-0 gap-1.5 rounded-md print:hidden"
                  >
                    <Printer className="size-3.5" aria-hidden="true" />
                    <span>Print Summary</span>
                  </Button>
                </div>
              </div>
              <div className="space-y-1 border-t border-border/60 pt-2 text-xs">
                {submittedSummary.lineItems.map((li) => (
                  <div key={li.sku} className="flex justify-between">
                    <span>
                      <span className="mr-2 font-mono">{li.sku}</span>
                      {li.productName}
                    </span>
                    <span className="font-semibold">{li.quantity}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {hasError && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-md border border-destructive/30 bg-destructive/10 p-4 text-destructive"
            >
              <AlertCircle
                className="mt-0.5 size-5 shrink-0"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold">Required fields missing</p>
                <p className="mt-0.5 text-xs">
                  Please complete all institutional contact fields and include
                  at least one valid line item.
                </p>
              </div>
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            noValidate
            className="flex flex-col gap-5"
          >
            {/* Multi-SKU Line Items */}
            <div className="space-y-3 rounded-md border border-border bg-muted/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-foreground">
                  Requested Equipment &amp; SKUs ({lineItems.length})
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={downloadCsvTemplate}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    CSV Template
                  </button>
                  <Label className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-semibold hover:bg-muted">
                    <Upload className="size-3.5" aria-hidden="true" />
                    <span>Import CSV</span>
                    <input
                      type="file"
                      accept=".csv,text/csv"
                      onChange={handleCsvUpload}
                      className="hidden"
                    />
                  </Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addLineItem}
                    className="h-8 gap-1 rounded-md text-xs"
                  >
                    <Plus className="size-3.5" aria-hidden="true" />
                    <span>Add SKU Row</span>
                  </Button>
                </div>
              </div>

              {lineItems.length === 0 ? (
                <p className="py-2 text-xs text-muted-foreground">
                  No line items added yet. Click &ldquo;Add SKU Row&rdquo;
                  above.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {lineItems.map((item) => (
                    <div
                      key={item.id}
                      className="grid grid-cols-1 items-center gap-2 rounded-lg border border-border bg-card p-2.5 sm:grid-cols-12"
                    >
                      <div className="sm:col-span-6">
                        <Select
                          value={item.sku}
                          onValueChange={(val) => {
                            if (!val) return
                            const prod = activeProducts.find(
                              (p) =>
                                p.sku === val ||
                                p.variants.some((v) => v.sku === val)
                            )
                            updateLine(item.id, {
                              sku: val,
                              productName: prod?.name ?? item.productName,
                            })
                          }}
                        >
                          <SelectTrigger className="h-9 w-full text-xs">
                            <SelectValue>
                              {item.sku} — {item.productName}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            {activeProducts.map((p) => (
                              <SelectItem key={p.id} value={p.sku}>
                                {p.sku} — {p.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="sm:col-span-2">
                        <Input
                          type="number"
                          min={1}
                          value={item.quantity}
                          onChange={(e) =>
                            updateLine(item.id, { quantity: e.target.value })
                          }
                          placeholder="Qty"
                          className="h-9 text-xs tabular-nums"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <Select
                          value={item.unit}
                          onValueChange={(val) =>
                            val && updateLine(item.id, { unit: val })
                          }
                        >
                          <SelectTrigger className="h-9 w-full text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {UNITS.map((u) => (
                              <SelectItem key={u} value={u}>
                                {u}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="flex justify-end sm:col-span-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label="Remove line item"
                          onClick={() => removeLine(item.id)}
                          className="h-8 w-8 rounded-md text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="rfq-company">
                  Hospital / Pharma / Company Name *
                </Label>
                <Input
                  id="rfq-company"
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="e.g. St. Jude Regional Medical Center"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="rfq-inst-type">Institution Type *</Label>
                <Select
                  value={institutionType}
                  onValueChange={(v) => v && setInstitutionType(v)}
                >
                  <SelectTrigger id="rfq-inst-type" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {INSTITUTION_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="rfq-contact">Contact Person *</Label>
                <Input
                  id="rfq-contact"
                  type="text"
                  required
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  placeholder="Dr. Elena Vance"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="rfq-role">Department / Role</Label>
                <Input
                  id="rfq-role"
                  type="text"
                  value={contactRole}
                  onChange={(e) => setContactRole(e.target.value)}
                  placeholder="Head of CSSD Procurement"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="rfq-email">Business Email *</Label>
                <Input
                  id="rfq-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="procurement@hospital.org"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="rfq-phone">Phone Number *</Label>
                <Input
                  id="rfq-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 (555) 234-5678"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="rfq-region">Delivery Region / Dock</Label>
                <Input
                  id="rfq-region"
                  value={deliveryRegion}
                  onChange={(e) => setDeliveryRegion(e.target.value)}
                  placeholder="Boston, MA · Dock B"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="rfq-date">Target Delivery Date</Label>
                <Input
                  id="rfq-date"
                  type="date"
                  value={targetDelivery}
                  onChange={(e) => setTargetDelivery(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="rfq-po">PO / Cost Center (Opt.)</Label>
                <Input
                  id="rfq-po"
                  value={poReference}
                  onChange={(e) => setPoReference(e.target.value)}
                  placeholder="CC-4100 / PO-..."
                  className="font-mono"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="rfq-notes">
                Additional Requirements &amp; Tender Notes
              </Label>
              <Textarea
                id="rfq-notes"
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Include Certificate of Analysis, batch expiry minimums, or recurring delivery schedule..."
              />
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-3 pt-2">
              <Link
                href="/catalogues/builder"
                className="inline-flex h-auto w-full sm:w-auto items-center justify-center gap-2 rounded-md border border-border bg-card px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
              >
                <FileDown className="size-4" aria-hidden="true" />
                <span>Generate Custom Catalogue PDF</span>
              </Link>
              <Button
                type="submit"
                className="h-auto w-full rounded-md px-8 py-3 font-semibold sm:w-auto"
              >
                Submit Quotation Enquiry
              </Button>
            </div>
          </form>
        </section>

        {/* Right: Procurement Support Summary */}
        <aside className="flex flex-col gap-4 lg:col-span-4">
          <div className="flex flex-col gap-4 rounded-lg bg-primary p-6 text-primary-foreground">
            <h2 className="text-lg font-semibold">
              Institutional Procurement Desk
            </h2>
            <p className="text-xs leading-relaxed text-primary-foreground/85">
              Every enquiry is reviewed by a dedicated medical supply specialist
              for volume tiering, batch availability, and freight scheduling.
            </p>
            <div className="flex flex-col gap-2.5 border-t border-primary-foreground/20 pt-3 text-xs">
              <div className="flex items-center gap-2">
                <Clock className="size-4 shrink-0" aria-hidden="true" />
                <span>48-hour formal quotation SLA</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
                <span>ISO 13485 &amp; CoA included</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="size-4 shrink-0" aria-hidden="true" />
                <span>{siteContent.contactEmail}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </>
  )
}
