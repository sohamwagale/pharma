"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  ArrowRight,
  ClipboardList,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Search,
  Settings,
  ShoppingCart,
  X,
} from "lucide-react"
import { toast } from "sonner"
import { QuoteCartDrawer } from "@/components/enquiry/quote-cart-drawer"
import { NotificationBell } from "@/components/shared/notification-bell"
import { ThemeToggle } from "@/components/shared/theme-toggle"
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
import { signOut as authSignOut, useSession } from "@/lib/auth-client"
import { useAdminStore } from "@/lib/store/admin-store"
import { useCart } from "@/lib/store/cart-store"
import { useQuoteCart } from "@/lib/store/quote-cart-store"
import { cn } from "@/lib/utils"
import motionStyles from "@/components/shared/motion.module.css"

const NAV_LINKS = [
  { href: "/products", label: "Equipment" },
  { href: "/catalogues", label: "Catalogues" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
]

export function PublicHeader() {
  const pathname = usePathname()
  const router = useRouter()
  const { products, categories, isAdmin, signOut } = useAdminStore()
  const { data: session, isPending: isSessionPending } = useSession()
  const { itemCount: cartItemCount } = useCart()
  const { totalItems, setIsOpen: setQuoteDrawerOpen } = useQuoteCart()
  const [isSigningOut, setIsSigningOut] = React.useState(false)

  const hasConvex = Boolean(process.env.NEXT_PUBLIC_CONVEX_URL)
  const user = session?.user
  const userName = user?.name || user?.email?.split("@")[0] || "Account"
  const userInitials = userName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
  const loginHref =
    pathname && pathname !== "/login"
      ? `/login?redirect=${encodeURIComponent(pathname)}`
      : "/login"

  async function handleLogout() {
    setIsSigningOut(true)
    setMobileMenuOpen(false)
    try {
      if (hasConvex) {
        await authSignOut().catch(() => {})
      }
      signOut()
      toast.success("Signed out successfully")
      router.push("/")
      router.refresh()
    } finally {
      setIsSigningOut(false)
    }
  }
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false)
  const [searchOpen, setSearchOpen] = React.useState(false)
  const [searchQuery, setSearchQuery] = React.useState("")
  const [activeResultIdx, setActiveResultIdx] = React.useState(-1)
  const [scrolled, setScrolled] = React.useState(false)
  const [isSquishing, setIsSquishing] = React.useState(false)
  const [indicator, setIndicator] = React.useState<{
    left: number
    width: number
    visible: boolean
  }>({ left: 0, width: 0, visible: false })

  const navRef = React.useRef<HTMLElement | null>(null)
  const itemRefs = React.useRef<Record<string, HTMLAnchorElement | null>>({})
  const searchInputRef = React.useRef<HTMLInputElement | null>(null)
  const searchContainerRef = React.useRef<HTMLDivElement | null>(null)
  const squishTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(
    null
  )

  const activeHref = React.useMemo(() => {
    const match = NAV_LINKS.find((link) => pathname.startsWith(link.href))
    return match?.href ?? null
  }, [pathname])

  const deferredSearch = React.useDeferredValue(searchQuery)
  const trimmedQuery = deferredSearch.trim().toLowerCase()

  const matchingCategories = React.useMemo(() => {
    if (!trimmedQuery) return []
    return categories
      .filter(
        (cat) =>
          cat.name.toLowerCase().includes(trimmedQuery) ||
          cat.description.toLowerCase().includes(trimmedQuery)
      )
      .slice(0, 3)
  }, [categories, trimmedQuery])

  const matchingProducts = React.useMemo(() => {
    if (!trimmedQuery) return []
    return products
      .filter(
        (p) =>
          p.status === "Active" &&
          (p.name.toLowerCase().includes(trimmedQuery) ||
            p.sku.toLowerCase().includes(trimmedQuery) ||
            p.categoryName.toLowerCase().includes(trimmedQuery) ||
            p.complianceBadge.toLowerCase().includes(trimmedQuery) ||
            p.shortDescription.toLowerCase().includes(trimmedQuery))
      )
      .slice(0, 6)
  }, [products, trimmedQuery])

  const flatResultUrls = React.useMemo(
    () => [
      ...matchingCategories.map(
        (c) => `/products?category=${encodeURIComponent(c.slug)}`
      ),
      ...matchingProducts.map((p) => `/products/${p.slug}`),
    ],
    [matchingCategories, matchingProducts]
  )

  const totalMatches = flatResultUrls.length
  const showResultsDropdown = searchOpen && trimmedQuery.length > 0

  const measureIndicator = React.useCallback((href: string | null) => {
    const navEl = navRef.current
    const targetEl = href ? itemRefs.current[href] : null
    if (!navEl || !targetEl) {
      setIndicator((prev) =>
        prev.visible ? { ...prev, visible: false } : prev
      )
      return
    }
    const navRect = navEl.getBoundingClientRect()
    const targetRect = targetEl.getBoundingClientRect()
    setIndicator({
      left: targetRect.left - navRect.left,
      width: targetRect.width,
      visible: true,
    })
  }, [])

  React.useLayoutEffect(() => {
    measureIndicator(activeHref)
    const onResize = () => measureIndicator(activeHref)
    window.addEventListener("resize", onResize)
    return () => window.removeEventListener("resize", onResize)
  }, [activeHref, measureIndicator, searchOpen, scrolled])

  // Scroll-aware navbar tightening (rAF-throttled)
  React.useEffect(() => {
    let rafId: number | null = null
    const update = () => {
      rafId = null
      const next = window.scrollY > 40
      setScrolled((prev) => (prev === next ? prev : next))
    }
    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(update)
      }
    }
    update()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", onScroll)
      if (rafId !== null) window.cancelAnimationFrame(rafId)
    }
  }, [])

  // Global Cmd+K / Ctrl+K shortcut to open navbar search
  React.useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setMobileMenuOpen(false)
        setSearchOpen(true)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [])

  React.useEffect(() => {
    if (searchOpen) {
      const timer = setTimeout(() => {
        searchInputRef.current?.focus()
      }, 60)
      return () => clearTimeout(timer)
    }
  }, [searchOpen])

  React.useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (
        searchOpen &&
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setSearchOpen(false)
      }
    }
    document.addEventListener("mousedown", handleOutsideClick)
    return () => document.removeEventListener("mousedown", handleOutsideClick)
  }, [searchOpen])

  React.useEffect(() => {
    return () => {
      if (squishTimerRef.current) clearTimeout(squishTimerRef.current)
    }
  }, [])

  React.useEffect(() => {
    if (!mobileMenuOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = previous
    }
  }, [mobileMenuOpen])

  function triggerSquish(href: string) {
    measureIndicator(href)
    setIsSquishing(true)
    if (squishTimerRef.current) clearTimeout(squishTimerRef.current)
    squishTimerRef.current = setTimeout(() => {
      setIsSquishing(false)
    }, 260)
  }

  function closeSearch() {
    setSearchOpen(false)
    setActiveResultIdx(-1)
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (activeResultIdx >= 0 && flatResultUrls[activeResultIdx]) {
      const target = flatResultUrls[activeResultIdx]
      closeSearch()
      router.push(target)
      return
    }
    const trimmed = searchQuery.trim()
    closeSearch()
    if (trimmed) {
      router.push(`/products?q=${encodeURIComponent(trimmed)}`)
    } else {
      router.push("/products")
    }
  }

  function handleSearchKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      closeSearch()
      return
    }
    if (!showResultsDropdown || flatResultUrls.length === 0) return
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setActiveResultIdx((prev) => (prev + 1) % flatResultUrls.length)
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setActiveResultIdx((prev) =>
        prev <= 0 ? flatResultUrls.length - 1 : prev - 1
      )
    }
  }

  function handleSearchIconClick() {
    if (!searchOpen) {
      setMobileMenuOpen(false)
      setSearchOpen(true)
      return
    }
    if (searchQuery.trim()) {
      const trimmed = searchQuery.trim()
      closeSearch()
      router.push(`/products?q=${encodeURIComponent(trimmed)}`)
    } else {
      closeSearch()
    }
  }

  return (
    <>
      <div
        className={cn(
          "pointer-events-none sticky z-40 px-4 transition-[top] duration-300 sm:px-6",
          scrolled ? "top-2" : "top-3"
        )}
      >
        <header
          className={cn(
            "pointer-events-auto mx-auto flex max-w-[1240px] items-center justify-between gap-3 rounded-md border border-border/80 px-4 transition-all duration-300 sm:gap-5 sm:px-5",
            scrolled
              ? "h-12 bg-card/85 shadow-lg shadow-foreground/10 backdrop-blur-2xl sm:h-14"
              : "h-14 bg-card/72 shadow-md shadow-foreground/5 backdrop-blur-xl sm:h-16"
          )}
        >
          {/* Brand Mark */}
          <Link
            href="/"
            className={cn(
              "inline-flex shrink-0 items-center gap-2.5 pl-1 text-base font-semibold tracking-wide text-foreground transition-all active:scale-95 sm:text-lg",
              searchOpen && "hidden sm:inline-flex"
            )}
          >
            <Image
              src="/images/soham/logo.svg"
              alt=""
              width={24}
              height={24}
            />
            <span>LUMERA</span>
          </Link>

          {/* Desktop Primary Navigation with Sliding Squish Pill */}
          <nav
            ref={navRef}
            aria-label="Primary navigation"
            onMouseLeave={() => measureIndicator(activeHref)}
            className={cn(
              "relative hidden items-center gap-1 rounded-md border border-border/50 bg-muted/45 p-1 transition-opacity duration-200 lg:flex",
              searchOpen && "lg:opacity-90"
            )}
          >
            {/* Sliding Active Pill */}
            <span
              aria-hidden="true"
              style={{
                width: `${indicator.width}px`,
                transform: `translate3d(${indicator.left}px, 0, 0) ${
                  isSquishing
                    ? "scaleX(1.08) scaleY(0.86)"
                    : "scaleX(1) scaleY(1)"
                }`,
                opacity: indicator.visible ? 1 : 0,
                transitionTimingFunction: "cubic-bezier(0.34, 1.48, 0.64, 1)",
              }}
              className="pointer-events-none absolute top-1 bottom-1 left-0 rounded-md border border-border/80 bg-card shadow-sm transition-[transform,width,opacity] duration-300"
            />

            {NAV_LINKS.map((link) => {
              const active = activeHref === link.href
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  ref={(el) => {
                    itemRefs.current[link.href] = el
                  }}
                  onMouseEnter={() => measureIndicator(link.href)}
                  onFocus={() => measureIndicator(link.href)}
                  onClick={() => {
                    triggerSquish(link.href)
                    setMobileMenuOpen(false)
                  }}
                  className={cn(
                    "relative z-10 rounded-md px-4 py-1.5 text-sm font-medium whitespace-nowrap transition-[color,transform] duration-200 active:scale-[0.94]",
                    active
                      ? "font-semibold text-primary"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {link.label}
                </Link>
              )
            })}
          </nav>

          {/* Global Header Actions + Inline Realtime Search */}
          <div
            ref={searchContainerRef}
            className={cn(
              "flex shrink-0 items-center gap-2",
              searchOpen && "flex-1 justify-end sm:flex-initial"
            )}
          >
            <div
              className={cn(
                "relative",
                searchOpen && "flex-1 sm:flex-initial"
              )}
            >
              <form
                onSubmit={handleSearchSubmit}
                className={cn(
                  "flex h-9 items-center overflow-hidden rounded-md border transition-all duration-300 ease-out",
                  searchOpen
                    ? "w-full border-border bg-background/95 pr-1 pl-3.5 shadow-inner sm:w-64"
                    : "w-9 justify-center border-border/80 bg-card/70 hover:bg-card"
                )}
              >
                {searchOpen && (
                  <input
                    ref={searchInputRef}
                    type="search"
                    role="combobox"
                    aria-autocomplete="list"
                    aria-expanded={showResultsDropdown}
                    aria-controls="navbar-search-results"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value)
                      setActiveResultIdx(-1)
                    }}
                    onKeyDown={handleSearchKeyDown}
                    placeholder="Search SKU or product... (⌘K)"
                    aria-label="Search medical products"
                    className="min-w-0 flex-1 border-0 bg-transparent pr-2 text-sm text-foreground outline-none placeholder:text-muted-foreground"
                  />
                )}

                {searchOpen && (
                  <button
                    type="button"
                    aria-label="Close search"
                    onClick={() => {
                      setSearchQuery("")
                      closeSearch()
                    }}
                    className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                )}

                <button
                  type="button"
                  title="Search (⌘K / Ctrl+K)"
                  aria-label={
                    searchOpen ? "Submit search" : "Search medical products"
                  }
                  aria-expanded={searchOpen}
                  onClick={handleSearchIconClick}
                  className={cn(
                    "flex shrink-0 cursor-pointer items-center justify-center rounded-md text-foreground transition-transform active:scale-90",
                    searchOpen
                      ? "h-7 w-7 hover:bg-primary hover:text-primary-foreground"
                      : "h-9 w-9"
                  )}
                >
                  <Search className="size-4" aria-hidden="true" />
                </button>
              </form>

              {/* Realtime Search Results Dropdown */}
              {showResultsDropdown && (
                <div
                  id="navbar-search-results"
                  role="listbox"
                  aria-label="Search results"
                  className="absolute top-[calc(100%+0.5rem)] left-0 z-50 flex max-h-[70vh] w-full flex-col overflow-hidden rounded-lg border border-border bg-popover/95 text-popover-foreground shadow-lg backdrop-blur-xl sm:w-80 md:w-96"
                >
                  {totalMatches === 0 ? (
                    <div className="space-y-1 px-3 py-6 text-center">
                      <p className="text-sm font-medium text-foreground">
                        No matching products found
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Try searching by SKU (e.g. MV-CSS) or category name.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto p-1.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                      {matchingCategories.length > 0 && (
                        <div>
                          <p className="px-2.5 py-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                            Categories
                          </p>
                          <div className="space-y-0.5">
                            {matchingCategories.map((cat, idx) => (
                              <Link
                                key={cat.id}
                                href={`/products?category=${encodeURIComponent(cat.slug)}`}
                                onClick={closeSearch}
                                className={cn(
                                  "flex items-center justify-between gap-2 rounded-md px-2.5 py-2 text-sm transition-colors",
                                  activeResultIdx === idx
                                    ? "bg-accent text-accent-foreground"
                                    : "hover:bg-accent hover:text-accent-foreground"
                                )}
                              >
                                <span className="truncate font-medium">
                                  {cat.name}
                                </span>
                                <ArrowRight
                                  className="size-3.5 shrink-0 text-muted-foreground"
                                  aria-hidden="true"
                                />
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}

                      {matchingProducts.length > 0 && (
                        <div>
                          <p className="px-2.5 py-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                            Products
                          </p>
                          <div className="space-y-0.5">
                            {matchingProducts.map((product, pIdx) => {
                              const flatIdx = matchingCategories.length + pIdx
                              return (
                                <Link
                                  key={product.id}
                                  href={`/products/${product.slug}`}
                                  onClick={closeSearch}
                                  className={cn(
                                    "flex items-center gap-3 rounded-md px-2.5 py-2 transition-colors",
                                    activeResultIdx === flatIdx
                                      ? "bg-accent text-accent-foreground"
                                      : "hover:bg-accent hover:text-accent-foreground"
                                  )}
                                >
                                  <Image
                                    src={
                                      product.images[0] ||
                                      "/images/homepage_desktop/image_4.png"
                                    }
                                    alt={product.name}
                                    width={40}
                                    height={40}
                                    className="h-10 w-10 shrink-0 rounded-md border border-border bg-muted object-cover dark:brightness-95"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <span className="block truncate text-sm font-medium text-foreground">
                                      {product.name}
                                    </span>
                                    <span className="block truncate text-xs text-muted-foreground">
                                      <span className="font-mono text-primary">
                                        {product.sku}
                                      </span>{" "}
                                      · {product.categoryName}
                                    </span>
                                  </div>
                                </Link>
                              )
                            })}
                          </div>
                        </div>
                      )}

                      </div>

                      <div className="shrink-0 border-t border-border/60 bg-popover/95 p-1.5">
                        <Link
                          href={`/products?q=${encodeURIComponent(searchQuery.trim())}`}
                          onClick={closeSearch}
                          className="flex items-center justify-center gap-1.5 rounded-md px-2.5 py-2 text-xs font-semibold text-primary transition-colors hover:bg-accent"
                        >
                          <span>
                            View all results for &ldquo;{searchQuery.trim()}
                            &rdquo;
                          </span>
                          <ArrowRight className="size-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            <ThemeToggle />

            {user && hasConvex && (
              <NotificationBell scope="buyer" enabled />
            )}

            {/* Direct Buy Cart Link */}
            <Link
              href="/checkout"
              aria-label={`Open shopping cart (${cartItemCount} items)`}
              title="Shopping Cart & Checkout"
              className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-card/70 text-foreground transition-transform hover:bg-card active:scale-90"
            >
              <ShoppingCart className="size-4" aria-hidden="true" />
              {cartItemCount > 0 && (
                <span
                  key={cartItemCount}
                  className={cn(
                    "absolute -top-1 -right-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-md bg-emerald-600 px-1 text-[10px] font-semibold text-white tabular-nums",
                    motionStyles.cartBump
                  )}
                >
                  {cartItemCount > 9 ? "9+" : cartItemCount}
                </span>
              )}
            </Link>

            {/* Multi-item Quote Tray Trigger */}
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={`Open quote list (${totalItems} items)`}
              title="Quote List"
              onClick={() => setQuoteDrawerOpen(true)}
              className="relative shrink-0 rounded-md bg-card/70 transition-transform hover:bg-card active:scale-90"
            >
              <ClipboardList className="size-4" aria-hidden="true" />
              {totalItems > 0 && (
                <span
                  key={totalItems}
                  className={cn(
                    "absolute -top-1 -right-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-md bg-primary px-1 text-[10px] font-semibold text-primary-foreground tabular-nums",
                    motionStyles.cartBump
                  )}
                >
                  {totalItems > 9 ? "9+" : totalItems}
                </span>
              )}
            </Button>

            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label="Account menu"
                  className="hidden h-9 shrink-0 cursor-pointer items-center gap-2 rounded-md border border-border bg-card/70 pr-3 pl-1.5 text-sm font-medium text-foreground transition-colors outline-none hover:bg-card sm:inline-flex"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded bg-primary text-[11px] font-semibold text-primary-foreground">
                    {userInitials || "U"}
                  </span>
                  <span className="hidden max-w-[96px] truncate md:inline">
                    {userName}
                  </span>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="font-normal">
                      <span className="block truncate text-sm font-semibold text-foreground">
                        {userName}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {user.email}
                      </span>
                    </DropdownMenuLabel>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => router.push("/my-quotes")}>
                    <ClipboardList className="size-4" aria-hidden="true" />
                    <span>My Quotes &amp; Orders</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push("/track")}>
                    <Search className="size-4" aria-hidden="true" />
                    <span>Track Order</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push("/settings")}>
                    <Settings className="size-4" aria-hidden="true" />
                    <span>Profile &amp; Settings</span>
                  </DropdownMenuItem>
                  {isAdmin && (
                    <DropdownMenuItem
                      onClick={() => router.push("/admin/dashboard")}
                    >
                      <LayoutDashboard className="size-4" aria-hidden="true" />
                      <span>Admin Dashboard</span>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    disabled={isSigningOut}
                    onClick={handleLogout}
                  >
                    <LogOut className="size-4" aria-hidden="true" />
                    <span>{isSigningOut ? "Signing out..." : "Log out"}</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              !isSessionPending && (
                <Link
                  href={loginHref}
                  className="hidden shrink-0 items-center gap-1.5 rounded-md border border-border bg-card/70 px-3.5 py-2 text-sm font-semibold whitespace-nowrap text-foreground transition-colors hover:bg-card sm:inline-flex"
                >
                  <LogIn className="size-4" aria-hidden="true" />
                  <span>Log in</span>
                </Link>
              )
            )}

            <Link
              href="/request-quote"
              className="hidden items-center justify-center rounded-md bg-primary px-5 py-2 text-sm font-semibold whitespace-nowrap text-primary-foreground transition-all hover:bg-primary/90 active:scale-95 sm:inline-flex"
            >
              Request Quote
            </Link>

            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={
                mobileMenuOpen
                  ? "Close navigation menu"
                  : "Open navigation menu"
              }
              aria-expanded={mobileMenuOpen}
              onClick={() => {
                closeSearch()
                setMobileMenuOpen((prev) => !prev)
              }}
              className="shrink-0 rounded-md bg-card/70 transition-transform hover:bg-card active:scale-90 lg:hidden"
            >
              {mobileMenuOpen ? (
                <X className="size-4" aria-hidden="true" />
              ) : (
                <Menu className="size-4" aria-hidden="true" />
              )}
            </Button>
          </div>
        </header>

        {/* Collapsible Floating Mobile Navigation */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="pointer-events-auto mx-auto mt-2.5 flex max-w-[1240px] flex-col gap-1.5 rounded-lg border border-border/80 bg-card/85 px-4 py-4 shadow-xl shadow-foreground/5 backdrop-blur-xl lg:hidden"
          >
            {NAV_LINKS.map((link) => {
              const active = activeHref === link.href
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "rounded-md px-4 py-2.5 text-sm font-medium transition-all active:scale-[0.97]",
                    active
                      ? "bg-accent font-semibold text-accent-foreground"
                      : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                  )}
                >
                  {link.label}
                </Link>
              )
            })}
            <div className="mt-2 flex flex-col gap-1.5 border-t border-border pt-3">
              {user ? (
                <>
                  <div className="px-4 py-1">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {userName}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {user.email}
                    </p>
                  </div>
                  <Link
                    href="/my-quotes"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium text-foreground hover:bg-muted/70"
                  >
                    <ClipboardList className="size-4" aria-hidden="true" />
                    <span>My Quotes &amp; Orders</span>
                  </Link>
                  <Link
                    href="/track"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium text-foreground hover:bg-muted/70"
                  >
                    <Search className="size-4" aria-hidden="true" />
                    <span>Track Order</span>
                  </Link>
                  <Link
                    href="/settings"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium text-foreground hover:bg-muted/70"
                  >
                    <Settings className="size-4" aria-hidden="true" />
                    <span>Profile &amp; Settings</span>
                  </Link>
                  {isAdmin && (
                    <Link
                      href="/admin/dashboard"
                      onClick={() => setMobileMenuOpen(false)}
                      className="inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium text-foreground hover:bg-muted/70"
                    >
                      <LayoutDashboard className="size-4" aria-hidden="true" />
                      <span>Admin Dashboard</span>
                    </Link>
                  )}
                  <button
                    type="button"
                    disabled={isSigningOut}
                    onClick={handleLogout}
                    className="inline-flex items-center gap-2 rounded-md px-4 py-2 text-left text-sm font-semibold text-destructive hover:bg-destructive/10"
                  >
                    <LogOut className="size-4" aria-hidden="true" />
                    <span>{isSigningOut ? "Signing out..." : "Log out"}</span>
                  </button>
                </>
              ) : (
                <Link
                  href={loginHref}
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-border px-5 py-2.5 text-sm font-semibold text-foreground"
                >
                  <LogIn className="size-4" aria-hidden="true" />
                  <span>Log in</span>
                </Link>
              )}
              <Link
                href="/request-quote"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full rounded-md bg-primary px-5 py-2.5 text-center text-sm font-semibold text-primary-foreground transition-transform active:scale-[0.97]"
              >
                Request Quote
              </Link>
            </div>
          </nav>
        )}
      </div>

      <QuoteCartDrawer />
    </>
  )
}
