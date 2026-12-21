"use client"

import * as React from "react"
import { Check, Copy } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

interface CopySkuButtonProps {
  sku: string
  className?: string
  showLabel?: boolean
}

export function CopySkuButton({
  sku,
  className,
  showLabel = false,
}: CopySkuButtonProps) {
  const [copied, setCopied] = React.useState(false)
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  async function handleCopy(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    try {
      await navigator.clipboard.writeText(sku)
      setCopied(true)
      toast.success(`Copied SKU ${sku}`)
      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => setCopied(false), 1800)
    } catch {
      toast.error("Could not copy SKU to clipboard")
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={`Copy ${sku}`}
      aria-label={`Copy SKU ${sku}`}
      className={cn(
        "inline-flex cursor-pointer items-center gap-1 font-mono text-xs text-muted-foreground transition-colors hover:text-primary",
        className
      )}
    >
      {showLabel && <span className="tabular-nums">{sku}</span>}
      {copied ? (
        <Check className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
      ) : (
        <Copy className="size-3.5 shrink-0 opacity-70" aria-hidden="true" />
      )}
    </button>
  )
}
