import { convexBetterAuthNextJs } from "@convex-dev/better-auth/nextjs"

function createAuthServer() {
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL
  const convexSiteUrl = process.env.NEXT_PUBLIC_CONVEX_SITE_URL

  if (!convexUrl || !convexSiteUrl) {
    return null
  }

  return convexBetterAuthNextJs({
    convexUrl,
    convexSiteUrl,
  })
}

let cachedAuthServer: ReturnType<typeof createAuthServer> | undefined

export function getAuthServer() {
  if (cachedAuthServer === undefined) {
    cachedAuthServer = createAuthServer()
  }
  return cachedAuthServer
}

export async function getToken() {
  const server = getAuthServer()
  if (!server) return undefined
  return server.getToken()
}

export async function isAuthenticated() {
  const server = getAuthServer()
  if (!server) return false
  return server.isAuthenticated()
}
