"use client"

import * as React from "react"
import { toast } from "sonner"

export interface QuoteCartItem {
  sku: string
  productName: string
  variantLabel?: string
  categoryName?: string
  quantity: string
  unit: string
}

interface QuoteCartContextValue {
  items: QuoteCartItem[]
  totalItems: number
  isOpen: boolean
  setIsOpen: (open: boolean) => void
  addItem: (item: QuoteCartItem) => void
  updateItem: (sku: string, patch: Partial<QuoteCartItem>) => void
  removeItem: (sku: string) => void
  clearCart: () => void
}

const STORAGE_KEY = "lumera_quote_cart_v1"

const QuoteCartContext = React.createContext<QuoteCartContextValue | null>(null)

export function QuoteCartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<QuoteCartItem[]>([])
  const [isOpen, setIsOpen] = React.useState(false)
  const hydratedRef = React.useRef(false)

  React.useEffect(() => {
    if (hydratedRef.current) return
    hydratedRef.current = true
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) {
        queueMicrotask(() => setItems(parsed))
      }
    } catch {
      // Ignore malformed storage
    }
  }, [])

  React.useEffect(() => {
    if (!hydratedRef.current) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch {
      // Ignore quota errors
    }
  }, [items])

  const addItem = React.useCallback((incoming: QuoteCartItem) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.sku === incoming.sku)
      if (existing) {
        const nextQty =
          (Number(existing.quantity) || 1) + (Number(incoming.quantity) || 1)
        return prev.map((i) =>
          i.sku === incoming.sku ? { ...i, quantity: String(nextQty) } : i
        )
      }
      return [...prev, incoming]
    })
    toast.success(`Added ${incoming.sku} to Quote List`, {
      description: `${incoming.productName} is ready for bulk quotation.`,
      action: {
        label: "View list",
        onClick: () => setIsOpen(true),
      },
    })
  }, [])

  const updateItem = React.useCallback(
    (sku: string, patch: Partial<QuoteCartItem>) => {
      setItems((prev) =>
        prev.map((item) => (item.sku === sku ? { ...item, ...patch } : item))
      )
    },
    []
  )

  const removeItem = React.useCallback((sku: string) => {
    setItems((prev) => prev.filter((item) => item.sku !== sku))
  }, [])

  const clearCart = React.useCallback(() => {
    setItems([])
  }, [])

  const value = React.useMemo<QuoteCartContextValue>(
    () => ({
      items,
      totalItems: items.length,
      isOpen,
      setIsOpen,
      addItem,
      updateItem,
      removeItem,
      clearCart,
    }),
    [items, isOpen, addItem, updateItem, removeItem, clearCart]
  )

  return (
    <QuoteCartContext.Provider value={value}>
      {children}
    </QuoteCartContext.Provider>
  )
}

export function useQuoteCart(): QuoteCartContextValue {
  const ctx = React.useContext(QuoteCartContext)
  if (!ctx) {
    throw new Error("useQuoteCart must be used within QuoteCartProvider")
  }
  return ctx
}
