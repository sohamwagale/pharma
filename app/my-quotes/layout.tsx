import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "My Quotes & Orders",
  robots: { index: false, follow: false },
}

export default function MyQuotesLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
