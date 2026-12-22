export const LUMERA_NAVIGATE_EVENT = "lumera:navigate"

/** Soft client-side navigation via Next router (falls back to assign). */
export function softNavigate(href: string) {
  if (typeof window === "undefined") return
  const notHandled = window.dispatchEvent(
    new CustomEvent(LUMERA_NAVIGATE_EVENT, {
      detail: { href },
      cancelable: true,
    })
  )
  // Listeners call preventDefault() when they route. If nobody did, hard navigate.
  if (notHandled) {
    window.location.assign(href)
  }
}
