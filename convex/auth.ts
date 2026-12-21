import { createClient, type GenericCtx } from "@convex-dev/better-auth"
import { convex } from "@convex-dev/better-auth/plugins"
import { betterAuth } from "better-auth/minimal"
import { v } from "convex/values"
import { components } from "./_generated/api"
import type { DataModel } from "./_generated/dataModel"
import {
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server"
import authConfig from "./auth.config"
import { userRoleValidator } from "./schema"

const siteUrl = process.env.SITE_URL ?? "http://localhost:3000"
const isLocalDev =
  siteUrl.startsWith("http://localhost") ||
  siteUrl.startsWith("http://127.0.0.1")
const trustedOrigins = isLocalDev
  ? [siteUrl, "http://localhost:3000", "http://127.0.0.1:3000"]
  : [siteUrl]

function getAllowlistedAdminEmails(): Set<string> {
  const raw = process.env.ADMIN_EMAILS ?? ""
  return new Set(
    raw
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean)
  )
}

export const authComponent = createClient<DataModel>(components.betterAuth)

export const createAuth = (ctx: GenericCtx<DataModel>) => {
  return betterAuth({
    baseURL: siteUrl,
    trustedOrigins,
    database: authComponent.adapter(ctx),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
      minPasswordLength: 8,
    },
    plugins: [convex({ authConfig })],
  })
}

export type UserRole = "admin" | "staff" | "buyer"

export async function requireAuth(ctx: QueryCtx | MutationCtx) {
  const user = await authComponent.safeGetAuthUser(ctx)
  if (!user) {
    throw new Error("Unauthorized: Please sign in to continue.")
  }
  return user
}

export async function getUserProfile(
  ctx: QueryCtx | MutationCtx,
  userId: string
) {
  return ctx.db
    .query("userProfiles")
    .withIndex("by_userId", (q) => q.eq("userId", userId))
    .unique()
}

export async function isAdminCaller(
  ctx: QueryCtx | MutationCtx
): Promise<boolean> {
  const user = await authComponent.safeGetAuthUser(ctx)
  if (!user) return false
  const profile = await getUserProfile(ctx, String(user._id))
  return profile?.role === "admin" || profile?.role === "staff"
}

export async function requireAdmin(ctx: QueryCtx | MutationCtx) {
  const user = await requireAuth(ctx)
  const profile = await getUserProfile(ctx, String(user._id))

  if (!profile) {
    throw new Error(
      "Forbidden: Account profile not initialized. Please complete sign-in setup."
    )
  }

  if (profile.role !== "admin" && profile.role !== "staff") {
    throw new Error("Forbidden: Admin or staff privileges are required.")
  }

  return { user, role: profile.role }
}

export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx)
    return user ?? null
  },
})

export const getMyProfile = query({
  args: {},
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx)
    if (!user) return null
    const existing = await getUserProfile(ctx, String(user._id))
    if (existing) {
      return {
        ...existing,
        isAdmin: existing.role === "admin" || existing.role === "staff",
      }
    }
    const anyAdmin = await ctx.db
      .query("userProfiles")
      .withIndex("by_role", (q) => q.eq("role", "admin"))
      .first()
    return {
      userId: String(user._id),
      email: user.email,
      name: user.name || user.email.split("@")[0] || "User",
      role: (anyAdmin ? "buyer" : "admin") as UserRole,
      isAdmin: !anyAdmin,
      needsBootstrap: !anyAdmin,
    }
  },
})

export const ensureProfile = mutation({
  args: {
    organization: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx)
    const userId = String(user._id)
    const existing = await getUserProfile(ctx, userId)
    if (existing) return existing

    const allowlistedAdmins = getAllowlistedAdminEmails()
    const isAllowlisted = allowlistedAdmins.has(user.email.trim().toLowerCase())
    const anyAdmin = await ctx.db
      .query("userProfiles")
      .withIndex("by_role", (q) => q.eq("role", "admin"))
      .first()

    const role: UserRole =
      isAllowlisted || (allowlistedAdmins.size === 0 && !anyAdmin)
        ? "admin"
        : "buyer"
    const id = await ctx.db.insert("userProfiles", {
      userId,
      email: user.email,
      name: user.name || user.email.split("@")[0] || "User",
      role,
      organization: args.organization,
      createdAt: new Date().toISOString(),
    })
    return ctx.db.get(id)
  },
})

export const listProfiles = query({
  args: {},
  handler: async (ctx) => {
    const { role } = await requireAdmin(ctx)
    if (role !== "admin") {
      throw new Error("Forbidden: Only admins can manage user roles.")
    }
    return ctx.db.query("userProfiles").order("desc").collect()
  },
})

export const updateUserRole = mutation({
  args: {
    profileId: v.id("userProfiles"),
    role: userRoleValidator,
  },
  handler: async (ctx, args) => {
    const { role } = await requireAdmin(ctx)
    if (role !== "admin") {
      throw new Error("Forbidden: Only admins can change user roles.")
    }
    await ctx.db.patch(args.profileId, { role: args.role })
  },
})
