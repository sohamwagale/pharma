"use client"

import { AdminShell } from "@/components/admin/admin-shell"
import { ProductForm } from "@/components/admin/product-form"

export default function AdminNewProductPage() {
  return (
    <AdminShell title="Add New Product SKU" subtitleBadge="Catalogue Editor">
      <ProductForm mode="create" />
    </AdminShell>
  )
}
