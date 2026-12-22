import { defineApp } from "convex/server"
import aggregate from "@convex-dev/aggregate/convex.config.js"
import betterAuth from "@convex-dev/better-auth/convex.config"
import mcp from "@convex-dev/mcp/convex.config.js"
import rateLimiter from "@convex-dev/rate-limiter/convex.config.js"
import resend from "@convex-dev/resend/convex.config.js"
import shardedCounter from "@convex-dev/sharded-counter/convex.config.js"

const app = defineApp()
app.use(betterAuth)
app.use(mcp)
app.use(rateLimiter)
app.use(resend)
app.use(aggregate)
app.use(shardedCounter)

export default app
