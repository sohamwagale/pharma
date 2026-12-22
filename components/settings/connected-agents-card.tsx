"use client"

import * as React from "react"
import { useAction, useMutation, useQuery } from "convex/react"
import { Bot, Check, Copy, KeyRound, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { api } from "@/convex/_generated/api"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const AVAILABLE_SCOPES = [
  { id: "catalog:read", label: "Browse products, categories & catalogues" },
  { id: "enquiries:read", label: "View your RFQ enquiries & quotes" },
  { id: "enquiries:write", label: "Submit new B2B RFQ enquiries" },
  { id: "orders:read", label: "View your orders & shipment tracking" },
]

export function ConnectedAgentsCard() {
  const connections = useQuery(api.mcp.listConnections)
  const revokeConnection = useMutation(api.mcp.revokeConnection)
  const createApiKey = useAction(api.mcp.createApiKey)

  const convexSiteUrl = process.env.NEXT_PUBLIC_CONVEX_SITE_URL ?? ""
  const mcpUrl = convexSiteUrl ? `${convexSiteUrl.replace(/\/$/, "")}/mcp` : ""

  const [keyName, setKeyName] = React.useState("")
  const [selectedScopes, setSelectedScopes] = React.useState<string[]>(
    AVAILABLE_SCOPES.map((s) => s.id)
  )
  const [creating, setCreating] = React.useState(false)
  const [createdKey, setCreatedKey] = React.useState<{
    apiKey: string
    url: string
  } | null>(null)
  const [copiedField, setCopiedField] = React.useState<string | null>(null)

  async function copyText(text: string, field: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedField(field)
      setTimeout(() => setCopiedField((prev) => (prev === field ? null : prev)), 2000)
    } catch {
      toast.error("Failed to copy to clipboard")
    }
  }

  function toggleScope(scopeId: string, checked: boolean) {
    setSelectedScopes((prev) =>
      checked
        ? prev.includes(scopeId)
          ? prev
          : [...prev, scopeId]
        : prev.filter((id) => id !== scopeId)
    )
  }

  async function handleCreateKey(e: React.FormEvent) {
    e.preventDefault()
    if (!keyName.trim()) {
      toast.error("Give this API key a name first.")
      return
    }
    if (selectedScopes.length === 0) {
      toast.error("Select at least one permission scope.")
      return
    }
    setCreating(true)
    try {
      const res = await createApiKey({
        name: keyName.trim(),
        scopes: selectedScopes,
      })
      setCreatedKey({ apiKey: res.apiKey, url: res.url })
      setKeyName("")
      toast.success("API key created. Copy it now — it won't be shown again.")
    } catch (err) {
      toast.error("Failed to create API key", {
        description: err instanceof Error ? err.message : undefined,
      })
    } finally {
      setCreating(false)
    }
  }

  async function handleRevoke(id: string, name: string) {
    try {
      await revokeConnection({ id })
      toast.success(`Disconnected ${name}`)
    } catch (err) {
      toast.error("Failed to disconnect agent", {
        description: err instanceof Error ? err.message : undefined,
      })
    }
  }

  return (
    <section className="bg-card border border-border rounded-md p-6 space-y-6">
      <div className="border-b border-border pb-3">
        <h2 className="font-semibold text-base text-foreground flex items-center gap-2">
          <Bot className="size-4 text-primary" aria-hidden="true" />
          Connected AI Agents (MCP)
        </h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Connect Claude, ChatGPT, Cursor, or Claude Code to browse products,
          check your quotes and orders, or submit RFQs as you.
        </p>
      </div>

      {mcpUrl && (
        <div className="space-y-1.5">
          <Label htmlFor="mcp-server-url" className="text-xs">
            MCP Server URL
          </Label>
          <div className="flex items-center gap-2">
            <Input
              id="mcp-server-url"
              readOnly
              value={mcpUrl}
              className="font-mono text-xs bg-muted/40"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => copyText(mcpUrl, "url")}
            >
              {copiedField === "url" ? (
                <Check className="size-3.5" aria-hidden="true" />
              ) : (
                <Copy className="size-3.5" aria-hidden="true" />
              )}
              Copy
            </Button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        <h3 className="text-sm font-medium text-foreground">
          Active connections
        </h3>
        {connections === undefined ? (
          <p className="text-xs text-muted-foreground">Loading connections…</p>
        ) : connections.length === 0 ? (
          <p className="text-xs text-muted-foreground rounded-md border border-dashed border-border p-4">
            No AI agents connected yet. Paste the MCP Server URL into your agent
            or create an API key below.
          </p>
        ) : (
          <div className="space-y-2.5">
            {connections.map((conn) => (
              <div
                key={conn.id}
                className="p-3.5 rounded-md border border-border bg-muted/20 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-foreground">
                      {conn.name}
                    </span>
                    <Badge variant="secondary" className="text-[11px]">
                      {conn.kind === "apiKey" ? "API Key" : "OAuth"}
                    </Badge>
                  </div>
                  <p className="text-[11px] font-mono text-muted-foreground truncate">
                    Scopes: {conn.scopes.join(", ")}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Connected {new Date(conn.createdAt).toLocaleDateString()}
                    {conn.lastUsedAt
                      ? ` · Last used ${new Date(conn.lastUsedAt).toLocaleDateString()}`
                      : ""}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleRevoke(conn.id, conn.name)}
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                  Disconnect
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-border pt-5 space-y-4">
        <div className="space-y-0.5">
          <h3 className="text-sm font-medium text-foreground flex items-center gap-1.5">
            <KeyRound className="size-3.5 text-primary" aria-hidden="true" />
            Create API key for CLI agents
          </h3>
          <p className="text-xs text-muted-foreground">
            Use a personal bearer token for headless or CLI agents like Claude
            Code. Keys are shown only once.
          </p>
        </div>

        {createdKey && (
          <div className="rounded-md border border-primary/40 bg-primary/5 p-4 space-y-3">
            <p className="text-xs font-medium text-foreground">
              Copy your new API key now — it will not be displayed again.
            </p>
            <div className="flex items-center gap-2">
              <Input
                readOnly
                value={createdKey.apiKey}
                className="font-mono text-xs bg-background"
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => copyText(createdKey.apiKey, "key")}
              >
                {copiedField === "key" ? (
                  <Check className="size-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="size-3.5" aria-hidden="true" />
                )}
                Copy
              </Button>
            </div>
            <div className="space-y-1">
              <p className="text-[11px] text-muted-foreground">
                Claude Code quick add:
              </p>
              <code className="block text-[11px] font-mono bg-background border border-border rounded p-2 break-all">
                {`claude mcp add --transport http pharma-portal ${createdKey.url} --header "Authorization: Bearer ${createdKey.apiKey}"`}
              </code>
            </div>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setCreatedKey(null)}
            >
              Done
            </Button>
          </div>
        )}

        <form onSubmit={handleCreateKey} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="mcp-key-name" className="text-xs">
              Key name
            </Label>
            <Input
              id="mcp-key-name"
              value={keyName}
              onChange={(e) => setKeyName(e.target.value)}
              placeholder="e.g. Claude Code (laptop)"
              maxLength={80}
            />
          </div>

          <div className="space-y-2">
            <Label className="text-xs">Permissions</Label>
            <div className="grid sm:grid-cols-2 gap-2">
              {AVAILABLE_SCOPES.map((scope) => (
                <label
                  key={scope.id}
                  className="flex items-start gap-2 rounded-md border border-border p-2.5 text-xs cursor-pointer"
                >
                  <Checkbox
                    checked={selectedScopes.includes(scope.id)}
                    onCheckedChange={(checked) =>
                      toggleScope(scope.id, checked === true)
                    }
                  />
                  <span>
                    <span className="font-medium text-foreground block">
                      {scope.label}
                    </span>
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {scope.id}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </div>

          <Button type="submit" size="sm" disabled={creating}>
            <Plus className="size-3.5" aria-hidden="true" />
            {creating ? "Creating…" : "Create API key"}
          </Button>
        </form>
      </div>
    </section>
  )
}
