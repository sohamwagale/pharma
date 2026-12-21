import * as React from "react"
import { AuthForm } from "@/components/auth/auth-form"

export default function AdminLoginPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
          Loading admin sign in...
        </div>
      }
    >
      <AuthForm variant="admin" />
    </React.Suspense>
  )
}
