"use client"

import * as React from "react"
import { ArrowUp } from "lucide-react"
import { cn } from "@/lib/utils"

export function BackToTop() {
  const [visible, setVisible] = React.useState(false)

  React.useEffect(() => {
    let rafId: number | null = null
    const update = () => {
      rafId = null
      const next = window.scrollY > 420
      setVisible((prev) => (prev === next ? prev : next))
    }
    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(update)
      }
    }
    update()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", onScroll)
      if (rafId !== null) window.cancelAnimationFrame(rafId)
    }
  }, [])

  return (
    <button
      type="button"
      aria-label="Back to top"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className={cn(
        "fixed right-6 bottom-24 z-30 flex h-10 w-10 cursor-pointer items-center justify-center rounded-md border border-border bg-card/85 text-foreground shadow-md backdrop-blur-md transition-all duration-200 hover:border-primary hover:bg-primary hover:text-primary-foreground active:scale-90 sm:bottom-20",
        visible
          ? "pointer-events-auto translate-y-0 opacity-100"
          : "pointer-events-none translate-y-3 opacity-0"
      )}
    >
      <ArrowUp className="size-4" aria-hidden="true" />
    </button>
  )
}
