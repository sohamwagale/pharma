"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  signIn as authSignIn,
  signUp as authSignUp,
  useSession,
} from "@/lib/auth-client"
import { useAdminStore } from "@/lib/store/admin-store"

interface AuthFormProps {
  variant: "public" | "admin"
}

export function AuthForm({ variant }: AuthFormProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { signIn } = useAdminStore()
  const { data: session, isPending: isSessionPending } = useSession()

  const defaultRedirect = variant === "admin" ? "/admin/dashboard" : "/"
  const redirectParam = searchParams.get("redirect")
  const safeRedirect =
    redirectParam && redirectParam.startsWith("/")
      ? redirectParam
      : defaultRedirect

  const [mode, setMode] = React.useState<"signin" | "signup">(
    searchParams.get("mode") === "signup" ? "signup" : "signin"
  )
  const [name, setName] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [showPassword, setShowPassword] = React.useState(false)
  const [rememberMe, setRememberMe] = React.useState(true)
  const [errorText, setErrorText] = React.useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const hasConvex = Boolean(process.env.NEXT_PUBLIC_CONVEX_URL)

  React.useEffect(() => {
    if (hasConvex && !isSessionPending && session?.user) {
      router.replace(safeRedirect)
    }
  }, [hasConvex, isSessionPending, session, router, safeRedirect])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email.includes("@")) {
      setErrorText("Please enter a valid email address.")
      return
    }
    if (password.length < 8) {
      setErrorText("Password must be at least 8 characters long.")
      return
    }
    if (mode === "signup" && name.trim().length < 2) {
      setErrorText("Please enter your full name.")
      return
    }
    setErrorText(null)

    if (!hasConvex) {
      signIn()
      toast.success("Signed in (local preview)")
      router.push(safeRedirect)
      return
    }

    setIsSubmitting(true)
    try {
      const result =
        mode === "signup"
          ? await authSignUp.email({
              name: name.trim(),
              email: email.trim(),
              password,
            })
          : await authSignIn.email({
              email: email.trim(),
              password,
              rememberMe,
            })

      if (result.error) {
        setErrorText(
          result.error.message ??
            (mode === "signup"
              ? "Could not create account. Please retry."
              : "Invalid email or password. Please retry.")
        )
        return
      }

      signIn()
      toast.success(mode === "signup" ? "Account created" : "Welcome back", {
        description:
          mode === "signup"
            ? "You are now signed in to Lumera Medical."
            : "Signed in successfully.",
      })
      router.push(safeRedirect)
    } catch {
      setErrorText("Unable to reach the authentication service. Please retry.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col justify-between bg-background text-foreground">
      {/* Top Bar */}
      <header className="w-full border-b border-border bg-card">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-4 px-5 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-lg font-semibold tracking-wide text-foreground"
          >
            <Image src="/images/soham/logo.svg" alt="" width={26} height={26} />
            <span>LUMERA</span>
          </Link>

          <div className="flex items-center gap-3">
            <Badge
              variant="secondary"
              className="hidden gap-1.5 sm:inline-flex"
            >
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              {variant === "admin"
                ? "Internal Operations Portal"
                : "Secure Better Auth"}
            </Badge>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              <span>Public Storefront</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Centered Card */}
      <main className="flex flex-1 items-center justify-center px-5 py-10">
        <div className="w-full max-w-md rounded-md border border-border bg-card p-6 shadow-sm sm:p-8">
          <div className="mb-6">
            <span className="mb-3 inline-flex items-center rounded bg-muted px-2.5 py-1 font-mono text-xs text-muted-foreground">
              {variant === "admin" ? "ADMIN ACCESS ONLY" : "LUMERA ACCOUNT"}
            </span>
            <h1 className="text-2xl font-semibold text-foreground sm:text-3xl">
              {mode === "signup"
                ? variant === "admin"
                  ? "Create Admin Account"
                  : "Create Account"
                : variant === "admin"
                  ? "Admin Portal Sign In"
                  : "Sign In"}
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {variant === "admin"
                ? "Sign in with an admin or staff account to manage inventory, SKUs, categories, and enquiries."
                : "Sign in to manage institutional quotes and procurement tools."}
            </p>
          </div>

          {errorText && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 p-3.5 text-destructive"
            >
              <AlertCircle
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <p className="text-xs">{errorText}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {mode === "signup" && (
              <div className="space-y-1.5">
                <Label htmlFor="auth-name">Full Name</Label>
                <div className="relative">
                  <User
                    className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    id="auth-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Dr. Sarah Chen"
                    className="h-11 pl-10"
                    required
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="auth-email">Email Address</Label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@lumera-medical.com"
                  className="h-11 pl-10"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="auth-password">Password</Label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={
                    mode === "signup" ? "new-password" : "current-password"
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="h-11 pr-11 pl-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="Toggle password visibility"
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {mode === "signin" && (
              <Label className="inline-flex cursor-pointer items-center gap-2 font-normal text-muted-foreground">
                <Checkbox
                  checked={rememberMe}
                  onCheckedChange={(checked) => setRememberMe(Boolean(checked))}
                />
                <span>Keep me signed in</span>
              </Label>
            )}

            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-11 w-full rounded-md font-semibold"
            >
              <span>
                {isSubmitting
                  ? mode === "signup"
                    ? "Creating Account..."
                    : "Signing In..."
                  : mode === "signup"
                    ? "Create Account"
                    : "Sign In"}
              </span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </form>

          <div className="mt-6 flex items-center justify-between border-t border-border pt-5 text-xs text-muted-foreground">
            <span>
              {mode === "signup"
                ? "Already have an account?"
                : "Need an account?"}
            </span>
            <button
              type="button"
              onClick={() => {
                setErrorText(null)
                setMode((prev) => (prev === "signin" ? "signup" : "signin"))
              }}
              className="font-semibold text-primary hover:underline"
            >
              {mode === "signup" ? "Sign in instead" : "Create account"}
            </button>
          </div>
        </div>
      </main>

      <footer className="w-full border-t border-border bg-card px-5 py-5">
        <div className="mx-auto flex max-w-[1240px] flex-col items-center justify-between gap-2 text-xs text-muted-foreground sm:flex-row">
          <span>© 2026 Lumera Medical. All rights reserved.</span>
          <span>Encrypted session authentication</span>
        </div>
      </footer>
    </div>
  )
}
