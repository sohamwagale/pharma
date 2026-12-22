"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

export interface SlidingTabOption<T extends string> {
  value: T
  label: string
}

interface SlidingTabsProps<T extends string> {
  options: Array<SlidingTabOption<T>>
  value: T
  onChange: (value: T) => void
  ariaLabel?: string
  className?: string
}

export function SlidingTabs<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
}: SlidingTabsProps<T>) {
  const containerRef = React.useRef<HTMLDivElement | null>(null)
  const itemRefs = React.useRef<Record<string, HTMLButtonElement | null>>({})
  const [indicator, setIndicator] = React.useState<{
    left: number
    width: number
    ready: boolean
  }>({ left: 0, width: 0, ready: false })
  const [squish, setSquish] = React.useState(false)
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  const measure = React.useCallback((targetVal: string) => {
    const container = containerRef.current
    const el = itemRefs.current[targetVal]
    if (!container || !el) return
    setIndicator({
      left: el.offsetLeft,
      width: el.offsetWidth,
      ready: true,
    })
  }, [])

  React.useLayoutEffect(() => {
    measure(value)
    const onResize = () => measure(value)
    window.addEventListener("resize", onResize)
    return () => window.removeEventListener("resize", onResize)
  }, [value, options, measure])

  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  function handleSelect(val: T) {
    measure(val)
    setSquish(true)
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setSquish(false), 240)
    onChange(val)
  }

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "relative inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-border/60 bg-muted/60 p-1",
        className
      )}
    >
      <span
        aria-hidden="true"
        style={{
          width: `${indicator.width}px`,
          transform: `translate3d(${indicator.left}px, 0, 0) ${
            squish ? "scaleX(1.06) scaleY(0.88)" : "scaleX(1) scaleY(1)"
          }`,
          opacity: indicator.ready ? 1 : 0,
          transitionTimingFunction: "cubic-bezier(0.34, 1.48, 0.64, 1)",
        }}
        className="pointer-events-none absolute top-1 bottom-1 left-0 rounded-full bg-primary shadow-sm transition-[transform,width,opacity] duration-300"
      />
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            ref={(el) => {
              itemRefs.current[opt.value] = el
            }}
            onClick={() => handleSelect(opt.value)}
            className={cn(
              "relative z-10 cursor-pointer rounded-full px-4 py-1.5 text-xs font-medium whitespace-nowrap transition-[color,transform] duration-200 active:scale-[0.95] sm:text-sm",
              active
                ? "font-semibold text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}
