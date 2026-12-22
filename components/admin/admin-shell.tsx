"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  Bell,
  Boxes,
  Database,
  ExternalLink,
  FileText,
  FolderTree,
  Globe,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  ReceiptText,
  Search,
  Settings,
  ShoppingBag,
  Stethoscope,
  Users,
  X,
} from "lucide-react"
import { PageTransition } from "@/components/shared/page-transition"
import { ThemeToggle } from "@/components/shared/theme-toggle"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { signOut as authSignOut, useSession } from "@/lib/auth-client"
import { useAdminStore } from "@/lib/store/admin-store"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

interface AdminShellProps {
  title: string
  subtitleBadge?: string
  headerAction?: React.ReactNode
  searchValue?: string
  onSearchChange?: (val: string) => void
  searchPlaceholder?: string
  children: React.ReactNode
}

export function AdminShell({
  title,
  subtitleBadge,
  headerAction,
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search SKUs, enquiries, hospitals...",
  children,
}: AdminShellProps) {
  const pathname = usePathname()
  const router = useRouter()
  const {
    enquiries,
    contactMessages,
    userProfile,
    isAdmin,
    isDbEmpty,
    seedDatabase,
    signOut,
    updateEnquiryStatus,
    updateContactMessageStatus,
  } = useAdminStore()
  const { data: session, isPending: isSessionPending } = useSession()
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false)
  const [localSearch, setLocalSearch] = React.useState("")
  const [isSeeding, setIsSeeding] = React.useState(false)

  React.useEffect(() => {
    try {
      const saved = window.localStorage.getItem(
        "lumera_admin_sidebar_collapsed"
      )
      if (saved === "1") {
        queueMicrotask(() => setSidebarCollapsed(true))
      }
    } catch {
      // Ignore storage errors
    }
  }, [])

  function toggleSidebar() {
    setSidebarCollapsed((prev) => {
      const next = !prev
      try {
        window.localStorage.setItem(
          "lumera_admin_sidebar_collapsed",
          next ? "1" : "0"
        )
      } catch {
        // Ignore storage errors
      }
      return next
    })
  }

  const hasConvex = Boolean(process.env.NEXT_PUBLIC_CONVEX_URL)

  React.useEffect(() => {
    if (hasConvex && !isSessionPending && !session?.user) {
      router.replace("/admin/login")
    }
  }, [hasConvex, isSessionPending, session, router])

  const userName = session?.user?.name || "Admin User"
  const userEmail = session?.user?.email || "Procurement Admin"
  const userInitials = userName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")

  async function handleSignOut() {
    if (hasConvex) {
      await authSignOut().catch(() => {})
    }
    signOut()
    toast.success("Signed out successfully")
    router.replace("/login")
    router.refresh()
  }

  async function handleSeedDatabase() {
    setIsSeeding(true)
    try {
      await seedDatabase()
    } finally {
      setIsSeeding(false)
    }
  }

  if (hasConvex && (isSessionPending || !session?.user)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        Verifying admin session...
      </div>
    )
  }

  if (hasConvex && userProfile && !isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-6">
        <div className="w-full max-w-md space-y-4 rounded-md border border-border bg-card p-8 text-center">
          <Badge variant="destructive" className="mx-auto">
            Access Restricted
          </Badge>
          <h1 className="text-xl font-semibold text-foreground">
            Admin Privileges Required
          </h1>
          <p className="text-sm text-muted-foreground">
            Your account ({session?.user?.email}) has the{" "}
            <span className="font-mono text-foreground">
              {userProfile.role}
            </span>{" "}
            role and cannot access internal operations or inventory.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <Link
              href="/"
              className="rounded-md bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
            >
              Return Home
            </Link>
            <Button
              type="button"
              variant="outline"
              onClick={handleSignOut}
              className="rounded-md"
            >
              Sign Out
            </Button>
          </div>
        </div>
      </div>
    )
  }

  const newEnquiries = enquiries.filter((e) => e.status === "New")
  const newMessages = contactMessages.filter((m) => m.status === "New")
  const newEnquiriesCount = newEnquiries.length
  const newMessagesCount = newMessages.length
  const totalNotifications = newEnquiriesCount + newMessagesCount

  const navItems = [
    {
      href: "/admin/dashboard",
      label: "Overview",
      icon: LayoutDashboard,
    },
    {
      href: "/admin/inventory",
      label: "Inventory",
      icon: Boxes,
    },
    {
      href: "/admin/orders",
      label: "Orders",
      icon: ShoppingBag,
    },
    {
      href: "/admin/products",
      label: "Products",
      icon: Package,
    },
    {
      href: "/admin/categories",
      label: "Categories",
      icon: FolderTree,
    },
    {
      href: "/admin/enquiries",
      label: "Enquiries",
      icon: ReceiptText,
      badge: newEnquiriesCount,
    },
    {
      href: "/admin/messages",
      label: "Messages",
      icon: Mail,
      badge: newMessagesCount,
    },
    {
      href: "/admin/catalogues",
      label: "Catalogues",
      icon: FileText,
    },
    {
      href: "/admin/content",
      label: "Site Content",
      icon: Globe,
    },
    {
      href: "/admin/settings",
      label: "Settings",
      icon: Settings,
    },
    ...(userProfile?.role === "admin"
      ? [
          {
            href: "/admin/users",
            label: "Users & Roles",
            icon: Users,
          },
        ]
      : []),
  ]

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!onSearchChange && localSearch.trim()) {
      router.push(`/admin/products?q=${encodeURIComponent(localSearch.trim())}`)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground lg:flex-row">
      {/* Desktop Left Sidebar (Collapsible) */}
      <aside
        className={cn(
          "hidden shrink-0 flex-col justify-between border-r border-border bg-card transition-[width] duration-200 ease-out lg:flex",
          sidebarCollapsed ? "w-[72px]" : "w-64"
        )}
      >
        <div>
          <div
            className={cn(
              "flex h-16 items-center border-b border-border",
              sidebarCollapsed
                ? "justify-center px-2"
                : "justify-between px-4 pl-5"
            )}
          >
            <Link
              href="/admin/dashboard"
              title="Lumera Admin"
              className="flex min-w-0 items-center gap-3"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Stethoscope className="size-4.5" aria-hidden="true" />
              </span>
              {!sidebarCollapsed && (
                <span className="truncate text-base font-semibold text-primary">
                  Lumera Admin
                </span>
              )}
            </Link>
            {!sidebarCollapsed && (
              <button
                type="button"
                onClick={toggleSidebar}
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <PanelLeftClose className="size-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <nav
            className={cn("space-y-1 p-3", sidebarCollapsed && "px-2.5")}
            aria-label="Admin Navigation"
          >
            {sidebarCollapsed && (
              <button
                type="button"
                onClick={toggleSidebar}
                aria-label="Expand sidebar"
                title="Expand sidebar"
                className="mb-1 flex h-10 w-full cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <PanelLeftOpen className="size-4" aria-hidden="true" />
              </button>
            )}

            {navItems.map((item) => {
              const Icon = item.icon
              const active = pathname.startsWith(item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={sidebarCollapsed ? item.label : undefined}
                  aria-label={sidebarCollapsed ? item.label : undefined}
                  className={cn(
                    "relative flex items-center rounded-lg text-sm font-semibold transition-colors",
                    sidebarCollapsed
                      ? "h-10 w-full justify-center px-0"
                      : "justify-between px-3.5 py-2.5",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <Icon className="size-4.5 shrink-0" aria-hidden="true" />
                    {!sidebarCollapsed && (
                      <span className="truncate">{item.label}</span>
                    )}
                  </span>
                  {typeof item.badge === "number" &&
                    item.badge > 0 &&
                    (sidebarCollapsed ? (
                      <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-md bg-primary" />
                    ) : (
                      <span
                        className={cn(
                          "shrink-0 rounded-md px-2 py-0.5 text-xs font-semibold",
                          active
                            ? "bg-primary-foreground/20 text-primary-foreground"
                            : "bg-accent text-accent-foreground"
                        )}
                      >
                        {item.badge}
                      </span>
                    ))}
                </Link>
              )
            })}
          </nav>
        </div>

        <div className="space-y-1.5 border-t border-border p-3">
          <Link
            href="/"
            title={sidebarCollapsed ? "View Public Site" : undefined}
            aria-label={sidebarCollapsed ? "View Public Site" : undefined}
            className={cn(
              "flex items-center rounded-lg text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
              sidebarCollapsed
                ? "h-10 w-full justify-center"
                : "gap-3 px-3.5 py-2"
            )}
          >
            <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
            {!sidebarCollapsed && <span>View Public Site</span>}
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            title={sidebarCollapsed ? "Sign Out" : undefined}
            aria-label={sidebarCollapsed ? "Sign Out" : undefined}
            className={cn(
              "flex w-full cursor-pointer items-center rounded-lg text-sm text-destructive transition-colors hover:bg-destructive/10",
              sidebarCollapsed ? "h-10 justify-center" : "gap-3 px-3.5 py-2"
            )}
          >
            <LogOut className="size-4 shrink-0" aria-hidden="true" />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Sticky Mobile Admin Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-card lg:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Stethoscope className="size-4" aria-hidden="true" />
            </span>
            <span className="text-base font-semibold text-primary">
              Lumera Admin
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Toggle admin menu"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? (
              <X className="size-4.5" aria-hidden="true" />
            ) : (
              <Menu className="size-4.5" aria-hidden="true" />
            )}
          </Button>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile admin navigation"
            className="space-y-1 border-t border-border bg-muted/40 px-4 py-3"
          >
            {navItems.map((item) => {
              const active = pathname.startsWith(item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center justify-between rounded-lg px-3 py-2 text-sm font-semibold",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "text-foreground hover:bg-muted"
                  )}
                >
                  <span>{item.label}</span>
                  {typeof item.badge === "number" && item.badge > 0 && (
                    <Badge variant="secondary">{item.badge} New</Badge>
                  )}
                </Link>
              )
            })}
            <Link
              href="/"
              className="block rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted"
            >
              View Public Site
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="block w-full rounded-lg px-3 py-2 text-left text-sm font-semibold text-destructive hover:bg-destructive/10"
            >
              Sign Out
            </button>
          </nav>
        )}
      </header>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Desktop Top Bar */}
        <header className="hidden h-16 items-center justify-between gap-4 border-b border-border bg-card px-8 lg:flex">
          <div className="flex min-w-0 items-center gap-3">
            <h1 className="truncate text-lg font-semibold text-foreground">
              {title}
            </h1>
            {subtitleBadge && (
              <Badge variant="secondary" className="shrink-0">
                {subtitleBadge}
              </Badge>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-4">
            {headerAction}
            {!headerAction && (
              <form onSubmit={handleSearchSubmit} className="relative w-72">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  placeholder={searchPlaceholder}
                  value={searchValue !== undefined ? searchValue : localSearch}
                  onChange={(e) =>
                    onSearchChange
                      ? onSearchChange(e.target.value)
                      : setLocalSearch(e.target.value)
                  }
                  className="rounded-md pl-9"
                />
              </form>
            )}

            {/* Quick-Create (+) Command Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label="Quick create menu"
                title="Quick Create"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-md bg-primary text-primary-foreground transition-all outline-none hover:bg-primary/90 active:scale-90"
              >
                <Plus className="size-4.5" aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                    Quick Actions
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => router.push("/admin/products/new")}
                  className="cursor-pointer"
                >
                  <Package className="size-4 text-primary" aria-hidden="true" />
                  <span>New Product SKU</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => router.push("/admin/catalogues")}
                  className="cursor-pointer"
                >
                  <FileText
                    className="size-4 text-primary"
                    aria-hidden="true"
                  />
                  <span>Upload PDF Catalogue</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => router.push("/admin/inventory")}
                  className="cursor-pointer"
                >
                  <Boxes className="size-4 text-primary" aria-hidden="true" />
                  <span>Manage Inventory</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => router.push("/admin/enquiries")}
                  className="cursor-pointer"
                >
                  <ReceiptText className="size-4" aria-hidden="true" />
                  <span>Review Pending Enquiries</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <ThemeToggle className="h-10 w-10 border-border bg-muted/50 hover:bg-muted" />

            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label="Pending enquiries"
                className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-md border border-border bg-muted/50 text-foreground transition-colors outline-none hover:bg-muted"
              >
                <Bell className="size-4.5" aria-hidden="true" />
                {totalNotifications > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-md bg-primary px-1 text-[10px] font-semibold text-primary-foreground tabular-nums">
                    {totalNotifications > 9 ? "9+" : totalNotifications}
                  </span>
                )}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="flex items-center justify-between gap-2 font-normal">
                    <span className="text-sm font-semibold text-foreground">
                      Notifications
                    </span>
                    <Badge variant="secondary" className="text-xs">
                      {totalNotifications > 0
                        ? `${totalNotifications} pending`
                        : "All caught up"}
                    </Badge>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />

                {totalNotifications === 0 ? (
                  <div className="px-3 py-6 text-center text-xs text-muted-foreground">
                    No pending enquiries or unread messages.
                  </div>
                ) : (
                  <>
                    {newEnquiries.slice(0, 4).map((enq) => (
                      <DropdownMenuItem
                        key={enq.id}
                        onClick={() => {
                          updateEnquiryStatus(
                            enq.id,
                            "In Review",
                            enq.internalNote
                          )
                          router.push(`/admin/enquiries/${enq.id}`)
                        }}
                        className="flex cursor-pointer flex-col items-start gap-0.5 py-2.5"
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5 font-mono text-xs font-semibold text-primary">
                            <ReceiptText
                              className="size-3.5"
                              aria-hidden="true"
                            />
                            {enq.referenceCode}
                          </span>
                          <span className="shrink-0 text-[11px] text-muted-foreground">
                            {enq.relativeTime}
                          </span>
                        </div>
                        <span className="w-full truncate text-xs font-medium text-foreground">
                          {enq.institutionName}
                        </span>
                        <span className="w-full truncate text-[11px] text-muted-foreground">
                          {enq.primaryCategory} · {enq.estimatedVolume}
                        </span>
                      </DropdownMenuItem>
                    ))}

                    {newMessages.slice(0, 3).map((msg) => (
                      <DropdownMenuItem
                        key={msg.id}
                        onClick={() => {
                          updateContactMessageStatus(msg.id, "Read")
                          router.push("/admin/messages")
                        }}
                        className="flex cursor-pointer flex-col items-start gap-0.5 py-2.5"
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                            <Mail
                              className="size-3.5 text-primary"
                              aria-hidden="true"
                            />
                            {msg.name}
                          </span>
                          <span className="shrink-0 text-[11px] text-muted-foreground">
                            {msg.submittedAt}
                          </span>
                        </div>
                        <span className="w-full truncate text-[11px] text-muted-foreground">
                          {msg.organization} · {msg.message}
                        </span>
                      </DropdownMenuItem>
                    ))}
                  </>
                )}

                <DropdownMenuSeparator />
                <div className="grid grid-cols-2 gap-1 p-0.5">
                  <DropdownMenuItem
                    onClick={() => router.push("/admin/enquiries")}
                    className="cursor-pointer justify-center text-xs font-semibold text-primary"
                  >
                    All Enquiries
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => router.push("/admin/messages")}
                    className="cursor-pointer justify-center text-xs font-semibold text-foreground"
                  >
                    All Messages
                  </DropdownMenuItem>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger
                className="flex cursor-pointer items-center gap-2.5 border-l border-border pl-3 outline-none"
                aria-label="Admin profile menu"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-xs font-semibold text-primary-foreground">
                  {userInitials || "AD"}
                </span>
                <div className="text-left leading-tight">
                  <span className="block text-sm font-semibold text-foreground">
                    {userName}
                  </span>
                  <span className="block max-w-[160px] truncate text-xs text-muted-foreground">
                    {userEmail}
                  </span>
                </div>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="font-normal">
                    <span className="block truncate text-sm font-semibold text-foreground">
                      {userName}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {userEmail}
                    </span>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push("/admin/settings")}>
                  <Settings className="size-4" aria-hidden="true" />
                  <span>Profile &amp; Settings</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => router.push("/")}>
                  <ExternalLink className="size-4" aria-hidden="true" />
                  <span>View Public Site</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onClick={handleSignOut}>
                  <LogOut className="size-4" aria-hidden="true" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 space-y-6 p-4 sm:p-6 lg:p-8">
          {isDbEmpty && (
            <div className="flex flex-col justify-between gap-4 rounded-md border border-border bg-accent/60 p-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <Database
                  className="mt-0.5 size-5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Convex database is currently empty
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Currently displaying fallback preview data. Seed initial
                    categories, products, inventory balances, catalogues, and
                    enquiries to enable full CRUD.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={handleSeedDatabase}
                disabled={isSeeding}
                className="shrink-0 rounded-md font-semibold"
              >
                {isSeeding ? "Initializing..." : "Initialize Database"}
              </Button>
            </div>
          )}
          <PageTransition className="space-y-6">{children}</PageTransition>
        </main>
      </div>
    </div>
  )
}
