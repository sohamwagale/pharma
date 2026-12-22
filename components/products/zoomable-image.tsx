"use client"

import * as React from "react"
import Image from "next/image"
import { Minus, Move, Plus } from "lucide-react"
import { cn } from "@/lib/utils"

const MIN_SCALE = 1
const MAX_SCALE = 5
const ZOOM_STEP = 0.5
const DOUBLE_CLICK_SCALE = 2.5

type Offset = { x: number; y: number }
type ViewState = { scale: number; offset: Offset }
type Point = { x: number; y: number }

const INITIAL_VIEW: ViewState = { scale: MIN_SCALE, offset: { x: 0, y: 0 } }

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

function clampOffset(offset: Offset, scale: number, rect?: DOMRect): Offset {
  if (scale <= MIN_SCALE || !rect) return { x: 0, y: 0 }
  const maxX = ((scale - 1) * rect.width) / 2
  const maxY = ((scale - 1) * rect.height) / 2
  return {
    x: clamp(offset.x, -maxX, maxX),
    y: clamp(offset.y, -maxY, maxY),
  }
}

function zoomView(
  prev: ViewState,
  targetScale: number,
  rect?: DOMRect,
  focal?: Offset
): ViewState {
  const scale = clamp(targetScale, MIN_SCALE, MAX_SCALE)
  if (scale === prev.scale) return prev
  if (scale === MIN_SCALE) return INITIAL_VIEW

  let offset = prev.offset
  if (focal) {
    // Keep the point under the cursor fixed while scaling around it.
    const ratio = scale / prev.scale
    offset = {
      x: prev.offset.x * ratio + focal.x * (1 - ratio),
      y: prev.offset.y * ratio + focal.y * (1 - ratio),
    }
  }

  return { scale, offset: clampOffset(offset, scale, rect) }
}

interface ZoomableImageProps {
  src: string
  alt: string
  className?: string
  /** Overlay content (e.g. gallery navigation arrows) above the image. */
  children?: React.ReactNode
}

export function ZoomableImage({
  src,
  alt,
  className,
  children,
}: ZoomableImageProps) {
  const stageRef = React.useRef<HTMLDivElement>(null)
  const pointersRef = React.useRef(new Map<number, Point>())
  const dragStartRef = React.useRef<{
    pointerId: number
    clientX: number
    clientY: number
    offset: Offset
  } | null>(null)
  const pinchStartRef = React.useRef<{
    distance: number
    focal: Offset
    view: ViewState
  } | null>(null)
  const [view, setView] = React.useState<ViewState>(INITIAL_VIEW)
  const [isDragging, setIsDragging] = React.useState(false)
  const [animate, setAnimate] = React.useState(true)

  const isZoomed = view.scale > MIN_SCALE

  const getRect = React.useCallback(
    () => stageRef.current?.getBoundingClientRect(),
    []
  )

  const getFocalOffset = React.useCallback(
    (clientX: number, clientY: number): Offset | undefined => {
      const rect = getRect()
      if (!rect) return undefined
      return {
        x: clientX - (rect.left + rect.width / 2),
        y: clientY - (rect.top + rect.height / 2),
      }
    },
    [getRect]
  )

  const applyZoom = React.useCallback(
    (targetScale: number, focal?: Offset, smooth = true) => {
      setAnimate(smooth)
      setView((prev) => zoomView(prev, targetScale, getRect(), focal))
    },
    [getRect]
  )

  const zoomBy = React.useCallback(
    (delta: number) => {
      setAnimate(true)
      setView((prev) => zoomView(prev, prev.scale + delta, getRect()))
    },
    [getRect]
  )

  const resetZoom = React.useCallback(() => {
    setAnimate(true)
    setView(INITIAL_VIEW)
  }, [])

  // Native non-passive wheel listener so zooming does not scroll the page.
  React.useEffect(() => {
    const stage = stageRef.current
    if (!stage) return

    function handleWheel(event: WheelEvent) {
      const rect = stageRef.current?.getBoundingClientRect()
      if (!rect) return
      event.preventDefault()
      const focal = {
        x: event.clientX - (rect.left + rect.width / 2),
        y: event.clientY - (rect.top + rect.height / 2),
      }
      const factor = Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.0015))
      setAnimate(false)
      setView((prev) => zoomView(prev, prev.scale * factor, rect, focal))
    }

    stage.addEventListener("wheel", handleWheel, { passive: false })
    return () => stage.removeEventListener("wheel", handleWheel)
  }, [])

  React.useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "+" || event.key === "=") {
        event.preventDefault()
        zoomBy(ZOOM_STEP)
      } else if (event.key === "-" || event.key === "_") {
        event.preventDefault()
        zoomBy(-ZOOM_STEP)
      } else if (event.key === "0") {
        event.preventDefault()
        resetZoom()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [resetZoom, zoomBy])

  function getPinchMetrics(): { distance: number; focal: Offset } | null {
    const points = Array.from(pointersRef.current.values())
    const rect = getRect()
    if (points.length < 2 || !rect) return null
    const [a, b] = points
    return {
      distance: Math.hypot(b.x - a.x, b.y - a.y),
      focal: {
        x: (a.x + b.x) / 2 - (rect.left + rect.width / 2),
        y: (a.y + b.y) / 2 - (rect.top + rect.height / 2),
      },
    }
  }

  function handleDoubleClick(event: React.MouseEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest("button")) return
    applyZoom(
      view.scale > MIN_SCALE ? MIN_SCALE : DOUBLE_CLICK_SCALE,
      getFocalOffset(event.clientX, event.clientY)
    )
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest("button")) return
    event.currentTarget.setPointerCapture(event.pointerId)
    pointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    })

    const pinch = getPinchMetrics()
    if (pinch) {
      setAnimate(false)
      pinchStartRef.current = { ...pinch, view }
      dragStartRef.current = null
      setIsDragging(false)
      return
    }

    if (!isZoomed || event.button !== 0) return
    dragStartRef.current = {
      pointerId: event.pointerId,
      clientX: event.clientX,
      clientY: event.clientY,
      offset: view.offset,
    }
    setIsDragging(true)
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!pointersRef.current.has(event.pointerId)) return
    pointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    })

    const pinch = getPinchMetrics()
    const start = pinchStartRef.current
    if (pinch && start) {
      if (pinch.distance < 1) return
      const scale = clamp(
        start.view.scale * (pinch.distance / start.distance),
        MIN_SCALE,
        MAX_SCALE
      )
      if (scale === MIN_SCALE) {
        setView(INITIAL_VIEW)
        return
      }
      const contentX = (start.focal.x - start.view.offset.x) / start.view.scale
      const contentY = (start.focal.y - start.view.offset.y) / start.view.scale
      setView({
        scale,
        offset: clampOffset(
          {
            x: pinch.focal.x - scale * contentX,
            y: pinch.focal.y - scale * contentY,
          },
          scale,
          getRect()
        ),
      })
      return
    }

    const drag = dragStartRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    setView((prev) => ({
      scale: prev.scale,
      offset: clampOffset(
        {
          x: drag.offset.x + event.clientX - drag.clientX,
          y: drag.offset.y + event.clientY - drag.clientY,
        },
        prev.scale,
        getRect()
      ),
    }))
  }

  function handlePointerEnd(event: React.PointerEvent<HTMLDivElement>) {
    pointersRef.current.delete(event.pointerId)
    if (pointersRef.current.size < 2) pinchStartRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    if (dragStartRef.current?.pointerId !== event.pointerId) return
    dragStartRef.current = null
    setIsDragging(false)
  }

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div
        ref={stageRef}
        onDoubleClick={handleDoubleClick}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        className={cn(
          "relative mx-auto aspect-[4/3] max-h-[calc(100dvh-9rem)] w-full max-w-[calc((100dvh-9rem)*4/3)] touch-none overflow-hidden rounded-lg bg-muted select-none",
          isZoomed
            ? isDragging
              ? "cursor-grabbing"
              : "cursor-grab"
            : "cursor-zoom-in"
        )}
      >
        <div
          className="relative h-full w-full will-change-transform"
          style={{
            transform: `translate3d(${view.offset.x}px, ${view.offset.y}px, 0) scale(${view.scale})`,
            transition:
              animate && !isDragging ? "transform 180ms ease-out" : "none",
          }}
        >
          <Image
            src={src}
            alt={alt}
            fill
            sizes="90vw"
            priority
            draggable={false}
            className="object-contain dark:brightness-95"
          />
        </div>
        {children}
      </div>

      <div className="mx-auto flex w-full max-w-[calc((100dvh-9rem)*4/3)] flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => zoomBy(-ZOOM_STEP)}
            disabled={!isZoomed}
            aria-label="Zoom out"
            className="flex size-8 cursor-pointer items-center justify-center rounded-md border border-border bg-card text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Minus className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={resetZoom}
            disabled={!isZoomed}
            aria-label="Reset zoom to fit"
            title="Reset zoom"
            className="h-8 min-w-12 cursor-pointer rounded-md border border-border bg-card px-2 font-mono text-foreground tabular-nums transition-colors hover:bg-muted disabled:cursor-default disabled:opacity-70"
          >
            {Math.round(view.scale * 100)}%
          </button>
          <button
            type="button"
            onClick={() => zoomBy(ZOOM_STEP)}
            disabled={view.scale >= MAX_SCALE}
            aria-label="Zoom in"
            className="flex size-8 cursor-pointer items-center justify-center rounded-md border border-border bg-card text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="size-4" aria-hidden="true" />
          </button>
        </div>
        <span className="hidden items-center gap-1.5 sm:inline-flex">
          <Move className="size-3.5" aria-hidden="true" />
          Scroll or double-click to zoom · Drag to pan · + / − / 0 keys
        </span>
      </div>
    </div>
  )
}
