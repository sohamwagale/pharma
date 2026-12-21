"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import styles from "./motion.module.css"

interface ScrollRevealProps {
  children: React.ReactNode
  delayMs?: number
  className?: string
}

export function ScrollReveal({
  children,
  delayMs = 0,
  className,
}: ScrollRevealProps) {
  const ref = React.useRef<HTMLDivElement | null>(null)
  const [visible, setVisible] = React.useState(false)

  React.useEffect(() => {
    const node = ref.current
    if (!node) return

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true)
          io.disconnect()
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
    )
    io.observe(node)
    return () => io.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      style={delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={cn(
        styles.revealBase,
        visible && styles.revealVisible,
        className
      )}
    >
      {children}
    </div>
  )
}
