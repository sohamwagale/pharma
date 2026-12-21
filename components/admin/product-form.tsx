"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMutation } from "convex/react"
import { ArrowLeft, Plus, Save, Trash2, Upload } from "lucide-react"
import { toast } from "sonner"
import { api } from "@/convex/_generated/api"
import type { Id } from "@/convex/_generated/dataModel"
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
import { useAdminStore } from "@/lib/store/admin-store"
import type {
  CategorySlug,
  Product,
  ProductVariant,
  TechnicalSpec,
} from "@/lib/types"

interface ProductFormProps {
  mode: "create" | "edit"
  initialProduct?: Product
}

export function ProductForm({ mode, initialProduct }: ProductFormProps) {
  const router = useRouter()
  const { categories, addProduct, updateProduct } = useAdminStore()
  const generateUploadUrl = useMutation(api.files.generateUploadUrl)
  const resolveUploadedUrl = useMutation(api.files.resolveUploadedUrl)

  const [name, setName] = React.useState(initialProduct?.name ?? "")
  const [sku, setSku] = React.useState(initialProduct?.sku ?? "")
  const [categorySlug, setCategorySlug] = React.useState<CategorySlug>(
    initialProduct?.categorySlug ?? categories[0]?.slug ?? "cssd-products"
  )
  const [subcategory, setSubcategory] = React.useState(
    initialProduct?.subcategory ?? "Bowie-Dick Packs"
  )
  const [complianceBadge, setComplianceBadge] = React.useState(
    initialProduct?.complianceBadge ?? "ISO 13485"
  )
  const [sterilizationMethod, setSterilizationMethod] = React.useState(
    initialProduct?.sterilizationMethod ?? "EO Gas Sterilized"
  )
  const [moq, setMoq] = React.useState(initialProduct?.moq ?? "50 boxes")
  const [packSize, setPackSize] = React.useState(
    initialProduct?.packSize ?? "100 units / box"
  )
  const [status, setStatus] = React.useState<"Active" | "Draft">(
    initialProduct?.status ?? "Active"
  )
  const [featured, setFeatured] = React.useState(
    initialProduct?.featured ?? false
  )
  const [shortDescription, setShortDescription] = React.useState(
    initialProduct?.shortDescription ?? ""
  )
  const [fullDescription, setFullDescription] = React.useState(
    initialProduct?.fullDescription ?? ""
  )
  const [stockQuantity, setStockQuantity] = React.useState(
    String(initialProduct?.stockQuantity ?? 0)
  )
  const [reorderLevel, setReorderLevel] = React.useState(
    String(initialProduct?.reorderLevel ?? 100)
  )
  const [unitCost, setUnitCost] = React.useState(
    String(initialProduct?.unitCost ?? 0)
  )
  const [lotNumber, setLotNumber] = React.useState(
    initialProduct?.lotNumber ?? ""
  )
  const [expiryDate, setExpiryDate] = React.useState(
    initialProduct?.expiryDate ?? ""
  )
  const [warehouseLocation, setWarehouseLocation] = React.useState(
    initialProduct?.warehouseLocation ?? ""
  )

  // Gallery images
  const [images, setImages] = React.useState<string[]>(
    initialProduct?.images ?? []
  )
  const [newImageUrl, setNewImageUrl] = React.useState("")
  const [isUploadingImage, setIsUploadingImage] = React.useState(false)

  // Variants
  const [variants, setVariants] = React.useState<ProductVariant[]>(
    initialProduct?.variants ?? []
  )

  // Technical specs
  const [specifications, setSpecifications] = React.useState<TechnicalSpec[]>(
    initialProduct?.specifications ?? []
  )

  // Clinical applications
  const [clinicalApplications, setClinicalApplications] = React.useState<
    string[]
  >(initialProduct?.clinicalApplications ?? [])
  const [newApp, setNewApp] = React.useState("")

  const [errorMsg, setErrorMsg] = React.useState("")

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (!process.env.NEXT_PUBLIC_CONVEX_URL) {
      toast.error("Configure Convex to upload images.")
      return
    }
    setIsUploadingImage(true)
    try {
      const postUrl = await generateUploadUrl({})
      const res = await fetch(postUrl, {
        method: "POST",
        headers: { "Content-Type": file.type || "image/png" },
        body: file,
      })
      if (!res.ok) throw new Error("Image upload failed.")
      const { storageId } = (await res.json()) as { storageId: string }
      const url = await resolveUploadedUrl({
        storageId: storageId as Id<"_storage">,
      })
      if (url) {
        setImages((prev) => [...prev, url])
        toast.success("Image uploaded to gallery")
      }
    } catch (err) {
      toast.error("Failed to upload image", {
        description: err instanceof Error ? err.message : "Please retry.",
      })
    } finally {
      setIsUploadingImage(false)
      e.target.value = ""
    }
  }

  function addImageByUrl() {
    const trimmed = newImageUrl.trim()
    if (!trimmed) return
    setImages((prev) => [...prev, trimmed])
    setNewImageUrl("")
  }

  function addVariant() {
    const baseSku = sku.trim().toUpperCase() || "SKU"
    setVariants((prev) => [
      ...prev,
      {
        id: `v-${Date.now()}`,
        label: "",
        sku: `${baseSku}-${prev.length + 1}`,
      },
    ])
  }

  function addSpec() {
    setSpecifications((prev) => [...prev, { label: "", value: "" }])
  }

  function addApplication() {
    const trimmed = newApp.trim()
    if (!trimmed) return
    setClinicalApplications((prev) => [...prev, trimmed])
    setNewApp("")
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !sku.trim() || !shortDescription.trim()) {
      setErrorMsg("Product name, SKU, and short description are required.")
      return
    }
    setErrorMsg("")

    const catObj =
      categories.find((c) => c.slug === categorySlug) ?? categories[0]
    const slug = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")

    const cleanImages =
      images.length > 0
        ? images
        : [catObj?.image ?? "/images/homepage_desktop/image_4.png"]
    const cleanVariants = variants
      .filter((v) => v.label.trim() && v.sku.trim())
      .map((v) => ({
        ...v,
        label: v.label.trim(),
        sku: v.sku.trim().toUpperCase(),
      }))
    const cleanSpecs = specifications
      .filter((s) => s.label.trim() && s.value.trim())
      .map((s) => ({ label: s.label.trim(), value: s.value.trim() }))
    const cleanApps = clinicalApplications.map((a) => a.trim()).filter(Boolean)

    if (mode === "create") {
      addProduct({
        slug: slug || `product-${Date.now()}`,
        sku: sku.trim().toUpperCase(),
        name: name.trim(),
        categorySlug,
        categoryName: catObj.name,
        subcategory: subcategory.trim() || catObj.subcategories[0] || "General",
        complianceBadge: complianceBadge.trim() || "ISO 13485",
        sterilizationMethod,
        shortDescription: shortDescription.trim(),
        fullDescription: fullDescription.trim() || shortDescription.trim(),
        moq: moq.trim() || "50 units",
        packSize: packSize.trim() || "Standard institutional pack",
        status,
        featured,
        images: cleanImages,
        variants:
          cleanVariants.length > 0
            ? cleanVariants
            : [
                {
                  id: `v-${Date.now()}`,
                  label: `Standard Case (${packSize.trim() || "100 units"})`,
                  sku: `${sku.trim().toUpperCase()}-STD`,
                },
              ],
        specifications:
          cleanSpecs.length > 0
            ? cleanSpecs
            : [
                { label: "Regulatory Standard", value: complianceBadge.trim() },
                { label: "Sterilization", value: sterilizationMethod },
                { label: "Minimum Order Qty", value: moq.trim() },
              ],
        clinicalApplications:
          cleanApps.length > 0
            ? cleanApps
            : ["Hospital and institutional bulk clinical supply."],
        stockQuantity: Math.max(0, Math.round(Number(stockQuantity) || 0)),
        reorderLevel: Math.max(0, Math.round(Number(reorderLevel) || 0)),
        reservedQuantity: 0,
        unitCost: Math.max(0, Number(unitCost) || 0),
        lotNumber: lotNumber.trim() || undefined,
        expiryDate: expiryDate.trim() || undefined,
        warehouseLocation: warehouseLocation.trim() || undefined,
      })
      toast.success(`Created SKU ${sku.trim().toUpperCase()}`, {
        description: "Product and initial stock saved.",
      })
    } else if (initialProduct) {
      updateProduct(initialProduct.id, {
        sku: sku.trim().toUpperCase(),
        name: name.trim(),
        categorySlug,
        categoryName: catObj.name,
        subcategory: subcategory.trim(),
        complianceBadge: complianceBadge.trim(),
        sterilizationMethod,
        shortDescription: shortDescription.trim(),
        fullDescription: fullDescription.trim() || shortDescription.trim(),
        moq: moq.trim(),
        packSize: packSize.trim(),
        status,
        featured,
        images: cleanImages,
        variants: cleanVariants,
        specifications: cleanSpecs,
        clinicalApplications: cleanApps,
        stockQuantity: Math.max(0, Math.round(Number(stockQuantity) || 0)),
        reorderLevel: Math.max(0, Math.round(Number(reorderLevel) || 0)),
        unitCost: Math.max(0, Number(unitCost) || 0),
        lotNumber: lotNumber.trim() || undefined,
        expiryDate: expiryDate.trim() || undefined,
        warehouseLocation: warehouseLocation.trim() || undefined,
      })
      toast.success(`Updated SKU ${sku.trim().toUpperCase()}`, {
        description: "Product changes saved.",
      })
    }

    router.push("/admin/products")
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="max-w-4xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/admin/products"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>Back to Products</span>
        </Link>

        <Button type="submit" className="rounded-md px-6 font-semibold">
          <Save className="size-4" aria-hidden="true" />
          <span>
            {mode === "create" ? "Create Product SKU" : "Save Changes"}
          </span>
        </Button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
        >
          {errorMsg}
        </div>
      )}

      {/* Core Identity */}
      <section className="space-y-5 rounded-md border border-border bg-card p-6">
        <h2 className="border-b border-border pb-3 text-base font-semibold text-foreground">
          Core Product Identity
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="prod-name">Product Name *</Label>
            <Input
              id="prod-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Bowie-Dick Sterilization Test Pack"
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="prod-sku">SKU Code *</Label>
            <Input
              id="prod-sku"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="e.g. MV-CSS-104"
              className="font-mono"
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="prod-cat">Category *</Label>
            <Select
              value={categorySlug}
              onValueChange={(v) => v && setCategorySlug(v as CategorySlug)}
            >
              <SelectTrigger id="prod-cat" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.slug}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="prod-subcat">Subcategory</Label>
            <Input
              id="prod-subcat"
              value={subcategory}
              onChange={(e) => setSubcategory(e.target.value)}
              placeholder="e.g. Bowie-Dick Packs"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="prod-short">Short Catalogue Summary *</Label>
          <Input
            id="prod-short"
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            placeholder="Concise 1-line summary shown on product cards"
            required
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="prod-full">Full Technical Description</Label>
          <Textarea
            id="prod-full"
            rows={4}
            value={fullDescription}
            onChange={(e) => setFullDescription(e.target.value)}
            placeholder="Detailed material, sterilization, and clinical specification..."
          />
        </div>
      </section>

      {/* Image Gallery */}
      <section className="space-y-4 rounded-md border border-border bg-card p-6">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <h2 className="text-base font-semibold text-foreground">
            Product Image Gallery ({images.length})
          </h2>
          <Label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-semibold hover:bg-muted">
            <Upload className="size-3.5" aria-hidden="true" />
            <span>{isUploadingImage ? "Uploading..." : "Upload Image"}</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              disabled={isUploadingImage}
              className="hidden"
            />
          </Label>
        </div>

        <div className="flex gap-2">
          <Input
            value={newImageUrl}
            onChange={(e) => setNewImageUrl(e.target.value)}
            placeholder="Or paste an image URL (/images/... or https://...)"
          />
          <Button
            type="button"
            variant="outline"
            onClick={addImageByUrl}
            className="shrink-0"
          >
            Add URL
          </Button>
        </div>

        {images.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {images.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                className="group relative aspect-[4/3] overflow-hidden rounded-lg border border-border bg-muted"
              >
                <Image
                  src={url}
                  alt={`Product gallery image ${idx + 1}`}
                  fill
                  className="object-cover"
                />
                <button
                  type="button"
                  aria-label={`Remove image ${idx + 1}`}
                  onClick={() =>
                    setImages((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-md bg-destructive text-destructive-foreground opacity-90 hover:opacity-100"
                >
                  <Trash2 className="size-3" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Compliance & Packaging */}
      <section className="space-y-5 rounded-md border border-border bg-card p-6">
        <h2 className="border-b border-border pb-3 text-base font-semibold text-foreground">
          Compliance &amp; Institutional Packaging
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="prod-compliance">Compliance Standard</Label>
            <Input
              id="prod-compliance"
              value={complianceBadge}
              onChange={(e) => setComplianceBadge(e.target.value)}
              placeholder="e.g. ISO 11140-4"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="prod-sterilization">Sterilization Method</Label>
            <Input
              id="prod-sterilization"
              value={sterilizationMethod}
              onChange={(e) => setSterilizationMethod(e.target.value)}
              placeholder="e.g. Steam Autoclave"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="prod-moq">Minimum Order Quantity (MOQ)</Label>
            <Input
              id="prod-moq"
              value={moq}
              onChange={(e) => setMoq(e.target.value)}
              placeholder="e.g. 50 packs"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="prod-pack">Packaging Configuration</Label>
            <Input
              id="prod-pack"
              value={packSize}
              onChange={(e) => setPackSize(e.target.value)}
              placeholder="e.g. 20 packs / case"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="prod-status">Catalogue Status</Label>
            <Select
              value={status}
              onValueChange={(v) => v && setStatus(v as "Active" | "Draft")}
            >
              <SelectTrigger id="prod-status" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Active">Active (Published)</SelectItem>
                <SelectItem value="Draft">Draft (Hidden)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end pb-2">
            <Label className="inline-flex cursor-pointer items-center gap-2.5">
              <Checkbox
                checked={featured}
                onCheckedChange={(checked) => setFeatured(Boolean(checked))}
              />
              <span>Feature on Homepage</span>
            </Label>
          </div>
        </div>
      </section>

      {/* Packaging Variants */}
      <section className="space-y-4 rounded-md border border-border bg-card p-6">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <h2 className="text-base font-semibold text-foreground">
            Packaging Variants ({variants.length})
          </h2>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addVariant}
            className="h-8 gap-1 rounded-md text-xs"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            <span>Add Variant</span>
          </Button>
        </div>

        <div className="space-y-2.5">
          {variants.map((v, idx) => (
            <div key={v.id} className="flex items-center gap-2">
              <Input
                value={v.label}
                onChange={(e) =>
                  setVariants((prev) =>
                    prev.map((item, i) =>
                      i === idx ? { ...item, label: e.target.value } : item
                    )
                  )
                }
                placeholder="e.g. Hospital Carton (2,000 units)"
                className="flex-1"
              />
              <Input
                value={v.sku}
                onChange={(e) =>
                  setVariants((prev) =>
                    prev.map((item, i) =>
                      i === idx ? { ...item, sku: e.target.value } : item
                    )
                  )
                }
                placeholder="Variant SKU"
                className="w-44 font-mono"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Remove variant"
                onClick={() =>
                  setVariants((prev) => prev.filter((_, i) => i !== idx))
                }
                className="rounded-md text-destructive"
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </Button>
            </div>
          ))}
        </div>
      </section>

      {/* Technical Specifications */}
      <section className="space-y-4 rounded-md border border-border bg-card p-6">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <h2 className="text-base font-semibold text-foreground">
            Technical Specifications ({specifications.length})
          </h2>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addSpec}
            className="h-8 gap-1 rounded-md text-xs"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            <span>Add Spec Row</span>
          </Button>
        </div>

        <div className="space-y-2.5">
          {specifications.map((s, idx) => (
            <div key={`spec-${idx}`} className="flex items-center gap-2">
              <Input
                value={s.label}
                onChange={(e) =>
                  setSpecifications((prev) =>
                    prev.map((item, i) =>
                      i === idx ? { ...item, label: e.target.value } : item
                    )
                  )
                }
                placeholder="Label (e.g. Shelf Life)"
                className="flex-1"
              />
              <Input
                value={s.value}
                onChange={(e) =>
                  setSpecifications((prev) =>
                    prev.map((item, i) =>
                      i === idx ? { ...item, value: e.target.value } : item
                    )
                  )
                }
                placeholder="Value (e.g. 60 Months)"
                className="flex-1 font-mono"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Remove specification"
                onClick={() =>
                  setSpecifications((prev) => prev.filter((_, i) => i !== idx))
                }
                className="rounded-md text-destructive"
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </Button>
            </div>
          ))}
        </div>
      </section>

      {/* Clinical Applications */}
      <section className="space-y-4 rounded-md border border-border bg-card p-6">
        <h2 className="border-b border-border pb-3 text-base font-semibold text-foreground">
          Clinical Applications ({clinicalApplications.length})
        </h2>

        <div className="flex gap-2">
          <Input
            value={newApp}
            onChange={(e) => setNewApp(e.target.value)}
            placeholder="e.g. Hospital CSSD daily pre-vacuum steam validation"
          />
          <Button
            type="button"
            variant="outline"
            onClick={addApplication}
            className="shrink-0"
          >
            Add
          </Button>
        </div>

        <ul className="space-y-2">
          {clinicalApplications.map((app, idx) => (
            <li
              key={`app-${idx}`}
              className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm"
            >
              <span>{app}</span>
              <button
                type="button"
                aria-label="Remove application"
                onClick={() =>
                  setClinicalApplications((prev) =>
                    prev.filter((_, i) => i !== idx)
                  )
                }
                className="text-destructive hover:opacity-80"
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* Inventory & Warehouse Tracking */}
      <section className="space-y-5 rounded-md border border-border bg-card p-6">
        <h2 className="border-b border-border pb-3 text-base font-semibold text-foreground">
          Inventory &amp; Warehouse Tracking
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="prod-stock">On-Hand Stock Qty</Label>
            <Input
              id="prod-stock"
              type="number"
              min={0}
              value={stockQuantity}
              onChange={(e) => setStockQuantity(e.target.value)}
              className="tabular-nums"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="prod-reorder">Reorder Alert Level</Label>
            <Input
              id="prod-reorder"
              type="number"
              min={0}
              value={reorderLevel}
              onChange={(e) => setReorderLevel(e.target.value)}
              className="tabular-nums"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="prod-cost">Unit Cost ($)</Label>
            <Input
              id="prod-cost"
              type="number"
              min={0}
              step="0.01"
              value={unitCost}
              onChange={(e) => setUnitCost(e.target.value)}
              className="tabular-nums"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="prod-lot">Lot / Batch Number</Label>
            <Input
              id="prod-lot"
              value={lotNumber}
              onChange={(e) => setLotNumber(e.target.value)}
              placeholder="e.g. LOT-2026-CSS19"
              className="font-mono"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="prod-expiry">Expiry Date</Label>
            <Input
              id="prod-expiry"
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="prod-location">Warehouse Location</Label>
            <Input
              id="prod-location"
              value={warehouseLocation}
              onChange={(e) => setWarehouseLocation(e.target.value)}
              placeholder="Zone A · Rack 02 · Bin 1"
            />
          </div>
        </div>
      </section>
    </form>
  )
}
