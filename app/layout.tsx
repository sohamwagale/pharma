import type { Metadata } from "next"
import { Geist_Mono, Inter } from "next/font/google"

import "./globals.css"
import { ConvexClientProvider } from "@/components/providers/convex-client-provider"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { getToken } from "@/lib/auth-server"
import { AdminStoreProvider } from "@/lib/store/admin-store"
import { QuoteCartProvider } from "@/lib/store/quote-cart-store"
import { cn } from "@/lib/utils"

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" })

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export const metadata: Metadata = {
  title: {
    default: "Lumera Medical — B2B Medical & Pharmaceutical Equipment",
    template: "%s | Lumera Medical",
  },
  description:
    "Direct B2B catalogue of ISO 13485 certified syringes, CSSD sterilization consumables, consumer disposables, hospital linen, and surgical equipment for institutional procurement.",
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const initialToken = await getToken().catch(() => undefined)

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "antialiased",
        fontMono.variable,
        "font-sans",
        inter.variable
      )}
    >
      <body>
        <ThemeProvider>
          <ConvexClientProvider initialToken={initialToken ?? null}>
            <AdminStoreProvider>
              <QuoteCartProvider>
                {children}
                <Toaster position="bottom-right" />
              </QuoteCartProvider>
            </AdminStoreProvider>
          </ConvexClientProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
