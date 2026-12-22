import { httpRouter } from "convex/server"
import { httpAction } from "./_generated/server"
import { authComponent, createAuth } from "./auth"
import { resend } from "./email"
import { mcp } from "./mcp"

const http = httpRouter()

authComponent.registerRoutes(http, createAuth, {
  cors: true,
})

mcp.registerRoutes(http)

http.route({
  path: "/resend-webhook",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    return await resend.handleResendEventWebhook(ctx, req)
  }),
})

export default http
