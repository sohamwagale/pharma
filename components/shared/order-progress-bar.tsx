"use client"

import { Check } from "lucide-react"
import type { OrderStatus } from "@/lib/types"
import { cn } from "@/lib/utils"

const STEPS: OrderStatus[] = [
  "Pending",
  "Confirmed",
  "Processing",
  "Shipped",
  "Delivered",
]

export function OrderProgressBar({ status }: { status: OrderStatus }) {
  if (status === "Cancelled") {
    return (
      <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive">
        Order Cancelled
      </div>
    )
  }

  const activeIdx = Math.max(0, STEPS.indexOf(status))

  return (
    <div className="w-full py-2">
      <div className="flex items-center justify-between gap-1">
        {STEPS.map((step, idx) => {
          const done = idx < activeIdx
          const current = idx === activeIdx
          return (
            <div key={step} className="flex flex-1 flex-col items-center gap-1.5">
              <div className="flex w-full items-center">
                <div
                  className={cn(
                    "h-0.5 flex-1",
                    idx === 0
                      ? "bg-transparent"
                      : idx <= activeIdx
                        ? "bg-primary"
                        : "bg-border"
                  )}
                />
                <span
                  className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold",
                    done
                      ? "border-primary bg-primary text-primary-foreground"
                      : current
                        ? "border-2 border-primary bg-background text-primary"
                        : "border-border bg-muted text-muted-foreground"
                  )}
                >
                  {done ? <Check className="size-3.5" aria-hidden="true" /> : idx + 1}
                </span>
                <div
                  className={cn(
                    "h-0.5 flex-1",
                    idx === STEPS.length - 1
                      ? "bg-transparent"
                      : idx < activeIdx
                        ? "bg-primary"
                        : "bg-border"
                  )}
                />
              </div>
              <span
                className={cn(
                  "text-center text-[10px] sm:text-[11px]",
                  current
                    ? "font-semibold text-primary"
                    : done
                      ? "font-medium text-foreground"
                      : "text-muted-foreground"
                )}
              >
                {step}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
