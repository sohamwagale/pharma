"use client"

import * as React from "react"
import { useMutation, useQuery } from "convex/react"
import { Search, ShieldCheck, UserCheck, Users, UserX } from "lucide-react"
import { toast } from "sonner"
import { api } from "@/convex/_generated/api"
import type { Id } from "@/convex/_generated/dataModel"
import { AdminShell } from "@/components/admin/admin-shell"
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useAdminStore } from "@/lib/store/admin-store"
import type { UserRole } from "@/lib/types"

export default function AdminUsersPage() {
  const { userProfile, isAdmin, isConvexConnected } = useAdminStore()
  const isSuperAdmin = userProfile?.role === "admin"

  const profiles = useQuery(
    api.auth.listProfiles,
    isConvexConnected && isAdmin && isSuperAdmin ? {} : "skip"
  )
  const updateRoleMutation = useMutation(api.auth.updateUserRole)
  const setAccountActiveMutation = useMutation(api.auth.setAccountActive)

  const [searchQuery, setSearchQuery] = React.useState("")
  const [roleFilter, setRoleFilter] = React.useState("all")

  const filtered = (profiles ?? []).filter((p) => {
    const q = searchQuery.trim().toLowerCase()
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.email.toLowerCase().includes(q) ||
      (p.organization ?? "").toLowerCase().includes(q)
    const matchesRole = roleFilter === "all" || p.role === roleFilter
    return matchesSearch && matchesRole
  })

  async function handleRoleChange(id: string, nextRole: UserRole) {
    try {
      await updateRoleMutation({
        profileId: id as Id<"userProfiles">,
        role: nextRole,
      })
      toast.success(`Role updated to ${nextRole}`)
    } catch (err) {
      toast.error("Failed to update role", {
        description: err instanceof Error ? err.message : "Please retry.",
      })
    }
  }

  async function handleToggleActive(id: string, currentlyActive: boolean) {
    try {
      await setAccountActiveMutation({
        profileId: id as Id<"userProfiles">,
        isActive: !currentlyActive,
      })
      toast.success(currentlyActive ? "Account suspended" : "Account restored")
    } catch (err) {
      toast.error("Failed to update account status", {
        description: err instanceof Error ? err.message : "Please retry.",
      })
    }
  }

  return (
    <AdminShell
      title="Users & Access Control"
      subtitleBadge={profiles ? `${profiles.length} Accounts` : "RBAC"}
    >
      <div className="space-y-6">
        <div className="bg-card border border-border rounded-md p-5 flex items-start gap-3">
          <ShieldCheck
            className="size-5 text-primary shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="text-sm">
            <p className="font-semibold text-foreground">
              Role-Based Access Control (Better Auth + Convex)
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              <strong className="text-foreground">Admin</strong> has full access
              including settings &amp; user roles.{" "}
              <strong className="text-foreground">Staff</strong> manages
              products, inventory, catalogues, messages, and enquiries.{" "}
              <strong className="text-foreground">Buyer</strong> accounts browse,
              build quote lists, and manage <code>/settings</code> &amp;{" "}
              <code>/my-quotes</code>.
            </p>
          </div>
        </div>

        {!isSuperAdmin ? (
          <div className="bg-card border border-border rounded-md p-8 text-center text-sm text-muted-foreground">
            Only <strong className="text-foreground">admin</strong> role users
            can view and manage team permissions.
          </div>
        ) : !profiles ? (
          <div className="bg-card border border-border rounded-md p-8 text-center text-sm text-muted-foreground">
            Loading user accounts...
          </div>
        ) : (
          <>
            <div className="bg-card border border-border rounded-md p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[240px]">
                <div className="relative flex-1 min-w-[200px] max-w-sm">
                  <Search
                    className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <Input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name, email, or organization..."
                    className="pl-10 rounded-md"
                  />
                </div>
                <Select
                  value={roleFilter}
                  onValueChange={(v) => v && setRoleFilter(v)}
                >
                  <SelectTrigger className="w-36 rounded-md">
                    <SelectValue>
                      {{
                        all: "All Roles",
                        admin: "Admin",
                        staff: "Staff",
                        buyer: "Buyer",
                      }[roleFilter] ?? "All Roles"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Roles</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="staff">Staff</SelectItem>
                    <SelectItem value="buyer">Buyer</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <span className="text-xs text-muted-foreground tabular-nums">
                Showing {filtered.length} of {profiles.length}
              </span>
            </div>

            {filtered.length === 0 ? (
              <div className="bg-card border border-border rounded-md p-10 text-center space-y-2">
                <Users
                  className="size-8 text-muted-foreground mx-auto"
                  aria-hidden="true"
                />
                <p className="font-semibold text-foreground">
                  No matching users
                </p>
              </div>
            ) : (
              <section className="bg-card border border-border rounded-md overflow-hidden">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="px-6">User</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Last Active</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead className="px-6 text-right">
                          Actions
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filtered.map((p) => {
                        const isSelf = p.userId === userProfile?.userId
                        const active = p.isActive !== false
                        return (
                          <TableRow key={p._id}>
                            <TableCell className="px-6">
                              <span className="block font-semibold text-foreground">
                                {p.name}{" "}
                                {isSelf && (
                                  <span className="text-xs font-normal text-muted-foreground">
                                    (you)
                                  </span>
                                )}
                              </span>
                              <span className="block text-xs text-muted-foreground">
                                {p.email}
                                {p.organization ? ` · ${p.organization}` : ""}
                              </span>
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={active ? "secondary" : "destructive"}
                              >
                                {active ? "Active" : "Suspended"}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground tabular-nums">
                              {p.lastActiveAt
                                ? new Date(p.lastActiveAt).toLocaleDateString(
                                    "en-US",
                                    {
                                      month: "short",
                                      day: "numeric",
                                      year: "numeric",
                                    }
                                  )
                                : "—"}
                            </TableCell>
                            <TableCell>
                              <Select
                                value={p.role}
                                disabled={isSelf}
                                onValueChange={(v) =>
                                  v &&
                                  void handleRoleChange(p._id, v as UserRole)
                                }
                              >
                                <SelectTrigger className="w-28 h-8 text-xs">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="admin">admin</SelectItem>
                                  <SelectItem value="staff">staff</SelectItem>
                                  <SelectItem value="buyer">buyer</SelectItem>
                                </SelectContent>
                              </Select>
                            </TableCell>
                            <TableCell className="px-6 text-right">
                              {!isSelf && (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant={active ? "ghost" : "outline"}
                                  onClick={() =>
                                    void handleToggleActive(p._id, active)
                                  }
                                  className={
                                    active
                                      ? "rounded-md h-7 text-xs text-destructive hover:bg-destructive/10 gap-1"
                                      : "rounded-md h-7 text-xs gap-1"
                                  }
                                >
                                  {active ? (
                                    <>
                                      <UserX
                                        className="size-3.5"
                                        aria-hidden="true"
                                      />
                                      Suspend
                                    </>
                                  ) : (
                                    <>
                                      <UserCheck
                                        className="size-3.5"
                                        aria-hidden="true"
                                      />
                                      Restore
                                    </>
                                  )}
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </AdminShell>
  )
}
