"use client"

import Image from "next/image"
import Link from "next/link"
import { useAdminStore } from "@/lib/store/admin-store"

export function PublicFooter() {
  const { categories } = useAdminStore()
  const publishedCategories = categories.filter((c) => c.status === "Published")

  return (
    <footer className="mx-auto w-full max-w-[1240px] px-5 pt-16 pb-10 sm:px-6">
      <div className="grid grid-cols-2 gap-10 border-b border-border pb-12 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="col-span-2 lg:col-span-1">
          <Link
            href="/"
            className="mb-4 inline-flex items-center gap-2.5 text-lg font-semibold tracking-wide text-foreground"
          >
            <Image src="/images/soham/logo.svg" alt="" width={26} height={26} />
            <span>LUMERA</span>
          </Link>
          <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
            Precision surgical instruments, clinical machines and pharmaceutical
            supplies for modern healthcare.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 text-sm">
          <h4 className="mb-2 text-xs font-semibold tracking-widest text-muted-foreground uppercase">
            Equipment
          </h4>
          {publishedCategories.map((cat) => (
            <Link
              key={cat.id}
              href={`/products?category=${encodeURIComponent(cat.slug)}`}
              className="transition-colors hover:text-primary"
            >
              {cat.name}
            </Link>
          ))}
        </div>

        <div className="flex flex-col gap-2.5 text-sm">
          <h4 className="mb-2 text-xs font-semibold tracking-widest text-muted-foreground uppercase">
            Resources
          </h4>
          <Link
            href="/catalogues"
            className="transition-colors hover:text-primary"
          >
            PDF Catalogues
          </Link>
          <Link
            href="/products"
            className="transition-colors hover:text-primary"
          >
            All Products
          </Link>
          <Link
            href="/request-quote"
            className="transition-colors hover:text-primary"
          >
            Request a Quote
          </Link>
          <Link
            href="/my-quotes"
            className="transition-colors hover:text-primary"
          >
            My Quotes
          </Link>
        </div>

        <div className="flex flex-col gap-2.5 text-sm">
          <h4 className="mb-2 text-xs font-semibold tracking-widest text-muted-foreground uppercase">
            Company
          </h4>
          <Link href="/about" className="transition-colors hover:text-primary">
            About Us
          </Link>
          <Link
            href="/contact"
            className="transition-colors hover:text-primary"
          >
            Contact
          </Link>
          <Link
            href="/admin/login"
            className="transition-colors hover:text-primary"
          >
            Admin Portal
          </Link>
        </div>
      </div>

      <div className="flex flex-col justify-between gap-4 pt-7 text-xs text-muted-foreground sm:flex-row">
        <span>© 2026 Lumera Medical Pvt. Ltd. All rights reserved.</span>
        <span className="max-w-lg sm:text-right">
          Medical devices must be used by or under the supervision of qualified
          healthcare professionals. Product availability and specifications may
          vary by region and regulatory approval.
        </span>
      </div>
    </footer>
  )
}
