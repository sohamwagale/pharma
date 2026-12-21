import * as React from "react"
import { PublicFooter } from "@/components/layout/public-footer"
import { PublicHeader } from "@/components/layout/public-header"
import { BackToTop } from "@/components/shared/back-to-top"
import { PageTransition } from "@/components/shared/page-transition"

export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <PublicHeader />
      <main className="mx-auto w-full max-w-[1240px] flex-1 px-5 py-8 sm:px-6 sm:py-10">
        <PageTransition className="flex flex-col gap-8 sm:gap-10">
          {children}
        </PageTransition>
      </main>
      <PublicFooter />
      <BackToTop />
    </div>
  )
}
