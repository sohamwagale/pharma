"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Minus,
  Plus,
  ShoppingCart,
  ZoomIn,
} from "lucide-react"
import { toast } from "sonner"
import { ProductCard } from "@/components/products/product-card"
import { ZoomableImage } from "@/components/products/zoomable-image"
import { CopySkuButton } from "@/components/shared/copy-sku-button"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { useAdminStore } from "@/lib/store/admin-store"
import { formatMoney, useCart } from "@/lib/store/cart-store"
import { useQuoteCart } from "@/lib/store/quote-cart-store"
import { cn } from "@/lib/utils"

export function ProductDetailsView({ slug }: { slug: string }) {
  const router = useRouter()
  const { products, isLoading } = useAdminStore()
  const { addItem } = useQuoteCart()
  const { addItem: addCartItem } = useCart()
  const product = products.find((p) => p.slug === slug)
  const canDirectBuy = Boolean(
    product?.isDirectBuyable && typeof product?.price === "number"
  )
  const [buyQuantity, setBuyQuantity] = React.useState(1)
  const [justAddedCart, setJustAddedCart] = React.useState(false)
  const [justAddedQuote, setJustAddedQuote] = React.useState(false)
  const [showStickyActions, setShowStickyActions] = React.useState(false)
  const feedbackTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(
    null
  )
  const actionsRef = React.useRef<HTMLDivElement | null>(null)

  const images = React.useMemo(
    () =>
      product && product.images.length > 0
        ? product.images
        : ["/images/product_details_desktop/image_1.png"],
    [product]
  )

  const [imageIndex, setImageIndex] = React.useState(0)
  const [lightboxOpen, setLightboxOpen] = React.useState(false)
  const [selectedVariantId, setSelectedVariantId] = React.useState(
    product?.variants[0]?.id ?? ""
  )

  const [prevProductId, setPrevProductId] = React.useState(product?.id)
  if (product?.id !== prevProductId) {
    setPrevProductId(product?.id)
    setImageIndex(0)
    setBuyQuantity(1)
    setSelectedVariantId(product?.variants[0]?.id ?? "")
  }

  React.useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current)
    }
  }, [])

  React.useEffect(() => {
    const node = actionsRef.current
    if (!node) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowStickyActions(!entry.isIntersecting)
      },
      { rootMargin: "-64px 0px 0px 0px", threshold: 0 }
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [product?.id])

  const selectedImage = images[imageIndex] ?? images[0]
  const selectedVariant =
    product?.variants.find((v) => v.id === selectedVariantId) ??
    product?.variants[0]

  const relatedProducts = React.useMemo(() => {
    if (!product) return []
    const sameCategory = products.filter(
      (p) =>
        p.id !== product.id &&
        p.status === "Active" &&
        p.categorySlug === product.categorySlug
    )
    if (sameCategory.length >= 4) return sameCategory.slice(0, 4)
    const extras = products.filter(
      (p) =>
        p.id !== product.id &&
        p.status === "Active" &&
        p.categorySlug !== product.categorySlug
    )
    return [...sameCategory, ...extras].slice(0, 4)
  }, [product, products])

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

  function flashFeedback(kind: "cart" | "quote") {
    if (kind === "cart") setJustAddedCart(true)
    else setJustAddedQuote(true)
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current)
    feedbackTimerRef.current = setTimeout(() => {
      setJustAddedCart(false)
      setJustAddedQuote(false)
    }, 1600)
  }

  function handleDatasheetDownload() {
    if (!product) return
    const specRows = product.specifications
      .map(
        (s) =>
          `<tr><th style="text-align:left;padding:8px 12px;border:1px solid #e2e8f0;background:#f8fafc;width:35%">${s.label}</th><td style="padding:8px 12px;border:1px solid #e2e8f0;font-family:monospace">${s.value}</td></tr>`
      )
      .join("")
    const variantRows = product.variants
      .map(
        (v) =>
          `<tr><td style="padding:6px 12px;border:1px solid #e2e8f0">${v.label}</td><td style="padding:6px 12px;border:1px solid #e2e8f0;font-family:monospace">${v.sku}</td></tr>`
      )
      .join("")
    const appItems = product.clinicalApplications
      .map((a) => `<li style="margin:4px 0">${a}</li>`)
      .join("")

    const html = `<!doctype html><html><head><meta charset="utf-8"/><title>${product.sku} Technical Datasheet</title></head><body style="font-family:system-ui,-apple-system,sans-serif;max-width:780px;margin:32px auto;padding:0 24px;color:#0f172a;line-height:1.5">
      <div style="border-bottom:2px solid #0f766e;padding-bottom:12px;margin-bottom:20px;display:flex;justify-content:space-between;align-items:flex-end">
        <div><strong style="font-size:18px;letter-spacing:0.08em">LUMERA MEDICAL</strong><div style="font-size:12px;color:#64748b">Technical Specification Datasheet</div></div>
        <div style="font-family:monospace;font-size:13px;color:#0f766e">${product.sku}</div>
      </div>
      <h1 style="margin:0 0 6px;font-size:24px">${product.name}</h1>
      <p style="margin:0 0 16px;font-size:12px;color:#475569">Category: ${product.categoryName} · Compliance: ${product.complianceBadge} · Sterilization: ${product.sterilizationMethod} · MOQ: ${product.moq}</p>
      <p style="font-size:14px">${product.fullDescription}</p>
      <h2 style="font-size:15px;margin:24px 0 8px">Technical Specifications</h2>
      <table style="width:100%;border-collapse:collapse;font-size:13px">${specRows}</table>
      ${variantRows ? `<h2 style="font-size:15px;margin:24px 0 8px">Packaging Variants</h2><table style="width:100%;border-collapse:collapse;font-size:13px"><thead><tr><th style="text-align:left;padding:6px 12px;border:1px solid #e2e8f0;background:#f8fafc">Configuration</th><th style="text-align:left;padding:6px 12px;border:1px solid #e2e8f0;background:#f8fafc">SKU</th></tr></thead><tbody>${variantRows}</tbody></table>` : ""}
      ${appItems ? `<h2 style="font-size:15px;margin:24px 0 8px">Clinical Applications</h2><ul style="font-size:13px;padding-left:20px">${appItems}</ul>` : ""}
      <footer style="margin-top:32px;padding-top:12px;border-top:1px solid #e2e8f0;font-size:11px;color:#64748b">Generated by Lumera Medical · tenders@lumera-medical.com · Printed ${new Date().toLocaleDateString()}</footer>
    </body></html>`

    const blob = new Blob([html], { type: "text/html;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `${product.sku}-datasheet.html`
    link.click()
    URL.revokeObjectURL(url)
    toast.success(`Downloaded ${product.sku} Technical Datasheet`)
  }

  function handleAddToQuoteList() {
    if (!product) return
    addItem({
      sku: selectedVariant?.sku ?? product.sku,
      productName: product.name,
      variantLabel: selectedVariant?.label,
      categoryName: product.categoryName,
      quantity: String(buyQuantity),
      unit: "Cases",
    })
    flashFeedback("quote")
  }

  function handleAddToCart(redirectToCheckout = false) {
    if (!product || !canDirectBuy || typeof product.price !== "number") return
    addCartItem({
      productId: product.id,
      slug: product.slug,
      sku: selectedVariant?.sku ?? product.sku,
      name: product.name,
      image: selectedImage,
      variantLabel: selectedVariant?.label,
      unitPrice: product.price,
      currency: product.currency ?? "USD",
      quantity: buyQuantity,
      maxStock: product.stockQuantity,
    })
    if (redirectToCheckout) {
      router.push("/checkout")
      return
    }
    flashFeedback("cart")
  }

  if (isLoading && !product) {
    return (
      <div className="rounded-lg border border-border bg-card p-12 text-center text-sm text-muted-foreground">
        Loading product specifications...
      </div>
    )
  }

  if (!product) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-lg border border-border bg-card px-6 py-14 text-center">
        <h1 className="text-xl font-semibold text-foreground">
          Product not found
        </h1>
        <p className="max-w-md text-sm text-muted-foreground">
          This SKU may have been unpublished or the link is out of date. Browse
          the live catalogue for current institutional equipment.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/products"
            className="rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Browse Equipment
          </Link>
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            className="rounded-md"
          >
            Go Back
          </Button>
        </div>
      </div>
    )
  }

  return (
    <>
      <PageBreadcrumb
        items={[
          { label: "Home", href: "/" },
          {
            label: product.categoryName,
            href: `/products?category=${encodeURIComponent(product.categorySlug)}`,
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
            aria-label="Open zoomable product image"
            className="group relative block aspect-[4/3] w-full cursor-zoom-in overflow-hidden rounded-lg border border-border bg-card p-3 text-left sm:p-4"
          >
            <div className="relative h-full w-full overflow-hidden rounded-lg bg-muted">
              <Image
                src={selectedImage}
                alt={product.name}
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                priority
                className="object-cover transition-transform duration-300 group-hover:scale-[1.02] dark:brightness-95"
              />
            </div>
            <span className="absolute right-5 bottom-5 flex h-9 w-9 items-center justify-center rounded-md border border-border bg-card/85 text-foreground opacity-80 backdrop-blur-sm transition-opacity group-hover:opacity-100">
              <ZoomIn className="size-4" aria-hidden="true" />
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
                    sizes="120px"
                    className="object-cover dark:brightness-95"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Specification & Enquiry Summary */}
        <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4 sm:p-8 lg:col-span-6">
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

          <h1 className="text-[1.5rem] leading-tight font-normal tracking-tight text-foreground sm:text-3xl">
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

          {/* Hybrid B2C/B2B Pricing Block */}
          <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-lg border border-border bg-muted/30 px-4 py-3">
            {canDirectBuy && typeof product.price === "number" ? (
              <>
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-2xl font-semibold text-foreground tabular-nums">
                    {formatMoney(product.price, product.currency ?? "USD")}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    per unit / box
                  </span>
                </div>
                <Badge variant="secondary">Direct Buy + Bulk Quote</Badge>
              </>
            ) : (
              <>
                <span className="text-sm font-medium text-foreground">
                  Institutional Quote-Only Pricing
                </span>
                <Badge variant="outline">MOQ: {product.moq}</Badge>
              </>
            )}
          </div>

          {/* Primary Actions */}
          <div ref={actionsRef}>
            {canDirectBuy ? (
              <div className="flex flex-col gap-3 pt-1">
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                  <div className="inline-flex h-12 items-center rounded-md border border-border bg-background sm:h-11">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      onClick={() => setBuyQuantity((q) => Math.max(1, q - 1))}
                      className="flex h-full w-12 cursor-pointer items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground sm:w-10"
                    >
                      <Minus className="size-3.5" aria-hidden="true" />
                    </button>
                    <span className="w-10 text-center font-mono text-sm font-semibold tabular-nums">
                      {buyQuantity}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      onClick={() =>
                        setBuyQuantity((q) =>
                          typeof product.stockQuantity === "number"
                            ? Math.min(product.stockQuantity, q + 1)
                            : q + 1
                        )
                      }
                      className="flex h-full w-12 cursor-pointer items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground sm:w-10"
                    >
                      <Plus className="size-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <Button
                    type="button"
                    onClick={() => handleAddToCart(false)}
                    className="h-12 flex-1 rounded-md px-6 font-semibold sm:h-11"
                  >
                    {justAddedCart ? (
                      <>
                        <CheckCircle2 className="size-4" aria-hidden="true" />
                        <span>In Cart</span>
                      </>
                    ) : (
                      <>
                        <ShoppingCart className="size-4" aria-hidden="true" />
                        <span>Add to Cart</span>
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => handleAddToCart(true)}
                    className="h-12 rounded-md px-6 font-semibold sm:h-11"
                  >
                    Buy Now
                  </Button>
                </div>

                <div className="flex flex-col flex-wrap gap-2 sm:flex-row">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleAddToQuoteList}
                    className="h-11 flex-1 rounded-md font-semibold"
                  >
                    {justAddedQuote ? (
                      <>
                        <CheckCircle2 className="size-4" aria-hidden="true" />
                        <span>Added to Quote</span>
                      </>
                    ) : (
                      <>
                        <Plus className="size-4" aria-hidden="true" />
                        <span>Add to Bulk Quote (B2B)</span>
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleDatasheetDownload}
                    className="h-11 rounded-md font-semibold"
                  >
                    <Download className="size-4" aria-hidden="true" />
                    <span>Datasheet</span>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col flex-wrap items-stretch gap-2.5 pt-2 sm:flex-row sm:items-center">
                <Button
                  type="button"
                  onClick={handleAddToQuoteList}
                  className="h-12 flex-1 rounded-md px-6 font-semibold sm:h-auto sm:py-3"
                >
                  {justAddedQuote ? (
                    <>
                      <CheckCircle2 className="size-4" aria-hidden="true" />
                      <span>Added to Quote</span>
                    </>
                  ) : (
                    <>
                      <Plus className="size-4" aria-hidden="true" />
                      <span>Add to Quote List</span>
                    </>
                  )}
                </Button>
                <Link
                  href={`/request-quote?product=${encodeURIComponent(selectedVariant?.sku ?? product.sku)}`}
                  className="inline-flex h-12 items-center justify-center rounded-md border border-border px-6 text-sm font-semibold text-foreground transition-colors hover:bg-muted sm:h-auto sm:py-3"
                >
                  Direct RFQ
                </Link>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleDatasheetDownload}
                  className="h-12 rounded-md px-5 font-semibold sm:h-auto sm:py-3"
                >
                  <Download className="size-4" aria-hidden="true" />
                  <span>Datasheet</span>
                </Button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Mobile sticky buy / quote bar (6.6" phones) */}
      <div
        className={cn(
          "safe-pb fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 px-3 pt-2.5 shadow-[0_-8px_24px_rgba(0,0,0,0.08)] backdrop-blur-xl transition-transform duration-200 lg:hidden",
          showStickyActions
            ? "translate-y-0"
            : "pointer-events-none translate-y-full"
        )}
        aria-hidden={!showStickyActions}
      >
        <div className="mx-auto flex max-w-[1240px] items-center gap-2">
          {canDirectBuy && typeof product.price === "number" && (
            <div className="min-w-0 shrink">
              <p className="truncate font-mono text-sm font-semibold text-foreground tabular-nums">
                {formatMoney(product.price, product.currency ?? "USD")}
              </p>
              <p className="text-[11px] text-muted-foreground">
                Qty {buyQuantity}
              </p>
            </div>
          )}
          {canDirectBuy ? (
            <>
              <Button
                type="button"
                onClick={() => handleAddToCart(false)}
                className="h-12 min-w-0 flex-1 rounded-md font-semibold"
              >
                {justAddedCart ? "In Cart" : "Add to Cart"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => handleAddToCart(true)}
                className="h-12 shrink-0 rounded-md px-4 font-semibold"
              >
                Buy
              </Button>
            </>
          ) : (
            <Button
              type="button"
              onClick={handleAddToQuoteList}
              className="h-12 flex-1 rounded-md font-semibold"
            >
              {justAddedQuote ? "Added" : "Add to Quote"}
            </Button>
          )}
        </div>
      </div>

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
        <DialogContent className="max-h-[calc(100dvh-2rem)] gap-3 overflow-y-auto border-border bg-card p-3 sm:max-w-[min(64rem,calc(100vw-2rem))] sm:p-4">
          <DialogTitle className="sr-only">
            {product.name} image gallery
          </DialogTitle>
          <ZoomableImage
            key={selectedImage}
            src={selectedImage}
            alt={`${product.name} enlarged view`}
          >
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={showPrevImage}
                  aria-label="Previous image"
                  className="absolute top-1/2 left-3 z-10 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md border border-border bg-card/85 text-foreground backdrop-blur-sm hover:bg-card"
                >
                  <ChevronLeft className="size-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={showNextImage}
                  aria-label="Next image"
                  className="absolute top-1/2 right-3 z-10 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md border border-border bg-card/85 text-foreground backdrop-blur-sm hover:bg-card"
                >
                  <ChevronRight className="size-5" aria-hidden="true" />
                </button>
              </>
            )}
          </ZoomableImage>
          {images.length > 1 && (
            <p className="text-center text-xs text-muted-foreground tabular-nums">
              {imageIndex + 1} / {images.length} · Use ← / → keys to navigate
            </p>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
