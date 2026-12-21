import type { Metadata } from "next"
import * as React from "react"

export const metadata: Metadata = {
  title: {
    default: "Lumera Admin Portal",
    template: "%s | Lumera Admin",
  },
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}
