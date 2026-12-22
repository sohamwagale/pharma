"use client"

import * as React from "react"
import { toast } from "sonner"
import { softNavigate } from "@/lib/soft-navigate"

export interface CartItem {
  productId: string
  slug: string
  sku: string
  name: string
  image: string
  variantLabel?: string
  unitPrice: number
  currency: string
  quantity: number
  maxStock?: number
}

interface CartContextValue {
  items: CartItem[]
  itemCount: number
  subtotal: number
  addItem: (item: Omit<CartItem, "quantity"> & { quantity?: number }) => void
  updateQuantity: (
    productId: string,
    variantLabel: string | undefined,
    quantity: number
  ) => void
  removeItem: (productId: string, variantLabel?: string) => void
  clearCart: () => void
}

const STORAGE_KEY = "lumera_shop_cart_v1"

const CartContext = React.createContext<CartContextValue | null>(null)

function matchItem(
  item: CartItem,
  productId: string,
  variantLabel?: string
): boolean {
  return (
    item.productId === productId &&
    (item.variantLabel ?? "") === (variantLabel ?? "")
  )
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<CartItem[]>([])
  const [hydrated, setHydrated] = React.useState(false)

  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) {
          queueMicrotask(() => setItems(parsed))
        }
      }
    } catch {
      // Ignore storage errors
    } finally {
      queueMicrotask(() => setHydrated(true))
    }
  }, [])

  React.useEffect(() => {
    if (!hydrated) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch {
      // Ignore storage errors
    }
  }, [items, hydrated])

  const addItem = React.useCallback(
    (incoming: Omit<CartItem, "quantity"> & { quantity?: number }) => {
      const qtyToAdd = Math.max(1, Math.floor(incoming.quantity ?? 1))
      setItems((prev) => {
        const idx = prev.findIndex((i) =>
          matchItem(i, incoming.productId, incoming.variantLabel)
        )
        if (idx >= 0) {
          const existing = prev[idx]
          const nextQty = existing.quantity + qtyToAdd
          const capped =
            typeof existing.maxStock === "number"
              ? Math.min(nextQty, existing.maxStock)
              : nextQty
          const copy = [...prev]
          copy[idx] = { ...existing, quantity: capped }
          return copy
        }
        return [...prev, { ...incoming, quantity: qtyToAdd }]
      })
      toast.success("Added to cart", {
        description: `${incoming.name}${incoming.variantLabel ? ` · ${incoming.variantLabel}` : ""}`,
        action: {
          label: "Checkout",
          onClick: () => softNavigate("/checkout"),
        },
      })
    },
    []
  )

  const updateQuantity = React.useCallback(
    (productId: string, variantLabel: string | undefined, quantity: number) => {
      const next = Math.floor(quantity)
      if (next <= 0) {
        setItems((prev) =>
          prev.filter((i) => !matchItem(i, productId, variantLabel))
        )
        return
      }
      setItems((prev) =>
        prev.map((i) => {
          if (!matchItem(i, productId, variantLabel)) return i
          const capped =
            typeof i.maxStock === "number" ? Math.min(next, i.maxStock) : next
          return { ...i, quantity: Math.max(1, capped) }
        })
      )
    },
    []
  )

  const removeItem = React.useCallback(
    (productId: string, variantLabel?: string) => {
      setItems((prev) =>
        prev.filter((i) => !matchItem(i, productId, variantLabel))
      )
    },
    []
  )

  const clearCart = React.useCallback(() => {
    setItems([])
  }, [])

  const itemCount = React.useMemo(
    () => items.reduce((sum, i) => sum + i.quantity, 0),
    [items]
  )

  const subtotal = React.useMemo(
    () =>
      Math.round(
        items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0) * 100
      ) / 100,
    [items]
  )

  const value = React.useMemo<CartContextValue>(
    () => ({
      items,
      itemCount,
      subtotal,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [items, itemCount, subtotal, addItem, updateQuantity, removeItem, clearCart]
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartContextValue {
  const ctx = React.useContext(CartContext)
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider")
  }
  return ctx
}

export function formatMoney(amount: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(amount)
}
