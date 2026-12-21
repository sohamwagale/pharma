"use client"

import * as React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { AdminShell } from "@/components/admin/admin-shell"
import { ProductForm } from "@/components/admin/product-form"
import { useAdminStore } from "@/lib/store/admin-store"

export default function AdminEditProductPage() {
  const params = useParams<{ id: string }>()
  const { products } = useAdminStore()
  const product = products.find((p) => p.id === params.id)

  return (
    <AdminShell
      title={product ? `Edit ${product.sku}` : "Edit Product"}
      subtitleBadge="Catalogue Editor"
    >
      {product ? (
        <ProductForm mode="edit" initialProduct={product} />
      ) : (
        <div className="space-y-3 rounded-md border border-border bg-card p-8 text-center">
          <p className="text-base font-semibold text-foreground">
            Product not found in current session
          </p>
          <Link
            href="/admin/products"
            className="inline-block text-sm font-semibold text-primary hover:underline"
          >
            Return to Product Catalogue
          </Link>
        </div>
      )}
    </AdminShell>
  )
}
