/** Canonical public site origin (no trailing slash). */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
  "https://lumera-medical.com"
).trim()

export const SITE_NAME = "Lumera Medical"
export const SITE_TAGLINE =
  "ISO 13485 certified medical equipment & institutional consumables"
export const SITE_DESCRIPTION =
  "Direct B2B catalogue of ISO 13485 certified syringes, CSSD sterilization consumables, consumer disposables, hospital linen, and surgical equipment for institutional procurement."

export const SITE_EMAIL = "tenders@lumera-medical.com"
export const SITE_PHONE = "+1-800-586-3721"

export function absoluteUrl(path = "/"): string {
  if (!path || path === "/") return SITE_URL
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`
}

export function absoluteAssetUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path
  return absoluteUrl(path.startsWith("/") ? path : `/${path}`)
}
