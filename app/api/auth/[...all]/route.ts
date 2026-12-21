import { NextResponse } from "next/server"
import { getAuthServer } from "@/lib/auth-server"

function notConfiguredResponse() {
  return NextResponse.json(
    {
      error:
        "Authentication backend is not configured. Set NEXT_PUBLIC_CONVEX_URL and NEXT_PUBLIC_CONVEX_SITE_URL in .env.local.",
    },
    { status: 503 }
  )
}

export async function GET(request: Request) {
  const server = getAuthServer()
  if (!server) return notConfiguredResponse()
  return server.handler.GET(request)
}

export async function POST(request: Request) {
  const server = getAuthServer()
  if (!server) return notConfiguredResponse()
  return server.handler.POST(request)
}
