"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import styles from "./motion.module.css"

interface ScrollRevealProps {
  children: React.ReactNode
  delayMs?: number
  className?: string
}

// Single shared IntersectionObserver across all ScrollReveal instances on the page
let sharedObserver: IntersectionObserver | null = null
const callbackMap = new WeakMap<Element, () => void>()

function getSharedObserver(): IntersectionObserver | null {
  if (typeof window === "undefined" || !("IntersectionObserver" in window)) {
    return null
  }
  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const cb = callbackMap.get(entry.target)
            if (cb) {
              cb()
              callbackMap.delete(entry.target)
            }
            sharedObserver?.unobserve(entry.target)
          }
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
    )
  }
  return sharedObserver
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
    if (!node || visible) return

    const observer = getSharedObserver()
    if (!observer) {
      queueMicrotask(() => setVisible(true))
      return
    }

    callbackMap.set(node, () => setVisible(true))
    observer.observe(node)

    return () => {
      callbackMap.delete(node)
      observer.unobserve(node)
    }
  }, [visible])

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
