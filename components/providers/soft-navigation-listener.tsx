"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { LUMERA_NAVIGATE_EVENT } from "@/lib/soft-navigate"

export function SoftNavigationListener() {
  const router = useRouter()

  React.useEffect(() => {
    function onNavigate(event: Event) {
      const href = (event as CustomEvent<{ href?: string }>).detail?.href
      if (!href) return
      event.preventDefault()
      router.push(href)
    }

    window.addEventListener(LUMERA_NAVIGATE_EVENT, onNavigate)
    return () => window.removeEventListener(LUMERA_NAVIGATE_EVENT, onNavigate)
  }, [router])

  return null
}
