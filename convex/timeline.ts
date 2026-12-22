import { v } from "convex/values"
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server"
import type { Id } from "./_generated/dataModel"
import { isAdminCaller, requireAdmin, requireAuth } from "./auth"
import { pushAdminNotification, pushBuyerNotification } from "./notifications"
import { rateLimiter } from "./rateLimiter"
import { docTypeValidator, entityTypeValidator } from "./schema"
import { cleanString } from "./validators"

export async function recordStatusEvent(
  ctx: MutationCtx,
  args: {
    entityType: "enquiry" | "order"
    entityId: string
    referenceCode: string
    status: string
    note?: string
    actorName: string
    customerVisible?: boolean
  }
) {
  await ctx.db.insert("statusEvents", {
    entityType: args.entityType,
    entityId: args.entityId,
    referenceCode: args.referenceCode,
    status: args.status,
    note: args.note,
    actorName: args.actorName,
    customerVisible: args.customerVisible ?? true,
    createdAt: new Date().toISOString(),
  })
}

async function resolveEntityOwner(
  ctx: QueryCtx | MutationCtx,
  entityType: "enquiry" | "order",
  entityId: string
): Promise<{ email: string; referenceCode: string; link: string; adminLink: string }> {
  if (entityType === "enquiry") {
    const enq = await ctx.db.get(entityId as Id<"enquiries">)
    if (!enq) throw new Error("Enquiry not found.")
    return {
      email: enq.email.trim().toLowerCase(),
      referenceCode: enq.referenceCode,
      link: "/my-quotes",
      adminLink: `/admin/enquiries/${enq._id}`,
    }
  }
  const order = await ctx.db.get(entityId as Id<"orders">)
  if (!order) throw new Error("Order not found.")
  return {
    email: order.customerEmail.trim().toLowerCase(),
    referenceCode: order.orderNumber,
    link: "/my-quotes?tab=orders",
    adminLink: "/admin/orders",
  }
}

export const listEvents = query({
  args: {
    entityType: entityTypeValidator,
    entityId: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx)
    const admin = await isAdminCaller(ctx)
    const owner = await resolveEntityOwner(ctx, args.entityType, args.entityId)

    if (!admin && owner.email !== user.email.trim().toLowerCase()) {
      throw new Error("Forbidden")
    }

    const events = await ctx.db
      .query("statusEvents")
      .withIndex("by_entity", (q) =>
        q.eq("entityType", args.entityType).eq("entityId", args.entityId)
      )
      .order("desc")
      .collect()

    return admin ? events : events.filter((e) => e.customerVisible)
  },
})

export const listMessages = query({
  args: {
    entityType: entityTypeValidator,
    entityId: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx)
    const admin = await isAdminCaller(ctx)
    const owner = await resolveEntityOwner(ctx, args.entityType, args.entityId)

    if (!admin && owner.email !== user.email.trim().toLowerCase()) {
      throw new Error("Forbidden")
    }

    return ctx.db
      .query("threadMessages")
      .withIndex("by_entity", (q) =>
        q.eq("entityType", args.entityType).eq("entityId", args.entityId)
      )
      .order("asc")
      .collect()
  },
})

export const postMessage = mutation({
  args: {
    entityType: entityTypeValidator,
    entityId: v.string(),
    body: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx)
    const admin = await isAdminCaller(ctx)
    const owner = await resolveEntityOwner(ctx, args.entityType, args.entityId)

    if (!admin && owner.email !== user.email.trim().toLowerCase()) {
      throw new Error("Forbidden")
    }

    await rateLimiter.limit(ctx, "postMessage", {
      key: String(user._id),
      throws: true,
    })

    const body = cleanString(args.body, "Message", { max: 2000 })
    const senderRole = admin ? "admin" : "buyer"
    const senderName = user.name || user.email

    const id = await ctx.db.insert("threadMessages", {
      entityType: args.entityType,
      entityId: args.entityId,
      referenceCode: owner.referenceCode,
      senderEmail: user.email.trim().toLowerCase(),
      senderName,
      senderRole,
      body,
      createdAt: new Date().toISOString(),
    })

    if (admin) {
      await pushBuyerNotification(ctx, {
        email: owner.email,
        title: `New reply on ${owner.referenceCode}`,
        body: body.slice(0, 120),
        link: owner.link,
        entityType: args.entityType,
        referenceCode: owner.referenceCode,
      })
    } else {
      await pushAdminNotification(ctx, {
        title: `Buyer message on ${owner.referenceCode}`,
        body: `${senderName}: ${body.slice(0, 100)}`,
        link: owner.adminLink,
        entityType: args.entityType,
        referenceCode: owner.referenceCode,
      })
    }

    return id
  },
})

export const listDocuments = query({
  args: {
    entityType: entityTypeValidator,
    entityId: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx)
    const admin = await isAdminCaller(ctx)
    const owner = await resolveEntityOwner(ctx, args.entityType, args.entityId)

    if (!admin && owner.email !== user.email.trim().toLowerCase()) {
      throw new Error("Forbidden")
    }

    const docs = await ctx.db
      .query("documents")
      .withIndex("by_entity", (q) =>
        q.eq("entityType", args.entityType).eq("entityId", args.entityId)
      )
      .order("desc")
      .collect()

    return Promise.all(
      docs.map(async (doc) => ({
        ...doc,
        url: await ctx.storage.getUrl(doc.storageId),
      }))
    )
  },
})

export const attachDocument = mutation({
  args: {
    entityType: entityTypeValidator,
    entityId: v.string(),
    docType: docTypeValidator,
    title: v.string(),
    storageId: v.id("_storage"),
    fileName: v.string(),
  },
  handler: async (ctx, args) => {
    const { user } = await requireAdmin(ctx)
    const owner = await resolveEntityOwner(ctx, args.entityType, args.entityId)

    const title = cleanString(args.title, "Document title", { max: 160 })
    const fileName = cleanString(args.fileName, "File name", { max: 200 })

    const id = await ctx.db.insert("documents", {
      entityType: args.entityType,
      entityId: args.entityId,
      referenceCode: owner.referenceCode,
      docType: args.docType,
      title,
      storageId: args.storageId,
      fileName,
      uploadedBy: user.name || user.email,
      createdAt: new Date().toISOString(),
    })

    await pushBuyerNotification(ctx, {
      email: owner.email,
      title: `${args.docType} attached to ${owner.referenceCode}`,
      body: `${title} is now available for download.`,
      link: owner.link,
      entityType: args.entityType,
      referenceCode: owner.referenceCode,
    })

    return id
  },
})

export const removeDocument = mutation({
  args: { id: v.id("documents") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    const doc = await ctx.db.get(args.id)
    if (!doc) throw new Error("Document not found.")
    await ctx.storage.delete(doc.storageId).catch(() => {})
    await ctx.db.delete(args.id)
  },
})
