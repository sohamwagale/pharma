"use client"

import * as React from "react"
import { CheckCircle2 } from "lucide-react"
import { toast } from "sonner"
import { AdminShell } from "@/components/admin/admin-shell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useAdminStore } from "@/lib/store/admin-store"

export default function AdminSiteContentPage() {
  const { siteContent, updateSiteContent } = useAdminStore()
  const contentKey = `${siteContent.heroHeadline}|${siteContent.utilityAnnouncement}|${siteContent.contactEmail}`
  return (
    <SiteContentForm
      key={contentKey}
      siteContent={siteContent}
      updateSiteContent={updateSiteContent}
    />
  )
}

function SiteContentForm({
  siteContent,
  updateSiteContent,
}: {
  siteContent: ReturnType<typeof useAdminStore>["siteContent"]
  updateSiteContent: ReturnType<typeof useAdminStore>["updateSiteContent"]
}) {
  const [heroBadge, setHeroBadge] = React.useState(siteContent.heroBadge)
  const [heroHeadline, setHeroHeadline] = React.useState(
    siteContent.heroHeadline
  )
  const [heroSubheadline, setHeroSubheadline] = React.useState(
    siteContent.heroSubheadline
  )
  const [heroPrimaryCta, setHeroPrimaryCta] = React.useState(
    siteContent.heroPrimaryCta
  )
  const [heroSecondaryCta, setHeroSecondaryCta] = React.useState(
    siteContent.heroSecondaryCta
  )
  const [aboutHeadline, setAboutHeadline] = React.useState(
    siteContent.aboutHeadline
  )
  const [aboutDescription, setAboutDescription] = React.useState(
    siteContent.aboutDescription
  )
  const [utilityAnnouncement, setUtilityAnnouncement] = React.useState(
    siteContent.utilityAnnouncement
  )
  const [procurementHotline, setProcurementHotline] = React.useState(
    siteContent.procurementHotline
  )
  const [contactEmail, setContactEmail] = React.useState(
    siteContent.contactEmail
  )
  const [headquartersAddress, setHeadquartersAddress] = React.useState(
    siteContent.headquartersAddress
  )
  const [operatingHours, setOperatingHours] = React.useState(
    siteContent.operatingHours
  )
  const [savedBanner, setSavedBanner] = React.useState(false)

  function handlePublish(e: React.FormEvent) {
    e.preventDefault()
    updateSiteContent({
      heroBadge: heroBadge.trim(),
      heroHeadline: heroHeadline.trim(),
      heroSubheadline: heroSubheadline.trim(),
      heroPrimaryCta: heroPrimaryCta.trim(),
      heroSecondaryCta: heroSecondaryCta.trim(),
      aboutHeadline: aboutHeadline.trim(),
      aboutDescription: aboutDescription.trim(),
      utilityAnnouncement: utilityAnnouncement.trim(),
      procurementHotline: procurementHotline.trim(),
      contactEmail: contactEmail.trim(),
      headquartersAddress: headquartersAddress.trim(),
      operatingHours: operatingHours.trim(),
    })
    setSavedBanner(true)
    toast.success("Site content published", {
      description:
        "Homepage hero, about copy, and contact details have been saved.",
    })
  }

  return (
    <AdminShell
      title="Website Content & Trust Signals"
      subtitleBadge="Live Synced"
      headerAction={
        <Button
          type="submit"
          form="cms-form"
          className="rounded-md px-5 font-semibold"
        >
          Publish Changes
        </Button>
      }
    >
      <form
        id="cms-form"
        onSubmit={handlePublish}
        className="max-w-4xl space-y-6"
      >
        {savedBanner && (
          <div
            role="status"
            className="flex items-center justify-between gap-4 rounded-lg border border-border bg-accent p-3.5 text-accent-foreground"
          >
            <span className="flex items-center gap-2 text-sm font-medium">
              <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
              Site content published and synced.
            </span>
            <button
              type="button"
              onClick={() => setSavedBanner(false)}
              className="text-xs font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Homepage Hero Section Editor */}
        <section className="space-y-4 rounded-md border border-border bg-card p-6">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h2 className="text-base font-semibold text-foreground">
              Homepage Hero &amp; Value Proposition
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="cms-hero-badge">Hero Badge</Label>
              <Input
                id="cms-hero-badge"
                value={heroBadge}
                onChange={(e) => setHeroBadge(e.target.value)}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="cms-hero-headline">Hero Headline</Label>
              <Input
                id="cms-hero-headline"
                value={heroHeadline}
                onChange={(e) => setHeroHeadline(e.target.value)}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="cms-hero-sub">Hero Subheadline</Label>
              <Textarea
                id="cms-hero-sub"
                rows={3}
                value={heroSubheadline}
                onChange={(e) => setHeroSubheadline(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cms-cta-1">Primary CTA Label</Label>
              <Input
                id="cms-cta-1"
                value={heroPrimaryCta}
                onChange={(e) => setHeroPrimaryCta(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cms-cta-2">Secondary CTA Label</Label>
              <Input
                id="cms-cta-2"
                value={heroSecondaryCta}
                onChange={(e) => setHeroSecondaryCta(e.target.value)}
              />
            </div>
          </div>
        </section>

        {/* About Copy */}
        <section className="space-y-4 rounded-md border border-border bg-card p-6">
          <div className="border-b border-border pb-3">
            <h2 className="text-base font-semibold text-foreground">
              About &amp; Institutional Positioning
            </h2>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="cms-about-headline">About Headline</Label>
              <Input
                id="cms-about-headline"
                value={aboutHeadline}
                onChange={(e) => setAboutHeadline(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cms-about-desc">About Description</Label>
              <Textarea
                id="cms-about-desc"
                rows={3}
                value={aboutDescription}
                onChange={(e) => setAboutDescription(e.target.value)}
              />
            </div>
          </div>
        </section>

        {/* Compliance Badges, Utility Bar & Contact */}
        <section className="space-y-4 rounded-md border border-border bg-card p-6">
          <div className="border-b border-border pb-3">
            <h2 className="text-base font-semibold text-foreground">
              Utility Bar &amp; Contact Information
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="cms-utility">Top Utility Announcement</Label>
              <Input
                id="cms-utility"
                value={utilityAnnouncement}
                onChange={(e) => setUtilityAnnouncement(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cms-hotline">Procurement Hotline</Label>
              <Input
                id="cms-hotline"
                value={procurementHotline}
                onChange={(e) => setProcurementHotline(e.target.value)}
                className="font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cms-email">Contact Email</Label>
              <Input
                id="cms-email"
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cms-hours">Operating Hours</Label>
              <Input
                id="cms-hours"
                value={operatingHours}
                onChange={(e) => setOperatingHours(e.target.value)}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="cms-address">Headquarters Address</Label>
              <Input
                id="cms-address"
                value={headquartersAddress}
                onChange={(e) => setHeadquartersAddress(e.target.value)}
              />
            </div>
          </div>
        </section>

        <div className="lg:hidden">
          <Button type="submit" className="w-full rounded-md font-semibold">
            Publish Changes
          </Button>
        </div>
      </form>
    </AdminShell>
  )
}
