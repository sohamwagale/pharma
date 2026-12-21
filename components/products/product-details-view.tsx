"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Maximize2,
  Plus,
} from "lucide-react"
import { toast } from "sonner"
import { ProductCard } from "@/components/products/product-card"
import { CopySkuButton } from "@/components/shared/copy-sku-button"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { useAdminStore } from "@/lib/store/admin-store"
import { useQuoteCart } from "@/lib/store/quote-cart-store"
import { cn } from "@/lib/utils"

export function ProductDetailsView({ slug }: { slug: string }) {
  const { products } = useAdminStore()
  const { addItem } = useQuoteCart()
  const product = products.find((p) => p.slug === slug) ?? products[0]

  const images = React.useMemo(
    () =>
      product.images.length > 0
        ? product.images
        : ["/images/product_details_desktop/image_1.png"],
    [product.images]
  )

  const [imageIndex, setImageIndex] = React.useState(0)
  const [lightboxOpen, setLightboxOpen] = React.useState(false)
  const [selectedVariantId, setSelectedVariantId] = React.useState(
    product.variants[0]?.id ?? ""
  )

  const selectedImage = images[imageIndex] ?? images[0]
  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) ??
    product.variants[0]

  const relatedProducts = products
    .filter((p) => p.id !== product.id && p.status === "Active")
    .slice(0, 4)

  const showPrevImage = React.useCallback(() => {
    setImageIndex((prev) => (prev <= 0 ? images.length - 1 : prev - 1))
  }, [images.length])

  const showNextImage = React.useCallback(() => {
    setImageIndex((prev) => (prev + 1) % images.length)
  }, [images.length])

  React.useEffect(() => {
    if (!lightboxOpen || images.length <= 1) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "ArrowLeft") showPrevImage()
      if (e.key === "ArrowRight") showNextImage()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [lightboxOpen, images.length, showPrevImage, showNextImage])

  function handleDatasheetDownload() {
    toast.success(`Downloading ${product.sku} Technical Datasheet`, {
      description: `${product.name} compliance specification PDF (local preview).`,
    })
  }

  function handleAddToQuoteList() {
    addItem({
      sku: selectedVariant?.sku ?? product.sku,
      productName: product.name,
      variantLabel: selectedVariant?.label,
      categoryName: product.categoryName,
      quantity: "1",
      unit: "Cases",
    })
  }

  return (
    <>
      <PageBreadcrumb
        items={[
          { label: "Home", href: "/" },
          {
            label: product.categoryName,
            href: `/categories/${product.categorySlug}`,
          },
          { label: product.name },
        ]}
      />

      {/* Product Hero Split (Gallery Left + Procurement Info Right) */}
      <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Image Gallery with Lightbox */}
        <div className="flex flex-col gap-3 lg:col-span-6">
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            aria-label="Inspect image full screen"
            className="group relative block aspect-[4/3] w-full cursor-zoom-in overflow-hidden rounded-lg border border-border bg-card p-3 text-left sm:p-4"
          >
            <div className="relative h-full w-full overflow-hidden rounded-lg bg-muted">
              <Image
                src={selectedImage}
                alt={product.name}
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                unoptimized
                className="object-cover transition-transform duration-300 group-hover:scale-[1.02] dark:brightness-95"
              />
            </div>
            <span className="absolute right-5 bottom-5 flex h-9 w-9 items-center justify-center rounded-md border border-border bg-card/85 text-foreground opacity-80 backdrop-blur-sm transition-opacity group-hover:opacity-100">
              <Maximize2 className="size-4" aria-hidden="true" />
            </span>
          </button>

          {images.length > 1 && (
            <div className="grid grid-cols-3 gap-3">
              {images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setImageIndex(idx)}
                  className={cn(
                    "relative aspect-[4/3] cursor-pointer overflow-hidden rounded-lg bg-muted transition-all",
                    imageIndex === idx
                      ? "border-2 border-primary"
                      : "border border-border hover:border-primary/50"
                  )}
                >
                  <Image
                    src={img}
                    alt={`${product.name} view ${idx + 1}`}
                    fill
                    sizes="20vw"
                    unoptimized
                    className="object-cover dark:brightness-95"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Specification & Enquiry Summary */}
        <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5 sm:p-8 lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <Badge variant="secondary">
              {product.complianceBadge} Compliant
            </Badge>
            <CopySkuButton
              sku={selectedVariant?.sku ?? product.sku}
              showLabel
              className="rounded-md border border-border bg-muted/40 px-2 py-1 hover:bg-muted"
            />
          </div>

          <h1 className="text-2xl font-normal tracking-tight text-foreground sm:text-3xl">
            {product.name}
          </h1>

          <p className="text-sm leading-relaxed text-muted-foreground">
            {product.fullDescription}
          </p>

          {/* Variants & Pack Sizes */}
          {product.variants.length > 0 && (
            <div className="flex flex-col gap-2 border-t border-border pt-3">
              <span className="text-xs font-semibold text-foreground">
                Select Packaging Configuration
              </span>
              <div className="grid grid-cols-1 gap-2">
                {product.variants.map((variant) => {
                  const active = variant.id === selectedVariant?.id
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => setSelectedVariantId(variant.id)}
                      className={cn(
                        "flex cursor-pointer items-center justify-between gap-2 rounded-lg px-4 py-2.5 text-left transition-colors",
                        active
                          ? "border-2 border-primary bg-muted/40"
                          : "border border-border bg-card hover:bg-muted/30"
                      )}
                    >
                      <span className="text-xs font-semibold text-foreground sm:text-sm">
                        {variant.label}
                      </span>
                      <span
                        className={cn(
                          "shrink-0 font-mono text-xs",
                          active ? "text-primary" : "text-muted-foreground"
                        )}
                      >
                        {variant.sku}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Primary Actions */}
          <div className="flex flex-col flex-wrap items-stretch gap-2.5 pt-2 sm:flex-row sm:items-center">
            <Button
              type="button"
              onClick={handleAddToQuoteList}
              className="h-auto flex-1 rounded-md px-6 py-3 font-semibold"
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>Add to Quote List</span>
            </Button>
            <Link
              href={`/request-quote?product=${encodeURIComponent(selectedVariant?.sku ?? product.sku)}`}
              className="inline-flex items-center justify-center rounded-md border border-border px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
            >
              Direct RFQ
            </Link>
            <Button
              type="button"
              variant="secondary"
              onClick={handleDatasheetDownload}
              className="h-auto rounded-md px-5 py-3 font-semibold"
            >
              <Download className="size-4" aria-hidden="true" />
              <span>Datasheet</span>
            </Button>
          </div>
        </div>
      </section>

      {/* Technical Specifications & Applications Split */}
      <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5 sm:p-6 lg:col-span-7">
          <h2 className="text-xl font-medium tracking-tight text-foreground">
            Technical Specifications
          </h2>
          <div className="divide-y divide-border border-t border-b border-border">
            {product.specifications.map((spec) => (
              <div
                key={spec.label}
                className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-2"
              >
                <span className="text-xs font-semibold text-muted-foreground">
                  {spec.label}
                </span>
                <span className="font-mono text-xs text-foreground tabular-nums sm:text-sm">
                  {spec.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5 sm:p-6 lg:col-span-5">
          <h2 className="text-xl font-medium tracking-tight text-foreground">
            Clinical Applications
          </h2>
          <ul className="flex flex-col gap-3 text-sm text-muted-foreground">
            {product.clinicalApplications.map((app) => (
              <li key={app} className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 size-4.5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span>{app}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Related Products */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <h2 className="text-lg font-medium tracking-tight text-foreground">
            Related Sterile &amp; Clinical Products
          </h2>
          <Link
            href="/products"
            className="text-xs font-semibold text-primary hover:underline"
          >
            View All
          </Link>
        </div>
        <div className="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {relatedProducts.map((rel) => (
            <ProductCard key={rel.id} product={rel} />
          ))}
        </div>
      </section>

      {/* Fullscreen Image Lightbox */}
      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent className="border-border bg-card p-3 sm:max-w-4xl sm:p-4">
          <DialogTitle className="sr-only">
            {product.name} image gallery
          </DialogTitle>
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-muted">
            <Image
              src={selectedImage}
              alt={`${product.name} enlarged view`}
              fill
              sizes="90vw"
              unoptimized
              className="object-contain"
            />
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={showPrevImage}
                  aria-label="Previous image"
                  className="absolute top-1/2 left-3 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md border border-border bg-card/85 text-foreground backdrop-blur-sm hover:bg-card"
                >
                  <ChevronLeft className="size-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={showNextImage}
                  aria-label="Next image"
                  className="absolute top-1/2 right-3 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md border border-border bg-card/85 text-foreground backdrop-blur-sm hover:bg-card"
                >
                  <ChevronRight className="size-5" aria-hidden="true" />
                </button>
              </>
            )}
          </div>
          {images.length > 1 && (
            <p className="pt-1 text-center text-xs text-muted-foreground tabular-nums">
              {imageIndex + 1} / {images.length} · Use ← / → keys to navigate
            </p>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
