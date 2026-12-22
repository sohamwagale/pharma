import {
  SITE_DESCRIPTION,
  SITE_EMAIL,
  SITE_NAME,
  SITE_PHONE,
  SITE_TAGLINE,
  SITE_URL,
  absoluteAssetUrl,
  absoluteUrl,
} from "@/lib/site"

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "MedicalBusiness",
    "@id": `${SITE_URL}/#organization`,
    name: SITE_NAME,
    legalName: "Lumera Medical Pvt. Ltd.",
    url: SITE_URL,
    logo: absoluteAssetUrl("/images/soham/logo.svg"),
    image: absoluteAssetUrl("/images/soham/hero-landscape.jpg"),
    description: SITE_DESCRIPTION,
    email: SITE_EMAIL,
    telephone: SITE_PHONE,
    slogan: SITE_TAGLINE,
    areaServed: "Worldwide",
    medicalSpecialty: [
      "Surgical",
      "Sterilization",
      "HospitalConsumables",
    ],
    sameAs: [] as string[],
  }
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: SITE_NAME,
    url: SITE_URL,
    description: SITE_DESCRIPTION,
    publisher: { "@id": `${SITE_URL}/#organization` },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/products?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  }
}

export function breadcrumbJsonLd(
  items: Array<{ name: string; path?: string }>
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      ...(item.path
        ? { item: absoluteUrl(item.path) }
        : {}),
    })),
  }
}

export function productJsonLd(product: {
  name: string
  sku: string
  slug: string
  shortDescription: string
  fullDescription: string
  images: string[]
  categoryName: string
  complianceBadge: string
  price?: number
  currency?: string
  isDirectBuyable?: boolean
  stockQuantity?: number
  moq?: string
}) {
  const image = product.images[0]
    ? absoluteAssetUrl(product.images[0])
    : absoluteAssetUrl("/images/homepage_desktop/image_4.png")

  const offers =
    product.isDirectBuyable && typeof product.price === "number"
      ? {
          "@type": "Offer",
          url: absoluteUrl(`/products/${product.slug}`),
          priceCurrency: product.currency ?? "USD",
          price: product.price,
          availability:
            typeof product.stockQuantity === "number" &&
            product.stockQuantity <= 0
              ? "https://schema.org/PreOrder"
              : "https://schema.org/InStock",
          itemCondition: "https://schema.org/NewCondition",
        }
      : {
          "@type": "Offer",
          url: absoluteUrl(`/products/${product.slug}`),
          priceCurrency: product.currency ?? "USD",
          availability: "https://schema.org/InStock",
          itemCondition: "https://schema.org/NewCondition",
          description: `Institutional quote pricing. MOQ: ${product.moq ?? "See catalogue"}`,
        }

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.sku,
    mpn: product.sku,
    description: product.fullDescription || product.shortDescription,
    image: [image],
    brand: {
      "@type": "Brand",
      name: SITE_NAME,
    },
    category: product.categoryName,
    material: product.complianceBadge,
    url: absoluteUrl(`/products/${product.slug}`),
    offers,
  }
}

export function pageOpenGraph(input: {
  title: string
  description: string
  path: string
  image?: string
}) {
  return {
    title: input.title,
    description: input.description,
    url: absoluteUrl(input.path),
    siteName: SITE_NAME,
    locale: "en_US",
    type: "website" as const,
    images: [
      {
        url: absoluteAssetUrl(
          input.image ?? "/images/soham/hero-landscape.jpg"
        ),
        width: 1200,
        height: 630,
        alt: input.title,
      },
    ],
  }
}
