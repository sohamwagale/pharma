"use client"

import * as React from "react"
import Image from "next/image"
import { useMutation } from "convex/react"
import {
  CheckCircle2,
  KeyRound,
  Laptop,
  LogOut,
  Monitor,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
} from "lucide-react"
import { useTheme } from "next-themes"
import { toast } from "sonner"
import { api } from "@/convex/_generated/api"
import type { Id } from "@/convex/_generated/dataModel"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { authClient } from "@/lib/auth-client"
import { cn } from "@/lib/utils"

interface ProfileData {
  name: string
  email: string
  role: string
  phone?: string
  jobTitle?: string
  department?: string
  avatarUrl?: string
}

export function ProfileEditorCard({
  profile,
  onSaved,
}: {
  profile: ProfileData
  onSaved?: () => void
}) {
  const updateMyProfile = useMutation(api.auth.updateMyProfile)
  const generateAvatarUploadUrl = useMutation(api.files.generateAvatarUploadUrl)

  const [name, setName] = React.useState(profile.name)
  const [phone, setPhone] = React.useState(profile.phone ?? "")
  const [jobTitle, setJobTitle] = React.useState(profile.jobTitle ?? "")
  const [department, setDepartment] = React.useState(profile.department ?? "")
  const [avatarUrl, setAvatarUrl] = React.useState(profile.avatarUrl ?? "")
  const [isSaving, setIsSaving] = React.useState(false)
  const [isUploading, setIsUploading] = React.useState(false)

  const initials = (name || profile.email || "U")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("")

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Avatar must be 2 MB or smaller.")
      return
    }
    setIsUploading(true)
    try {
      const uploadUrl = await generateAvatarUploadUrl({})
      const res = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": file.type || "image/png" },
        body: file,
      })
      if (!res.ok) throw new Error("Upload failed.")
      const { storageId } = (await res.json()) as { storageId: string }
      const updated = await updateMyProfile({
        avatarStorageId: storageId as Id<"_storage">,
      })
      if (updated?.avatarUrl) setAvatarUrl(updated.avatarUrl)
      toast.success("Profile photo updated")
    } catch (err) {
      toast.error("Failed to upload avatar", {
        description: err instanceof Error ? err.message : "Please retry.",
      })
    } finally {
      setIsUploading(false)
      e.target.value = ""
    }
  }

  async function handleRemoveAvatar() {
    setIsUploading(true)
    try {
      await updateMyProfile({ clearAvatar: true })
      setAvatarUrl("")
      toast.success("Profile photo removed")
    } catch (err) {
      toast.error("Failed to remove photo", {
        description: err instanceof Error ? err.message : "Please retry.",
      })
    } finally {
      setIsUploading(false)
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) {
      toast.error("Full name is required.")
      return
    }
    setIsSaving(true)
    try {
      await updateMyProfile({
        name: name.trim(),
        phone: phone.trim(),
        jobTitle: jobTitle.trim(),
        department: department.trim(),
      })
      toast.success("Profile saved")
      onSaved?.()
    } catch (err) {
      toast.error("Failed to save profile", {
        description: err instanceof Error ? err.message : "Please retry.",
      })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <section className="bg-card border border-border rounded-md p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div className="flex items-center gap-4">
          <div className="relative w-16 h-16 rounded-full overflow-hidden border border-border bg-primary text-primary-foreground flex items-center justify-center text-lg font-semibold shrink-0">
            {avatarUrl ? (
              <Image
                src={avatarUrl}
                alt={name || "User avatar"}
                fill
                sizes="64px"
                className="object-cover"
              />
            ) : (
              initials
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-semibold text-base text-foreground">
                {profile.name}
              </h2>
              <Badge variant="secondary" className="capitalize">
                {profile.role}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {profile.email}
            </p>
            <div className="flex items-center gap-2 mt-2">
              <Label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md border border-border text-xs font-semibold cursor-pointer hover:bg-muted">
                <Upload className="size-3" aria-hidden="true" />
                <span>{isUploading ? "Uploading..." : "Change Photo"}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  disabled={isUploading}
                  className="hidden"
                />
              </Label>
              {avatarUrl && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleRemoveAvatar}
                  disabled={isUploading}
                  className="h-7 rounded-md text-xs text-destructive hover:bg-destructive/10"
                >
                  Remove
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="prof-name">Full Name *</Label>
            <Input
              id="prof-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="prof-email">Corporate Email</Label>
            <Input
              id="prof-email"
              value={profile.email}
              disabled
              className="bg-muted/50"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="prof-phone">Phone Number</Label>
            <Input
              id="prof-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 (555) 234-5678"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="prof-title">Job Title</Label>
            <Input
              id="prof-title"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="e.g. Procurement Manager"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="prof-dept">Department</Label>
            <Input
              id="prof-dept"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="e.g. Central Sterile Services (CSSD)"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <Button
            type="submit"
            disabled={isSaving}
            className="rounded-md px-6 font-semibold"
          >
            {isSaving ? "Saving..." : "Save Profile"}
          </Button>
        </div>
      </form>
    </section>
  )
}

export function AppearanceCard() {
  const { theme, setTheme } = useTheme()
  const options = [
    { id: "light", label: "Light", icon: Sun },
    { id: "dark", label: "Dark", icon: Moon },
    { id: "system", label: "System", icon: Monitor },
  ] as const

  return (
    <section className="bg-card border border-border rounded-md p-6 space-y-4">
      <div className="border-b border-border pb-3">
        <h2 className="font-semibold text-base text-foreground">Appearance</h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Choose how Lumera Medical renders across this device. Press{" "}
          <kbd className="px-1.5 py-0.5 rounded bg-muted font-mono text-[11px]">
            D
          </kbd>{" "}
          anywhere to toggle light/dark.
        </p>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {options.map((opt) => {
          const Icon = opt.icon
          const active = theme === opt.id
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setTheme(opt.id)}
              className={cn(
                "flex flex-col items-center gap-2 p-4 rounded-lg border text-sm font-semibold transition-colors cursor-pointer",
                active
                  ? "border-primary bg-accent text-accent-foreground"
                  : "border-border bg-card hover:bg-muted/50 text-foreground"
              )}
            >
              <Icon className="size-4.5" aria-hidden="true" />
              <span>{opt.label}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

export function PasswordChangeCard() {
  const [currentPassword, setCurrentPassword] = React.useState("")
  const [newPassword, setNewPassword] = React.useState("")
  const [confirmPassword, setConfirmPassword] = React.useState("")
  const [revokeOthers, setRevokeOthers] = React.useState(true)
  const [isSaving, setIsSaving] = React.useState(false)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)
  const [done, setDone] = React.useState(false)

  const strength =
    newPassword.length >= 12
      ? { label: "Strong", pct: 100, color: "bg-emerald-500" }
      : newPassword.length >= 8
        ? { label: "Good", pct: 66, color: "bg-amber-500" }
        : newPassword.length > 0
          ? { label: "Too short", pct: 33, color: "bg-destructive" }
          : null

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setDone(false)
    if (newPassword.length < 8) {
      setErrorMsg("New password must be at least 8 characters.")
      return
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("New password and confirmation do not match.")
      return
    }
    setErrorMsg(null)
    setIsSaving(true)
    try {
      const res = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: revokeOthers,
      })
      if (res.error) {
        setErrorMsg(res.error.message ?? "Could not change password.")
        return
      }
      setCurrentPassword("")
      setNewPassword("")
      setConfirmPassword("")
      setDone(true)
      toast.success("Password updated securely", {
        description: "Refreshing your session...",
      })
      window.setTimeout(() => {
        window.location.href = "/login?redirect=/settings"
      }, 600)
    } catch {
      setErrorMsg("Unable to reach authentication service.")
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <section className="bg-card border border-border rounded-md p-6 space-y-4">
      <div className="border-b border-border pb-3 flex items-center gap-2">
        <KeyRound className="size-4.5 text-primary" aria-hidden="true" />
        <h2 className="font-semibold text-base text-foreground">
          Change Password
        </h2>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive text-xs"
        >
          {errorMsg}
        </div>
      )}
      {done && (
        <div
          role="status"
          className="p-3 rounded-lg bg-accent text-accent-foreground border border-border text-xs flex items-center gap-2"
        >
          <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
          <span>Password updated.</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="sec-cur-pw">Current Password</Label>
          <Input
            id="sec-cur-pw"
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="sec-new-pw">New Password</Label>
            <Input
              id="sec-new-pw"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              required
            />
            {strength && (
              <div className="space-y-1 pt-1">
                <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                  <div
                    className={cn("h-full transition-all", strength.color)}
                    style={{ width: `${strength.pct}%` }}
                  />
                </div>
                <span className="text-[11px] text-muted-foreground">
                  Strength: {strength.label}
                </span>
              </div>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sec-confirm-pw">Confirm New Password</Label>
            <Input
              id="sec-confirm-pw"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>
        </div>
        <label className="inline-flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
          <input
            type="checkbox"
            checked={revokeOthers}
            onChange={(e) => setRevokeOthers(e.target.checked)}
            className="rounded border-input"
          />
          <span>Sign out of all other devices after changing password</span>
        </label>
        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={isSaving}
            className="rounded-md px-6 font-semibold"
          >
            {isSaving ? "Updating..." : "Update Password"}
          </Button>
        </div>
      </form>
    </section>
  )
}

interface SessionRecord {
  id: string
  token: string
  ipAddress?: string | null
  userAgent?: string | null
  updatedAt?: string | Date
}

export function ActiveSessionsCard() {
  const [sessions, setSessions] = React.useState<SessionRecord[]>([])
  const [loading, setLoading] = React.useState(true)

  const loadSessions = React.useCallback(async () => {
    try {
      const res = await authClient.listSessions()
      if (Array.isArray(res.data)) {
        setSessions(res.data as SessionRecord[])
      }
    } catch {
      // Sessions endpoint may be unavailable in offline mode
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => {
    let cancelled = false
    void authClient
      .listSessions()
      .then((res) => {
        if (!cancelled && Array.isArray(res.data)) {
          setSessions(res.data as SessionRecord[])
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  async function handleRevoke(token: string) {
    try {
      await authClient.revokeSession({ token })
      toast.success("Session revoked")
      void loadSessions()
    } catch {
      toast.error("Could not revoke session")
    }
  }

  async function handleRevokeAllOthers() {
    try {
      await authClient.revokeOtherSessions()
      toast.success("Signed out all other devices")
      void loadSessions()
    } catch {
      toast.error("Could not revoke other sessions")
    }
  }

  return (
    <section className="bg-card border border-border rounded-md p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="size-4.5 text-primary" aria-hidden="true" />
          <h2 className="font-semibold text-base text-foreground">
            Active Sessions ({sessions.length})
          </h2>
        </div>
        {sessions.length > 1 && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleRevokeAllOthers}
            className="rounded-md text-xs gap-1.5"
          >
            <LogOut className="size-3.5" aria-hidden="true" />
            <span>Sign out other devices</span>
          </Button>
        )}
      </div>

      {loading ? (
        <p className="text-xs text-muted-foreground">Loading sessions...</p>
      ) : sessions.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          No additional active sessions detected.
        </p>
      ) : (
        <div className="divide-y divide-border">
          {sessions.map((s) => (
            <div
              key={s.id}
              className="py-3 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Laptop
                  className="size-4 text-muted-foreground shrink-0"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground truncate">
                    {s.userAgent || "Browser Session"}
                  </p>
                  <p className="text-[11px] text-muted-foreground font-mono">
                    {s.ipAddress || "Unknown IP"}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleRevoke(s.token)}
                className="text-destructive hover:bg-destructive/10 rounded-md h-7 text-xs gap-1 shrink-0"
              >
                <Trash2 className="size-3" aria-hidden="true" />
                <span>Revoke</span>
              </Button>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
