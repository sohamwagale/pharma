"use client"

import * as React from "react"
import { CheckCircle2, Clock, Mail, Map, MapPin, Phone } from "lucide-react"
import { toast } from "sonner"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useAdminStore } from "@/lib/store/admin-store"

export function ContactView() {
  const { siteContent, submitContactMessage } = useAdminStore()
  const [name, setName] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [organization, setOrganization] = React.useState("")
  const [message, setMessage] = React.useState("")
  const [submitted, setSubmitted] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [errorMsg, setErrorMsg] = React.useState("")

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (
      !name.trim() ||
      !email.includes("@") ||
      !organization.trim() ||
      !message.trim()
    ) {
      setErrorMsg("Please complete all required contact fields.")
      setSubmitted(false)
      return
    }
    setErrorMsg("")
    setIsSubmitting(true)
    try {
      await submitContactMessage({
        name: name.trim(),
        email: email.trim(),
        organization: organization.trim(),
        message: message.trim(),
      })
      setSubmitted(true)
      toast.success("Message received by Lumera Medical Institutional Desk", {
        description:
          "Our regional account team will respond within 1 business day.",
      })
      setName("")
      setEmail("")
      setOrganization("")
      setMessage("")
    } catch {
      setErrorMsg("Unable to send your message right now. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      <PageBreadcrumb
        items={[{ label: "Home", href: "/" }, { label: "Contact" }]}
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left: Contact Form */}
        <section className="flex flex-col gap-5 rounded-lg border border-border bg-card p-6 sm:p-8 lg:col-span-7">
          <div>
            <h1 className="text-2xl font-semibold text-foreground sm:text-3xl">
              Contact Our Institutional Sales Desk
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              For distributor partnerships, regulatory documentation requests,
              or general procurement enquiries.
            </p>
          </div>

          {submitted && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-md border border-border bg-accent p-4 text-sm text-accent-foreground"
            >
              <CheckCircle2 className="mt-0.5 size-5 shrink-0" />
              <span>
                Message received. Our regional account team will respond within
                1 business day.
              </span>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
            >
              {errorMsg}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            noValidate
            className="flex flex-col gap-4"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="contact-name">Full Name *</Label>
                <Input
                  id="contact-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Marcus Sterling"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="contact-email">Business Email *</Label>
                <Input
                  id="contact-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="m.sterling@hospital.org"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="contact-org">
                Organization / Facility Name *
              </Label>
              <Input
                id="contact-org"
                type="text"
                required
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder="Metro General Hospital"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="contact-msg">Message *</Label>
              <Textarea
                id="contact-msg"
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="How can our procurement team assist you?"
              />
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-auto w-full rounded-md px-8 py-3 font-semibold sm:w-fit"
            >
              {isSubmitting ? "Sending..." : "Send Message"}
            </Button>
          </form>
        </section>

        {/* Right: Address, Business Details & Map Placeholder */}
        <aside className="flex flex-col gap-4 lg:col-span-5">
          <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-6">
            <h2 className="text-lg font-semibold text-foreground">
              Distribution Headquarters
            </h2>
            <div className="flex flex-col gap-3 text-sm text-muted-foreground">
              <div className="flex items-start gap-2.5">
                <MapPin
                  className="mt-0.5 size-4.5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span>{siteContent.headquartersAddress}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone
                  className="size-4.5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span className="tabular-nums">
                  {siteContent.procurementHotline}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail
                  className="size-4.5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span>{siteContent.contactEmail}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock
                  className="size-4.5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span>{siteContent.operatingHours}</span>
              </div>
            </div>
          </div>

          <div className="flex h-56 flex-col items-center justify-center gap-2 rounded-lg border border-border bg-muted p-4 text-center text-muted-foreground">
            <Map className="size-9 text-primary" aria-hidden="true" />
            <span className="text-xs font-semibold text-foreground">
              Lumera Medical Central Distribution Hub
            </span>
            <span className="text-xs">
              4800 Medical Logistics Pkwy · Columbus, OH
            </span>
          </div>
        </aside>
      </div>
    </>
  )
}
