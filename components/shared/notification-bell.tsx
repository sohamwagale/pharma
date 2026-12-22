"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { useMutation, useQuery } from "convex/react"
import { Bell, CheckCheck } from "lucide-react"
import { api } from "@/convex/_generated/api"
import type { Id } from "@/convex/_generated/dataModel"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"

function timeAgo(iso: string): string {
  const diff = Math.max(0, Date.now() - new Date(iso).getTime())
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return "Just now"
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

export function NotificationBell({
  scope,
  enabled = true,
}: {
  scope: "buyer" | "admin"
  enabled?: boolean
}) {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)

  const buyerItems = useQuery(
    api.notifications.listMine,
    enabled && scope === "buyer" ? {} : "skip"
  )
  const adminItems = useQuery(
    api.notifications.listAdmin,
    enabled && scope === "admin" ? {} : "skip"
  )

  const dismiss = useMutation(api.notifications.dismiss)
  const dismissAll = useMutation(api.notifications.dismissAll)

  const items = scope === "admin" ? (adminItems ?? []) : (buyerItems ?? [])
  const unreadCount = items.length

  if (!enabled) return null

  function handleOpenItem(id: Id<"notifications">, link: string) {
    setOpen(false)
    void dismiss({ id }).catch(() => {})
    router.push(link)
  }

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger
        aria-label={`Notifications (${unreadCount} unread)`}
        title="Notifications"
        className="relative inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-border bg-card/70 text-foreground transition-transform outline-none hover:bg-card active:scale-90"
      >
        <Bell className="size-4" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-md bg-primary px-1 text-[10px] font-semibold text-primary-foreground tabular-nums">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        className="w-80 overflow-hidden p-0 sm:w-96"
      >
        <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
          <span className="text-xs font-semibold text-foreground">
            Notifications{" "}
            {unreadCount > 0 && (
              <span className="ml-1 text-muted-foreground">
                ({unreadCount} unread)
              </span>
            )}
          </span>
          {items.length > 0 && (
            <button
              type="button"
              onClick={() => void dismissAll({ scope })}
              className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
            >
              <CheckCheck className="size-3.5" aria-hidden="true" />
              <span>Clear all</span>
            </button>
          )}
        </div>

        <div className="max-h-80 divide-y divide-border overflow-y-auto">
          {items.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-muted-foreground">
              You&apos;re all caught up — no notifications yet.
            </p>
          ) : (
            items.map((item) => (
              <button
                key={item._id}
                type="button"
                onClick={() => void handleOpenItem(item._id, item.link)}
                className={cn(
                  "flex w-full cursor-pointer flex-col gap-0.5 px-3.5 py-2.5 text-left transition-colors hover:bg-muted/70",
                  !item.read && "bg-primary/5"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    {!item.read && (
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    )}
                    <span className="line-clamp-1">{item.title}</span>
                  </span>
                  <span className="shrink-0 text-[10px] text-muted-foreground tabular-nums">
                    {timeAgo(item.createdAt)}
                  </span>
                </div>
                <p className="line-clamp-2 text-[11px] text-muted-foreground">
                  {item.body}
                </p>
              </button>
            ))
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
