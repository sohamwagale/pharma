import type { Metadata, Viewport } from "next"
import { Geist_Mono, Inter } from "next/font/google"

import "./globals.css"
import { ConvexClientProvider } from "@/components/providers/convex-client-provider"
import { SoftNavigationListener } from "@/components/providers/soft-navigation-listener"
import { JsonLd } from "@/components/seo/json-ld"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { getToken } from "@/lib/auth-server"
import { organizationJsonLd, websiteJsonLd } from "@/lib/seo"
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
  absoluteAssetUrl,
} from "@/lib/site"
import { AdminStoreProvider } from "@/lib/store/admin-store"
import { CartProvider } from "@/lib/store/cart-store"
import { QuoteCartProvider } from "@/lib/store/quote-cart-store"
import { cn } from "@/lib/utils"

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" })

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — B2B Medical & Pharmaceutical Equipment`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: "medical equipment",
  keywords: [
    "medical equipment",
    "B2B medical supplies",
    "ISO 13485",
    "CSSD sterilization",
    "surgical instruments",
    "hospital consumables",
    "institutional procurement",
    "syringes wholesale",
    "sterile disposables",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: `${SITE_NAME} — B2B Medical & Pharmaceutical Equipment`,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: absoluteAssetUrl("/images/soham/hero-landscape.jpg"),
        width: 1200,
        height: 630,
        alt: `${SITE_NAME} surgical and clinical equipment`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — B2B Medical & Pharmaceutical Equipment`,
    description: SITE_DESCRIPTION,
    images: [absoluteAssetUrl("/images/soham/hero-landscape.jpg")],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  icons: {
    icon: [{ url: "/images/soham/logo.svg", type: "image/svg+xml" }],
    apple: [{ url: "/images/soham/logo.svg" }],
  },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7fbfb" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1c1c" },
  ],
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
      <body className="min-h-dvh">
        <JsonLd data={organizationJsonLd()} />
        <JsonLd data={websiteJsonLd()} />
        <ThemeProvider>
          <ConvexClientProvider initialToken={initialToken ?? null}>
            <AdminStoreProvider>
              <CartProvider>
                <QuoteCartProvider>
                  <SoftNavigationListener />
                  {children}
                  <Toaster
                    position="bottom-center"
                    offset={{ bottom: "1.25rem" }}
                    mobileOffset={{ bottom: "5.5rem" }}
                  />
                </QuoteCartProvider>
              </CartProvider>
            </AdminStoreProvider>
          </ConvexClientProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
