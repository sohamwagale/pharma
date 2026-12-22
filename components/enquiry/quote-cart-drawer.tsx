"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowRight,
  ClipboardList,
  FileDown,
  Minus,
  Plus,
  Trash2,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { useQuoteCart } from "@/lib/store/quote-cart-store"

const UNITS = ["Cases", "Boxes", "Packs", "Pallets"]

export function QuoteCartDrawer() {
  const {
    items,
    totalItems,
    isOpen,
    setIsOpen,
    updateItem,
    removeItem,
    clearCart,
  } = useQuoteCart()

  function stepQuantity(sku: string, current: string, delta: number) {
    const parsed = parseInt(current, 10)
    const next = Math.max(1, (Number.isNaN(parsed) ? 1 : parsed) + delta)
    updateItem(sku, { quantity: String(next) })
  }

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetContent
        side="right"
        className="flex w-full flex-col p-0 sm:max-w-md"
      >
        <SheetHeader className="border-b border-border px-6 py-5">
          <div className="flex items-center justify-between gap-2 pr-6">
            <SheetTitle className="flex items-center gap-2 text-base font-semibold">
              <ClipboardList
                className="size-4.5 text-primary"
                aria-hidden="true"
              />
              <span>Quote List</span>
            </SheetTitle>
            <Badge variant="secondary" className="tabular-nums">
              {totalItems} {totalItems === 1 ? "SKU" : "SKUs"}
            </Badge>
          </div>
          <SheetDescription className="text-xs">
            Collect multiple items and submit one consolidated bulk quotation
            enquiry.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {items.length === 0 ? (
            <div className="flex h-full min-h-[240px] flex-col items-center justify-center gap-3 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-md bg-muted text-muted-foreground">
                <ClipboardList className="size-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Your quote list is empty
                </p>
                <p className="mt-1 max-w-[240px] text-xs text-muted-foreground">
                  Browse the equipment catalogue and click &ldquo;Request
                  Quote&rdquo; to build a multi-item RFQ.
                </p>
              </div>
              <Link
                href="/products"
                onClick={() => setIsOpen(false)}
                className="mt-1 inline-flex items-center gap-1.5 rounded-md border border-border px-4 py-2 text-xs font-semibold transition-colors hover:bg-muted"
              >
                <span>Browse Equipment</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <ul className="space-y-3">
              {items.map((item) => (
                <li
                  key={item.sku}
                  className="space-y-3 rounded-md border border-border bg-muted/30 p-3.5 transition-colors hover:bg-muted/50"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="block font-mono text-xs text-primary">
                        {item.sku}
                      </span>
                      <p className="text-sm leading-snug font-medium text-foreground">
                        {item.productName}
                      </p>
                      {item.variantLabel && (
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {item.variantLabel}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.sku)}
                      aria-label={`Remove ${item.productName}`}
                      className="shrink-0 cursor-pointer rounded-md p-1 text-muted-foreground transition-all hover:bg-destructive/10 hover:text-destructive active:scale-90"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {/* Quantity Stepper */}
                    <div className="flex h-8 items-center overflow-hidden rounded-md border border-input bg-background">
                      <button
                        type="button"
                        aria-label={`Decrease quantity for ${item.sku}`}
                        onClick={() =>
                          stepQuantity(item.sku, item.quantity, -1)
                        }
                        className="flex h-full w-7 shrink-0 cursor-pointer items-center justify-center text-muted-foreground transition-all hover:bg-muted hover:text-foreground active:scale-90"
                      >
                        <Minus className="size-3" aria-hidden="true" />
                      </button>
                      <Input
                        type="number"
                        min={1}
                        value={item.quantity}
                        aria-label={`Quantity for ${item.sku}`}
                        onChange={(e) =>
                          updateItem(item.sku, { quantity: e.target.value })
                        }
                        className="h-full rounded-none border-0 bg-transparent px-1 text-center text-xs tabular-nums focus-visible:ring-0"
                      />
                      <button
                        type="button"
                        aria-label={`Increase quantity for ${item.sku}`}
                        onClick={() => stepQuantity(item.sku, item.quantity, 1)}
                        className="flex h-full w-7 shrink-0 cursor-pointer items-center justify-center text-muted-foreground transition-all hover:bg-muted hover:text-foreground active:scale-90"
                      >
                        <Plus className="size-3" aria-hidden="true" />
                      </button>
                    </div>

                    <Select
                      value={item.unit}
                      onValueChange={(value) => {
                        if (value) {
                          updateItem(item.sku, { unit: value })
                        }
                      }}
                    >
                      <SelectTrigger
                        size="sm"
                        aria-label={`Unit for ${item.sku}`}
                        className="w-28 text-xs"
                      >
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
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <SheetFooter className="flex-col gap-2 border-t border-border px-6 py-4">
            <Link
              href="/request-quote"
              onClick={() => setIsOpen(false)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98]"
            >
              <span>Proceed to Bulk Enquiry</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              href="/catalogues/builder"
              onClick={() => setIsOpen(false)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-border bg-card px-5 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
            >
              <FileDown className="size-3.5" aria-hidden="true" />
              <span>Generate Custom Catalogue PDF</span>
            </Link>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={clearCart}
              className="w-full text-xs text-muted-foreground hover:text-destructive"
            >
              Clear Quote List
            </Button>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  )
}
