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
const isLocalSite =
  siteUrl.startsWith("http://localhost") ||
  siteUrl.startsWith("http://127.0.0.1")
const trustedOrigins = isLocalSite
  ? [siteUrl, "http://localhost:3000", "http://127.0.0.1:3000"]
  : [siteUrl]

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

const DEFAULT_NOTIFICATION_PREFS = {
  quoteStatusUpdates: true,
  restockAlerts: true,
  newCatalogues: false,
  securityAlerts: true,
}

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

export async function requireAdmin(ctx: QueryCtx | MutationCtx) {
  const user = await requireAuth(ctx)
  const profile = await getUserProfile(ctx, String(user._id))

  if (profile && profile.isActive === false) {
    throw new Error("Account suspended: Contact an administrator.")
  }

  if (!profile) {
    const anyAdmin = await ctx.db
      .query("userProfiles")
      .withIndex("by_role", (q) => q.eq("role", "admin"))
      .first()
    if (!anyAdmin) {
      return { user, role: "admin" as UserRole }
    }
    throw new Error("Forbidden: Admin or staff privileges are required.")
  }

  if (profile.role !== "admin" && profile.role !== "staff") {
    throw new Error("Forbidden: Admin or staff privileges are required.")
  }

  return { user, role: profile.role }
}

export async function isAdminCaller(
  ctx: QueryCtx | MutationCtx
): Promise<boolean> {
  const user = await authComponent.safeGetAuthUser(ctx)
  if (!user) return false
  const profile = await getUserProfile(ctx, String(user._id))
  if (profile && profile.isActive === false) return false
  if (!profile) {
    const anyAdmin = await ctx.db
      .query("userProfiles")
      .withIndex("by_role", (q) => q.eq("role", "admin"))
      .first()
    return !anyAdmin
  }
  return profile.role === "admin" || profile.role === "staff"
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
      const avatarUrl = existing.avatarStorageId
        ? ((await ctx.storage.getUrl(existing.avatarStorageId)) ??
          existing.avatarUrl)
        : existing.avatarUrl
      return {
        ...existing,
        avatarUrl,
        isActive: existing.isActive !== false,
        notificationPrefs:
          existing.notificationPrefs ?? DEFAULT_NOTIFICATION_PREFS,
        isAdmin:
          existing.isActive !== false &&
          (existing.role === "admin" || existing.role === "staff"),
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
      isActive: true,
      notificationPrefs: DEFAULT_NOTIFICATION_PREFS,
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
    const now = new Date().toISOString()
    if (existing) {
      await ctx.db.patch(existing._id, { lastActiveAt: now })
      return existing
    }

    const anyAdmin = await ctx.db
      .query("userProfiles")
      .withIndex("by_role", (q) => q.eq("role", "admin"))
      .first()

    const role: UserRole = anyAdmin ? "buyer" : "admin"
    const id = await ctx.db.insert("userProfiles", {
      userId,
      email: user.email,
      name: user.name || user.email.split("@")[0] || "User",
      role,
      organization: args.organization,
      isActive: true,
      notificationPrefs: DEFAULT_NOTIFICATION_PREFS,
      createdAt: now,
      updatedAt: now,
      lastActiveAt: now,
    })
    return ctx.db.get(id)
  },
})

export const updateMyProfile = mutation({
  args: {
    name: v.optional(v.string()),
    phone: v.optional(v.string()),
    jobTitle: v.optional(v.string()),
    department: v.optional(v.string()),
    organization: v.optional(v.string()),
    institutionType: v.optional(v.string()),
    taxId: v.optional(v.string()),
    defaultUnit: v.optional(v.string()),
    defaultPoPrefix: v.optional(v.string()),
    ccEmail: v.optional(v.string()),
    avatarStorageId: v.optional(v.id("_storage")),
    avatarUrl: v.optional(v.string()),
    clearAvatar: v.optional(v.boolean()),
    notificationPrefs: v.optional(
      v.object({
        quoteStatusUpdates: v.boolean(),
        restockAlerts: v.boolean(),
        newCatalogues: v.boolean(),
        securityAlerts: v.boolean(),
      })
    ),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx)
    const userId = String(user._id)
    let profile = await getUserProfile(ctx, userId)
    const now = new Date().toISOString()

    if (!profile) {
      const anyAdmin = await ctx.db
        .query("userProfiles")
        .withIndex("by_role", (q) => q.eq("role", "admin"))
        .first()
      const id = await ctx.db.insert("userProfiles", {
        userId,
        email: user.email,
        name:
          args.name?.trim() || user.name || user.email.split("@")[0] || "User",
        role: anyAdmin ? "buyer" : "admin",
        isActive: true,
        notificationPrefs: args.notificationPrefs ?? DEFAULT_NOTIFICATION_PREFS,
        createdAt: now,
        updatedAt: now,
        lastActiveAt: now,
      })
      profile = await ctx.db.get(id)
    }
    if (!profile) throw new Error("Failed to load profile.")

    const { clearAvatar, avatarStorageId, ...rest } = args
    let resolvedAvatarUrl = rest.avatarUrl
    if (avatarStorageId) {
      resolvedAvatarUrl =
        (await ctx.storage.getUrl(avatarStorageId)) ?? rest.avatarUrl
    }

    await ctx.db.patch(profile._id, {
      ...rest,
      ...(avatarStorageId
        ? { avatarStorageId, avatarUrl: resolvedAvatarUrl }
        : {}),
      ...(clearAvatar
        ? { avatarStorageId: undefined, avatarUrl: undefined }
        : {}),
      updatedAt: now,
      lastActiveAt: now,
    })

    await ctx.db.insert("auditLogs", {
      actorId: userId,
      actorEmail: user.email,
      actorRole: profile.role,
      action: "profile.update",
      entityType: "userProfiles",
      entityId: profile._id,
      summary: `${user.email} updated their profile/settings`,
      createdAt: now,
    })

    return ctx.db.get(profile._id)
  },
})

export const deactivateMyAccount = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await requireAuth(ctx)
    const profile = await getUserProfile(ctx, String(user._id))
    if (!profile) return
    if (profile.role === "admin") {
      throw new Error(
        "Admin accounts cannot self-deactivate. Transfer admin role first."
      )
    }
    const now = new Date().toISOString()
    await ctx.db.patch(profile._id, {
      isActive: false,
      updatedAt: now,
    })
    await ctx.db.insert("auditLogs", {
      actorId: String(user._id),
      actorEmail: user.email,
      actorRole: profile.role,
      action: "account.deactivate",
      entityType: "userProfiles",
      entityId: profile._id,
      summary: `${user.email} deactivated their own account`,
      createdAt: now,
    })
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
    const { user, role } = await requireAdmin(ctx)
    if (role !== "admin") {
      throw new Error("Forbidden: Only admins can change user roles.")
    }
    const target = await ctx.db.get(args.profileId)
    if (!target) throw new Error("User not found.")
    await ctx.db.patch(args.profileId, {
      role: args.role,
      updatedAt: new Date().toISOString(),
    })
    await ctx.db.insert("auditLogs", {
      actorId: String(user._id),
      actorEmail: user.email,
      actorRole: role,
      action: "user.role_change",
      entityType: "userProfiles",
      entityId: args.profileId,
      summary: `Changed ${target.email} role from ${target.role} to ${args.role}`,
      createdAt: new Date().toISOString(),
    })
  },
})

export const setAccountActive = mutation({
  args: {
    profileId: v.id("userProfiles"),
    isActive: v.boolean(),
  },
  handler: async (ctx, args) => {
    const { user, role } = await requireAdmin(ctx)
    if (role !== "admin") {
      throw new Error("Forbidden: Only admins can suspend/restore accounts.")
    }
    const target = await ctx.db.get(args.profileId)
    if (!target) throw new Error("User not found.")
    if (target.userId === String(user._id) && !args.isActive) {
      throw new Error("You cannot suspend your own admin account.")
    }
    await ctx.db.patch(args.profileId, {
      isActive: args.isActive,
      updatedAt: new Date().toISOString(),
    })
    await ctx.db.insert("auditLogs", {
      actorId: String(user._id),
      actorEmail: user.email,
      actorRole: role,
      action: args.isActive ? "user.restore" : "user.suspend",
      entityType: "userProfiles",
      entityId: args.profileId,
      summary: `${args.isActive ? "Restored" : "Suspended"} account ${target.email}`,
      createdAt: new Date().toISOString(),
    })
  },
})
