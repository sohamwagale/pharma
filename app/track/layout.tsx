import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Track Order",
  description: "Track institutional order status with your Lumera order number.",
  robots: { index: false, follow: false },
  alternates: { canonical: "/track" },
}

export default function TrackLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
