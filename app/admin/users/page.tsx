"use client"

import * as React from "react"
import { useMutation, useQuery } from "convex/react"
import { ShieldCheck, Users } from "lucide-react"
import { toast } from "sonner"
import { api } from "@/convex/_generated/api"
import type { Id } from "@/convex/_generated/dataModel"
import { AdminShell } from "@/components/admin/admin-shell"
import { Badge } from "@/components/ui/badge"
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

  return (
    <AdminShell
      title="Users & Access Control"
      subtitleBadge={profiles ? `${profiles.length} Accounts` : "RBAC"}
    >
      <div className="space-y-6">
        <div className="flex items-start gap-3 rounded-md border border-border bg-card p-5">
          <ShieldCheck
            className="mt-0.5 size-5 shrink-0 text-primary"
            aria-hidden="true"
          />
          <div className="text-sm">
            <p className="font-semibold text-foreground">
              Role-Based Access Control (Better Auth + Convex)
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              <strong className="text-foreground">Admin</strong> has full access
              including user role management.{" "}
              <strong className="text-foreground">Staff</strong> can manage
              products, inventory, catalogues, messages, and enquiries.{" "}
              <strong className="text-foreground">Buyer</strong> accounts can
              browse, build multi-SKU quote lists, and track their own quotes at{" "}
              <code>/my-quotes</code>.
            </p>
          </div>
        </div>

        {!isSuperAdmin ? (
          <div className="rounded-md border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            Only <strong className="text-foreground">admin</strong> role users
            can view and manage team permissions.
          </div>
        ) : !profiles ? (
          <div className="rounded-md border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            Loading user accounts...
          </div>
        ) : profiles.length === 0 ? (
          <div className="space-y-2 rounded-md border border-border bg-card p-10 text-center">
            <Users
              className="mx-auto size-8 text-muted-foreground"
              aria-hidden="true"
            />
            <p className="font-semibold text-foreground">No profiles yet</p>
          </div>
        ) : (
          <section className="overflow-hidden rounded-md border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="px-6">Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Current Role</TableHead>
                  <TableHead className="px-6 text-right">Change Role</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {profiles.map((p) => {
                  const isSelf = p.userId === userProfile?.userId
                  return (
                    <TableRow key={p._id}>
                      <TableCell className="px-6 font-semibold text-foreground">
                        {p.name}{" "}
                        {isSelf && (
                          <span className="text-xs font-normal text-muted-foreground">
                            (you)
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {p.email}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground tabular-nums">
                        {new Date(p.createdAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            p.role === "admin"
                              ? "default"
                              : p.role === "staff"
                                ? "secondary"
                                : "outline"
                          }
                        >
                          {p.role}
                        </Badge>
                      </TableCell>
                      <TableCell className="px-6 text-right">
                        <Select
                          value={p.role}
                          disabled={isSelf}
                          onValueChange={(v) =>
                            v && void handleRoleChange(p._id, v as UserRole)
                          }
                        >
                          <SelectTrigger className="ml-auto h-8 w-32 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="admin">admin</SelectItem>
                            <SelectItem value="staff">staff</SelectItem>
                            <SelectItem value="buyer">buyer</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </section>
        )}
      </div>
    </AdminShell>
  )
}
