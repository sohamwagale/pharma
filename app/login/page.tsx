import * as React from "react"
import type { Metadata } from "next"
import { AuthForm } from "@/components/auth/auth-form"

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to track quotes, orders, and institutional procurement accounts.",
  robots: { index: false, follow: false },
  alternates: { canonical: "/login" },
}

export default function LoginPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
          Loading sign in...
        </div>
      }
    >
      <AuthForm variant="public" />
    </React.Suspense>
  )
}
