"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowLeftRight, Check, ShoppingCart } from "lucide-react"
import { CopySkuButton } from "@/components/shared/copy-sku-button"
import { Badge } from "@/components/ui/badge"
import { formatMoney, useCart } from "@/lib/store/cart-store"
import { useQuoteCart } from "@/lib/store/quote-cart-store"
import type { Product } from "@/lib/types"
import { cn } from "@/lib/utils"

interface ProductCardProps {
  product: Product
  badgeMode?: "category" | "compliance"
  isComparing?: boolean
  onToggleCompare?: (product: Product) => void
}

export const ProductCard = React.memo(function ProductCard({
  product,
  badgeMode = "category",
  isComparing = false,
  onToggleCompare,
}: ProductCardProps) {
  const { addItem } = useQuoteCart()
  const { addItem: addCartItem } = useCart()
  const [justAddedCart, setJustAddedCart] = React.useState(false)
  const [justAddedQuote, setJustAddedQuote] = React.useState(false)
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const canDirectBuy = Boolean(
    product.isDirectBuyable && typeof product.price === "number"
  )

  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  function flashAdded(kind: "cart" | "quote") {
    if (kind === "cart") setJustAddedCart(true)
    else setJustAddedQuote(true)
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      setJustAddedCart(false)
      setJustAddedQuote(false)
    }, 1400)
  }

  function handleAddToQuote() {
    addItem({
      sku: product.sku,
      productName: product.name,
      categoryName: product.categoryName,
      quantity: "1",
      unit: "Cases",
    })
    flashAdded("quote")
  }

  function handleAddToCart() {
    if (!canDirectBuy || typeof product.price !== "number") return
    addCartItem({
      productId: product.id,
      slug: product.slug,
      sku: product.sku,
      name: product.name,
      image: product.images[0] || "/images/homepage_desktop/image_4.png",
      variantLabel: product.variants[0]?.label,
      unitPrice: product.price,
      currency: product.currency ?? "USD",
      maxStock: product.stockQuantity,
    })
    flashAdded("cart")
  }

  return (
    <article
      className={cn(
        "group flex h-full flex-col justify-between gap-3 rounded-md border border-border bg-card p-3.5 shadow-sm transition-[box-shadow,border-color,transform] duration-200 hover:border-border/80 hover:shadow-md sm:gap-4 sm:p-4",
        isComparing && "border-primary ring-1 ring-primary"
      )}
    >
      <header className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <Link
            href={`/products/${product.slug}`}
            className="block text-base leading-snug font-semibold text-foreground transition-colors hover:text-primary"
          >
            {product.name}
          </Link>
          <div className="mt-0.5 flex items-center gap-1.5">
            <CopySkuButton sku={product.sku} showLabel />
          </div>
        </div>
        <Badge
          variant={badgeMode === "compliance" ? "secondary" : "outline"}
          className="shrink-0"
        >
          {badgeMode === "compliance"
            ? product.complianceBadge
            : product.categoryName === "CSSD Products"
              ? "CSSD"
              : product.categoryName === "Surgical Equipment"
                ? "Surgical"
                : product.categoryName === "Consumer Disposables"
                  ? "Disposables"
                  : product.categoryName}
        </Badge>
      </header>

      <div className="relative aspect-[4/3] overflow-hidden rounded border border-border/50 bg-muted">
        <Link
          href={`/products/${product.slug}`}
          className="relative block h-full w-full"
        >
          <Image
            src={product.images[0] || "/images/homepage_desktop/image_4.png"}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] dark:brightness-95"
          />
        </Link>

        {onToggleCompare && (
          <button
            type="button"
            onClick={() => onToggleCompare(product)}
            aria-label={
              isComparing
                ? `Remove ${product.name} from compare`
                : `Compare ${product.name}`
            }
            aria-pressed={isComparing}
            className={cn(
              "absolute top-2 right-2 z-10 inline-flex cursor-pointer items-center gap-1 rounded border px-2 py-1 text-[11px] font-semibold backdrop-blur-sm transition-all active:scale-95",
              isComparing
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card/90 text-foreground hover:bg-card"
            )}
          >
            <ArrowLeftRight className="size-3" aria-hidden="true" />
            <span>{isComparing ? "Added" : "Compare"}</span>
          </button>
        )}
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">
        {product.shortDescription}
      </p>

      <div className="flex items-center justify-between gap-2 text-xs">
        {canDirectBuy && typeof product.price === "number" ? (
          <>
            <span className="font-mono text-sm font-semibold text-foreground tabular-nums">
              {formatMoney(product.price, product.currency ?? "USD")}
              <span className="ml-1 font-sans text-[11px] font-normal text-muted-foreground">
                / unit
              </span>
            </span>
            <Badge variant="secondary" className="text-[10px]">
              Direct Buy &amp; B2B
            </Badge>
          </>
        ) : (
          <>
            <span className="text-muted-foreground">MOQ: {product.moq}</span>
            <Badge variant="outline" className="text-[10px]">
              Quote Only
            </Badge>
          </>
        )}
      </div>

      <footer className="flex items-center gap-2 border-t border-border pt-3">
        <Link
          href={`/products/${product.slug}`}
          className="flex h-11 flex-1 items-center justify-center rounded border border-border px-3 text-center text-xs font-semibold text-foreground transition-all hover:bg-muted active:scale-[0.97] sm:h-9"
        >
          View Details
        </Link>
        {canDirectBuy ? (
          <button
            type="button"
            onClick={handleAddToCart}
            className={cn(
              "inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded px-3 text-xs font-semibold transition-all active:scale-[0.97] sm:h-9",
              justAddedCart
                ? "border border-primary/30 bg-accent text-accent-foreground"
                : "bg-primary text-primary-foreground hover:bg-primary/90"
            )}
          >
            {justAddedCart ? (
              <>
                <Check className="size-3.5" aria-hidden="true" />
                <span>In Cart</span>
              </>
            ) : (
              <>
                <ShoppingCart className="size-3.5" aria-hidden="true" />
                <span>Add to Cart</span>
              </>
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={handleAddToQuote}
            className={cn(
              "inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded px-3 text-xs font-semibold transition-all active:scale-[0.97] sm:h-9",
              justAddedQuote
                ? "border border-primary/30 bg-accent text-accent-foreground"
                : "bg-primary text-primary-foreground hover:bg-primary/90"
            )}
          >
            {justAddedQuote ? (
              <>
                <Check className="size-3.5" aria-hidden="true" />
                <span>Added</span>
              </>
            ) : (
              <span>Request Quote</span>
            )}
          </button>
        )}
      </footer>
    </article>
  )
})
