"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useAction, useMutation, useQuery } from "convex/react"
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  KeyRound,
  LogIn,
  ShieldCheck,
  XCircle,
} from "lucide-react"
import { toast } from "sonner"
import { api } from "@/convex/_generated/api"
import { PublicShell } from "@/components/layout/public-shell"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useSession } from "@/lib/auth-client"

function subscribeNoop() {
  return () => {}
}

function getIsFramedSnapshot(): boolean {
  try {
    return window.top !== window.self
  } catch {
    return true
  }
}

function getIsFramedServerSnapshot(): boolean {
  return false
}

function ConnectContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const requestIdParam = searchParams.get("request")

  const { data: session, isPending: sessionPending } = useSession()
  const isAuthenticated = session?.user != null

  const isFramed = React.useSyncExternalStore(
    subscribeNoop,
    getIsFramedSnapshot,
    getIsFramedServerSnapshot
  )
  const [codeInput, setCodeInput] = React.useState("")
  const [lookingUp, setLookingUp] = React.useState(false)
  const [codeConfirmed, setCodeConfirmed] = React.useState(false)
  const [submitting, setSubmitting] = React.useState(false)
  const [deviceDone, setDeviceDone] = React.useState<"approved" | "denied" | null>(null)

  const request = useQuery(
    api.mcp.getAuthRequest,
    isAuthenticated && requestIdParam ? { requestId: requestIdParam } : "skip"
  )
  const findAuthRequest = useMutation(api.mcp.findAuthRequest)
  const authorize = useAction(api.mcp.authorize)

  if (isFramed) {
    return (
      <div className="max-w-lg mx-auto py-16 px-4 text-center space-y-3">
        <AlertTriangle className="size-8 text-destructive mx-auto" />
        <h1 className="text-xl font-semibold text-foreground">
          Open this page directly
        </h1>
        <p className="text-sm text-muted-foreground">
          For your security, agent authorization cannot be completed inside an
          embedded frame.
        </p>
      </div>
    )
  }

  if (sessionPending) {
    return (
      <div className="max-w-lg mx-auto py-16 px-4 text-center text-sm text-muted-foreground">
        Checking your session…
      </div>
    )
  }

  if (!isAuthenticated) {
    const returnTo = requestIdParam
      ? `/connect?request=${encodeURIComponent(requestIdParam)}`
      : "/connect"
    return (
      <div className="max-w-md mx-auto py-16 px-4">
        <div className="bg-card border border-border rounded-lg p-6 space-y-4 text-center">
          <Bot className="size-8 text-primary mx-auto" aria-hidden="true" />
          <h1 className="text-xl font-semibold text-foreground">
            Sign in to connect an AI agent
          </h1>
          <p className="text-sm text-muted-foreground">
            Sign in to your buyer account to review and approve this agent
            connection request.
          </p>
          <Button
            nativeButton={false}
            render={<Link href={`/login?next=${encodeURIComponent(returnTo)}`} />}
            className="w-full"
          >
            <LogIn className="size-4" aria-hidden="true" />
            Sign in to continue
          </Button>
        </div>
      </div>
    )
  }

  async function handleLookupCode(e: React.FormEvent) {
    e.preventDefault()
    if (!codeInput.trim()) return
    setLookingUp(true)
    try {
      const foundId = await findAuthRequest({ userCode: codeInput.trim() })
      if (!foundId) {
        toast.error("No pending request matched that code.")
        return
      }
      router.replace(`/connect?request=${encodeURIComponent(foundId)}`)
    } catch (err) {
      toast.error("Unable to look up code", {
        description: err instanceof Error ? err.message : undefined,
      })
    } finally {
      setLookingUp(false)
    }
  }

  async function handleDecide(approve: boolean) {
    if (!requestIdParam || !request) return
    if (approve && request.kind === "device" && !codeConfirmed) {
      toast.error("Please confirm that the code matches your agent first.")
      return
    }
    setSubmitting(true)
    try {
      const result = await authorize({
        requestId: requestIdParam,
        approve,
        ...(request.kind === "device" && approve && request.userCode
          ? { userCode: request.userCode }
          : {}),
      })
      if (result.redirectUrl) {
        window.location.assign(result.redirectUrl)
        return
      }
      setDeviceDone(approve ? "approved" : "denied")
    } catch (err) {
      toast.error("Authorization failed", {
        description: err instanceof Error ? err.message : undefined,
      })
    } finally {
      setSubmitting(false)
    }
  }

  if (deviceDone) {
    return (
      <div className="max-w-md mx-auto py-16 px-4">
        <div className="bg-card border border-border rounded-lg p-6 space-y-4 text-center">
          {deviceDone === "approved" ? (
            <CheckCircle2 className="size-9 text-primary mx-auto" />
          ) : (
            <XCircle className="size-9 text-muted-foreground mx-auto" />
          )}
          <h1 className="text-xl font-semibold text-foreground">
            {deviceDone === "approved" ? "Agent connected" : "Request denied"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {deviceDone === "approved"
              ? "You can now return to your AI agent. Manage or revoke connected agents anytime in Settings."
              : "No access was granted. You can close this tab and return to your agent."}
          </p>
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/settings" />}
          >
            Go to Settings
          </Button>
        </div>
      </div>
    )
  }

  if (!requestIdParam) {
    return (
      <div className="max-w-md mx-auto py-16 px-4">
        <div className="bg-card border border-border rounded-lg p-6 space-y-5">
          <div className="space-y-1">
            <h1 className="text-xl font-semibold text-foreground flex items-center gap-2">
              <KeyRound className="size-5 text-primary" aria-hidden="true" />
              Connect an AI Agent
            </h1>
            <p className="text-sm text-muted-foreground">
              Enter the verification code shown by your agent to review its
              requested permissions.
            </p>
          </div>
          <form onSubmit={handleLookupCode} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="agent-user-code">Agent verification code</Label>
              <Input
                id="agent-user-code"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="ABCD-EFGH"
                autoComplete="off"
                className="font-mono uppercase tracking-wider"
              />
            </div>
            <Button
              type="submit"
              disabled={lookingUp || !codeInput.trim()}
              className="w-full"
            >
              {lookingUp ? "Looking up…" : "Continue"}
            </Button>
          </form>
        </div>
      </div>
    )
  }

  if (request === undefined) {
    return (
      <div className="max-w-lg mx-auto py-16 px-4 text-center text-sm text-muted-foreground">
        Loading authorization request…
      </div>
    )
  }

  if (request === null) {
    return (
      <div className="max-w-md mx-auto py-16 px-4">
        <div className="bg-card border border-border rounded-lg p-6 space-y-4 text-center">
          <AlertTriangle className="size-8 text-amber-500 mx-auto" />
          <h1 className="text-lg font-semibold text-foreground">
            Request not found or expired
          </h1>
          <p className="text-sm text-muted-foreground">
            Start a new connection from your AI agent or enter a fresh code.
          </p>
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/connect" />}
          >
            Enter a code
          </Button>
        </div>
      </div>
    )
  }

  let redirectHost: string | null = null
  if (request.redirectUri) {
    try {
      redirectHost = new URL(request.redirectUri).host
    } catch {
      redirectHost = request.redirectUri
    }
  }

  const isPending = request.status === "pending"

  return (
    <div className="max-w-lg mx-auto py-14 px-4">
      <div className="bg-card border border-border rounded-lg p-6 space-y-6">
        <div className="flex items-start gap-3">
          <div className="size-10 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <ShieldCheck className="size-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h1 className="text-lg font-semibold text-foreground">
              Authorize agent access
            </h1>
            <p className="text-sm text-muted-foreground">
              Signed in as{" "}
              <span className="font-medium text-foreground">
                {session.user.email}
              </span>
            </p>
          </div>
        </div>

        <div className="rounded-md border border-border bg-muted/30 p-4 space-y-2 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-foreground">
              {request.clientName || request.clientId}
            </span>
            <Badge variant="outline" className="text-[11px]">
              Unverified name
            </Badge>
          </div>
          {redirectHost && (
            <p className="text-xs text-muted-foreground">
              Redirects back to{" "}
              <span className="font-mono text-foreground">{redirectHost}</span>
            </p>
          )}
          {request.kind === "device" && request.userCode && (
            <div className="pt-2 border-t border-border space-y-2">
              <p className="text-xs text-muted-foreground">
                Verification code from agent:
              </p>
              <div className="font-mono text-2xl font-semibold tracking-widest text-foreground bg-background border border-border rounded px-4 py-2 text-center">
                {request.userCode}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Requested permissions
          </p>
          <ul className="space-y-2">
            {request.scopes.map((scope) => (
              <li
                key={scope.name}
                className="flex items-start gap-2.5 text-sm border border-border rounded-md p-3"
              >
                <CheckCircle2
                  className="size-4 text-primary shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-medium text-foreground">
                    {scope.description}
                  </p>
                  <p className="text-xs font-mono text-muted-foreground">
                    {scope.name}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {!isPending ? (
          <div className="rounded-md border border-border bg-muted/40 p-3 text-sm text-muted-foreground">
            This request has already been{" "}
            <span className="font-medium text-foreground">{request.status}</span>.
          </div>
        ) : (
          <>
            {request.kind === "device" && (
              <label className="flex items-start gap-2.5 text-sm cursor-pointer">
                <Checkbox
                  checked={codeConfirmed}
                  onCheckedChange={(checked) =>
                    setCodeConfirmed(checked === true)
                  }
                />
                <span className="text-muted-foreground">
                  I confirm the code above matches the code displayed in my AI
                  agent.
                </span>
              </label>
            )}

            <div className="flex items-center gap-3 pt-1">
              <Button
                variant="outline"
                className="flex-1"
                disabled={submitting}
                onClick={() => handleDecide(false)}
              >
                Deny
              </Button>
              <Button
                className="flex-1"
                disabled={
                  submitting ||
                  (request.kind === "device" && !codeConfirmed)
                }
                onClick={() => handleDecide(true)}
              >
                {submitting ? "Authorizing…" : "Allow access"}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default function ConnectPage() {
  return (
    <PublicShell>
      <React.Suspense
        fallback={
          <div className="max-w-lg mx-auto py-16 px-4 text-center text-sm text-muted-foreground">
            Loading…
          </div>
        }
      >
        <ConnectContent />
      </React.Suspense>
    </PublicShell>
  )
}
