import * as React from "react"
import { PublicFooter } from "@/components/layout/public-footer"
import { PublicHeader } from "@/components/layout/public-header"
import { BackToTop } from "@/components/shared/back-to-top"
import { PageTransition } from "@/components/shared/page-transition"

export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <a
        href="#main-content"
        className="fixed top-3 left-3 z-50 -translate-y-[220%] rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg transition-transform focus:translate-y-0"
      >
        Skip to main content
      </a>
      <PublicHeader />
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-[1240px] flex-1 px-4 py-6 outline-none sm:px-6 sm:py-10"
      >
        <PageTransition className="flex flex-col gap-6 sm:gap-10">
          {children}
        </PageTransition>
      </main>
      <PublicFooter />
      <BackToTop />
    </div>
  )
}
