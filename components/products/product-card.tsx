"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowLeftRight, Check } from "lucide-react"
import { CopySkuButton } from "@/components/shared/copy-sku-button"
import { Badge } from "@/components/ui/badge"
import { useQuoteCart } from "@/lib/store/quote-cart-store"
import type { Product } from "@/lib/types"
import { cn } from "@/lib/utils"

interface ProductCardProps {
  product: Product
  badgeMode?: "category" | "compliance"
  isComparing?: boolean
  onToggleCompare?: (product: Product) => void
}

export function ProductCard({
  product,
  badgeMode = "category",
  isComparing = false,
  onToggleCompare,
}: ProductCardProps) {
  const { addItem } = useQuoteCart()
  const [justAdded, setJustAdded] = React.useState(false)
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  function handleAddToQuote() {
    addItem({
      sku: product.sku,
      productName: product.name,
      categoryName: product.categoryName,
      quantity: "1",
      unit: "Cases",
    })
    setJustAdded(true)
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setJustAdded(false), 1400)
  }

  return (
    <article
      className={cn(
        "group flex h-full flex-col justify-between gap-4 rounded-md border border-border bg-card p-4 shadow-sm transition-[box-shadow,border-color,transform] duration-200 hover:border-border/80 hover:shadow-md",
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
          className="block h-full w-full"
        >
          <Image
            src={product.images[0] || "/images/homepage_desktop/image_4.png"}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
            unoptimized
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

      <footer className="flex items-center gap-2 border-t border-border pt-3">
        <Link
          href={`/products/${product.slug}`}
          className="flex-1 rounded border border-border px-3 py-2 text-center text-xs font-semibold text-foreground transition-all hover:bg-muted active:scale-[0.97]"
        >
          View Details
        </Link>
        <button
          type="button"
          onClick={handleAddToQuote}
          className={cn(
            "inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded px-3 py-2 text-xs font-semibold transition-all active:scale-[0.97]",
            justAdded
              ? "border border-primary/30 bg-accent text-accent-foreground"
              : "bg-primary text-primary-foreground hover:bg-primary/90"
          )}
        >
          {justAdded ? (
            <>
              <Check className="size-3.5" aria-hidden="true" />
              <span>Added</span>
            </>
          ) : (
            <span>Request Quote</span>
          )}
        </button>
      </footer>
    </article>
  )
}
