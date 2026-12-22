import { Resend } from "@convex-dev/resend"
import { v } from "convex/values"
import { components } from "./_generated/api"
import { internalAction } from "./_generated/server"

/**
 * Durable transactional email delivery via @convex-dev/resend.
 * Configure RESEND_API_KEY (and optionally RESEND_FROM_EMAIL,
 * RESEND_WEBHOOK_SECRET, RESEND_TEST_MODE=false) in Convex env.
 * Defaults to testMode: true unless RESEND_TEST_MODE is explicitly "false".
 */
export const resend: Resend = new Resend(components.resend, {
  testMode: process.env.RESEND_TEST_MODE !== "false",
})

export const sendTransactionalEmail = internalAction({
  args: {
    to: v.string(),
    subject: v.string(),
    html: v.string(),
    idempotencyKey: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    if (!process.env.RESEND_API_KEY) {
      console.info(
        `[email:skipped] RESEND_API_KEY not set — would send "${args.subject}" to ${args.to}`
      )
      return { sent: false, reason: "RESEND_API_KEY not configured" }
    }

    const from =
      process.env.RESEND_FROM_EMAIL ?? "Lumera Medical <orders@resend.dev>"

    try {
      const emailId = await resend.sendEmail(ctx, {
        from,
        to: args.to,
        subject: args.subject,
        html: args.html,
        ...(args.idempotencyKey
          ? { idempotencyKey: args.idempotencyKey }
          : {}),
      })
      return { sent: true, emailId: String(emailId) }
    } catch (err) {
      console.error("[email:error]", err)
      return { sent: false, reason: String(err) }
    }
  },
})
