"use client"

import * as React from "react"
import { CheckCircle2, Mail, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { AdminShell } from "@/components/admin/admin-shell"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useAdminStore } from "@/lib/store/admin-store"
import type { ContactMessageStatus } from "@/lib/types"
import { cn } from "@/lib/utils"

const STATUS_TABS: Array<"all" | ContactMessageStatus> = [
  "all",
  "New",
  "Read",
  "Resolved",
]

function statusVariant(status: ContactMessageStatus) {
  switch (status) {
    case "New":
      return "secondary" as const
    case "Resolved":
      return "default" as const
    default:
      return "outline" as const
  }
}

export default function AdminMessagesPage() {
  const { contactMessages, updateContactMessageStatus, deleteContactMessage } =
    useAdminStore()
  const [activeTab, setActiveTab] = React.useState<
    "all" | ContactMessageStatus
  >("all")
  const [searchQuery, setSearchQuery] = React.useState("")

  const newCount = contactMessages.filter((m) => m.status === "New").length

  const filtered = contactMessages.filter((msg) => {
    const matchesTab = activeTab === "all" || msg.status === activeTab
    const q = searchQuery.trim().toLowerCase()
    const matchesSearch =
      !q ||
      msg.name.toLowerCase().includes(q) ||
      msg.email.toLowerCase().includes(q) ||
      msg.organization.toLowerCase().includes(q) ||
      msg.message.toLowerCase().includes(q)
    return matchesTab && matchesSearch
  })

  function handleStatus(id: string, status: ContactMessageStatus) {
    updateContactMessageStatus(id, status)
    toast.success(`Message marked as ${status}`)
  }

  function handleDelete(id: string, name: string) {
    deleteContactMessage(id)
    toast.success(`Deleted message from ${name}`)
  }

  return (
    <AdminShell
      title="Contact Messages"
      subtitleBadge={`${newCount} Unread`}
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Search sender, org, or text..."
    >
      <div className="space-y-6">
        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_TABS.map((tab) => {
            const count =
              tab === "all"
                ? contactMessages.length
                : contactMessages.filter((m) => m.status === tab).length
            const active = activeTab === tab
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={cn(
                  "h-9 rounded-md px-4 text-xs font-semibold transition-colors",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "border border-border bg-card text-foreground hover:bg-muted"
                )}
              >
                {tab === "all" ? `All (${count})` : `${tab} (${count})`}
              </button>
            )
          })}
        </div>

        {/* Messages Grid */}
        {filtered.length === 0 ? (
          <div className="space-y-2 rounded-md border border-border bg-card p-10 text-center">
            <Mail
              className="mx-auto size-8 text-muted-foreground"
              aria-hidden="true"
            />
            <p className="font-semibold text-foreground">No messages found</p>
            <p className="text-xs text-muted-foreground">
              Submissions from the public Contact page will appear here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filtered.map((msg) => (
              <article
                key={msg.id}
                className="flex flex-col justify-between gap-4 rounded-md border border-border bg-card p-5"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-base font-semibold text-foreground">
                        {msg.organization}
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        {msg.name} ·{" "}
                        <a
                          href={`mailto:${msg.email}`}
                          className="text-primary hover:underline"
                        >
                          {msg.email}
                        </a>
                      </p>
                    </div>
                    <Badge variant={statusVariant(msg.status)}>
                      {msg.status}
                    </Badge>
                  </div>
                  <p className="text-sm leading-relaxed whitespace-pre-line text-foreground/90">
                    {msg.message}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                  <span className="text-xs text-muted-foreground">
                    {msg.submittedAt}
                  </span>
                  <div className="flex items-center gap-2">
                    {msg.status !== "Read" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleStatus(msg.id, "Read")}
                        className="h-7 rounded-md text-xs"
                      >
                        Mark Read
                      </Button>
                    )}
                    {msg.status !== "Resolved" && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => handleStatus(msg.id, "Resolved")}
                        className="h-7 gap-1 rounded-md text-xs"
                      >
                        <CheckCircle2 className="size-3" aria-hidden="true" />
                        Resolve
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete message from ${msg.name}`}
                      onClick={() => handleDelete(msg.id, msg.name)}
                      className="h-7 w-7 rounded-md text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  )
}
