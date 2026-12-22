"use client"

import * as React from "react"
import { useMutation, useQuery } from "convex/react"
import {
  Clock,
  Download,
  FileText,
  MessageSquare,
  Send,
  Trash2,
  Upload,
} from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { api } from "@/convex/_generated/api"
import type { Id } from "@/convex/_generated/dataModel"
import { cn } from "@/lib/utils"

type DocType = "Invoice" | "CoA" | "Packing Slip" | "Quote PDF" | "Other"

const DOC_TYPES: DocType[] = [
  "Invoice",
  "CoA",
  "Packing Slip",
  "Quote PDF",
  "Other",
]

function formatTimestamp(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function EntityCollaboration({
  entityType,
  entityId,
  isAdmin = false,
}: {
  entityType: "enquiry" | "order"
  entityId: string
  isAdmin?: boolean
}) {
  const events = useQuery(api.timeline.listEvents, { entityType, entityId })
  const messages = useQuery(api.timeline.listMessages, { entityType, entityId })
  const documents = useQuery(api.timeline.listDocuments, {
    entityType,
    entityId,
  })

  const postMessage = useMutation(api.timeline.postMessage)
  const generateUploadUrl = useMutation(api.files.generateUploadUrl)
  const attachDocument = useMutation(api.timeline.attachDocument)
  const removeDocument = useMutation(api.timeline.removeDocument)

  const [messageText, setMessageText] = React.useState("")
  const [sending, setSending] = React.useState(false)

  const [docType, setDocType] = React.useState<DocType>("Invoice")
  const [docTitle, setDocTitle] = React.useState("")
  const [uploading, setUploading] = React.useState(false)
  const fileInputRef = React.useRef<HTMLInputElement | null>(null)

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault()
    if (!messageText.trim()) return
    setSending(true)
    try {
      await postMessage({ entityType, entityId, body: messageText.trim() })
      setMessageText("")
      toast.success("Message sent")
    } catch (err) {
      toast.error("Could not send message", {
        description: err instanceof Error ? err.message : undefined,
      })
    } finally {
      setSending(false)
    }
  }

  async function handleUploadFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const uploadUrl = await generateUploadUrl({})
      const res = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": file.type || "application/octet-stream" },
        body: file,
      })
      if (!res.ok) throw new Error("Upload failed")
      const { storageId } = (await res.json()) as { storageId: Id<"_storage"> }

      await attachDocument({
        entityType,
        entityId,
        docType,
        title: docTitle.trim() || file.name,
        storageId,
        fileName: file.name,
      })
      setDocTitle("")
      if (fileInputRef.current) fileInputRef.current.value = ""
      toast.success(`${docType} attached`)
    } catch (err) {
      toast.error("Failed to upload document", {
        description: err instanceof Error ? err.message : undefined,
      })
    } finally {
      setUploading(false)
    }
  }

  async function handleRemoveDoc(id: Id<"documents">) {
    try {
      await removeDocument({ id })
      toast.success("Document removed")
    } catch (err) {
      toast.error("Could not remove document", {
        description: err instanceof Error ? err.message : undefined,
      })
    }
  }

  return (
    <Tabs defaultValue="timeline" className="w-full">
      <TabsList className="grid w-full grid-cols-3">
        <TabsTrigger value="timeline" className="gap-1.5 text-xs">
          <Clock className="size-3.5" aria-hidden="true" />
          <span>Timeline ({events?.length ?? 0})</span>
        </TabsTrigger>
        <TabsTrigger value="messages" className="gap-1.5 text-xs">
          <MessageSquare className="size-3.5" aria-hidden="true" />
          <span>Messages ({messages?.length ?? 0})</span>
        </TabsTrigger>
        <TabsTrigger value="documents" className="gap-1.5 text-xs">
          <FileText className="size-3.5" aria-hidden="true" />
          <span>Docs ({documents?.length ?? 0})</span>
        </TabsTrigger>
      </TabsList>

      {/* Activity Timeline */}
      <TabsContent value="timeline" className="mt-4">
        {!events || events.length === 0 ? (
          <p className="rounded-md border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
            No activity recorded yet.
          </p>
        ) : (
          <ol className="relative space-y-4 border-l border-border pl-4">
            {events.map((ev) => (
              <li key={ev._id} className="relative">
                <span className="absolute top-1.5 -left-[21px] h-2.5 w-2.5 rounded-full border-2 border-card bg-primary" />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="outline" className="text-[11px]">
                    {ev.status}
                  </Badge>
                  <span className="text-[11px] text-muted-foreground tabular-nums">
                    {formatTimestamp(ev.createdAt)}
                  </span>
                </div>
                {ev.note && (
                  <p className="mt-1 text-xs text-foreground">{ev.note}</p>
                )}
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  by {ev.actorName}
                </p>
              </li>
            ))}
          </ol>
        )}
      </TabsContent>

      {/* Two-way Message Thread */}
      <TabsContent value="messages" className="mt-4 space-y-3">
        <div className="max-h-64 space-y-2.5 overflow-y-auto rounded-md border border-border bg-muted/20 p-3">
          {!messages || messages.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              No messages yet. Start a conversation below.
            </p>
          ) : (
            messages.map((msg) => {
              const mine = isAdmin
                ? msg.senderRole === "admin"
                : msg.senderRole === "buyer"
              return (
                <div
                  key={msg._id}
                  className={cn(
                    "flex flex-col gap-0.5 rounded-md border px-3 py-2 text-xs",
                    mine
                      ? "ml-6 border-primary/30 bg-primary/5"
                      : "mr-6 border-border bg-card"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">
                      {msg.senderName}{" "}
                      <span className="font-normal text-muted-foreground">
                        ({msg.senderRole === "admin" ? "Team" : "Buyer"})
                      </span>
                    </span>
                    <span className="text-[10px] text-muted-foreground tabular-nums">
                      {formatTimestamp(msg.createdAt)}
                    </span>
                  </div>
                  <p className="whitespace-pre-wrap text-foreground">
                    {msg.body}
                  </p>
                </div>
              )
            })
          )}
        </div>

        <form onSubmit={handleSendMessage} className="flex gap-2">
          <Input
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            placeholder={
              isAdmin
                ? "Reply to buyer (sends notification)..."
                : "Ask a question or request a revision..."
            }
            className="h-9 text-xs"
          />
          <Button
            type="submit"
            size="sm"
            disabled={sending || !messageText.trim()}
            className="h-9 shrink-0 gap-1.5"
          >
            <Send className="size-3.5" aria-hidden="true" />
            <span>Send</span>
          </Button>
        </form>
      </TabsContent>

      {/* Compliance Docs & Invoices */}
      <TabsContent value="documents" className="mt-4 space-y-3">
        {isAdmin && (
          <div className="flex flex-col gap-2 rounded-md border border-border bg-muted/30 p-3 sm:flex-row sm:items-center">
            <Select
              value={docType}
              onValueChange={(v) => setDocType(v as DocType)}
            >
              <SelectTrigger className="h-9 w-full text-xs sm:w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DOC_TYPES.map((dt) => (
                  <SelectItem key={dt} value={dt} className="text-xs">
                    {dt}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              placeholder="Title (e.g. Lot CoA #2026-41)"
              className="h-9 flex-1 text-xs"
            />
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleUploadFile}
              className="hidden"
              accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xlsx,.csv"
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="h-9 shrink-0 gap-1.5 text-xs"
            >
              <Upload className="size-3.5" aria-hidden="true" />
              <span>{uploading ? "Uploading..." : "Attach File"}</span>
            </Button>
          </div>
        )}

        {!documents || documents.length === 0 ? (
          <p className="rounded-md border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
            No documents attached yet (Invoices, CoAs, Packing Slips).
          </p>
        ) : (
          <div className="divide-y divide-border rounded-md border border-border">
            {documents.map((doc) => (
              <div
                key={doc._id}
                className="flex items-center justify-between gap-3 px-3 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="text-[10px]">
                      {doc.docType}
                    </Badge>
                    <span className="truncate font-semibold text-foreground">
                      {doc.title}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                    {doc.fileName} · uploaded {formatTimestamp(doc.createdAt)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {doc.url && (
                    <a
                      href={doc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-8 items-center gap-1 rounded-md border border-border px-2.5 text-[11px] font-semibold text-foreground hover:bg-muted"
                    >
                      <Download className="size-3" aria-hidden="true" />
                      <span>Download</span>
                    </a>
                  )}
                  {isAdmin && (
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label="Remove document"
                      onClick={() => void handleRemoveDoc(doc._id)}
                      className="h-8 w-8 text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </TabsContent>
    </Tabs>
  )
}
