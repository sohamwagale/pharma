"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMutation, useQuery } from "convex/react"
import {
  Bell,
  Building2,
  ClipboardList,
  Download,
  LogIn,
  MapPin,
  Plus,
  Shield,
  Trash2,
  User,
} from "lucide-react"
import { toast } from "sonner"
import { api } from "@/convex/_generated/api"
import type { Id } from "@/convex/_generated/dataModel"
import { PublicShell } from "@/components/layout/public-shell"
import { ConnectedAgentsCard } from "@/components/settings/connected-agents-card"
import {
  ActiveSessionsCard,
  AppearanceCard,
  PasswordChangeCard,
  ProfileEditorCard,
} from "@/components/settings/shared-account-sections"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { signOut as authSignOut, useSession } from "@/lib/auth-client"

const INSTITUTION_TYPES = [
  "Hospital / Medical Center",
  "Pharmaceutical Manufacturer",
  "Clinic / Nursing Home",
  "Medical Equipment Distributor",
]

const UNITS = ["Cases", "Boxes", "Packs", "Units", "Pallets"]

export default function BuyerSettingsPage() {
  const router = useRouter()
  const { data: session, isPending } = useSession()
  const isAuthenticated = session?.user != null

  const profile = useQuery(
    api.auth.getMyProfile,
    isAuthenticated ? {} : "skip"
  )
  const addresses = useQuery(
    api.addresses.listMine,
    isAuthenticated ? {} : "skip"
  )
  const myQuotes = useQuery(
    api.enquiries.listMine,
    isAuthenticated ? {} : "skip"
  )

  const updateMyProfile = useMutation(api.auth.updateMyProfile)
  const deactivateMyAccount = useMutation(api.auth.deactivateMyAccount)
  const createAddress = useMutation(api.addresses.create)
  const updateAddress = useMutation(api.addresses.update)
  const removeAddress = useMutation(api.addresses.remove)

  const [addrLabel, setAddrLabel] = React.useState("")
  const [addrRecipient, setAddrRecipient] = React.useState("")
  const [addrLine, setAddrLine] = React.useState("")
  const [addrRegion, setAddrRegion] = React.useState("")
  const [addrNotes, setAddrNotes] = React.useState("")
  const [addrDefault, setAddrDefault] = React.useState(false)

  async function handleAddAddress(e: React.FormEvent) {
    e.preventDefault()
    if (!addrLabel.trim() || !addrLine.trim() || !addrRegion.trim()) {
      toast.error("Label, street address, and region are required.")
      return
    }
    try {
      await createAddress({
        label: addrLabel.trim(),
        recipientName: addrRecipient.trim() || profile?.name || "Receiving Dock",
        address: addrLine.trim(),
        region: addrRegion.trim(),
        dockNotes: addrNotes.trim() || undefined,
        isDefault: addrDefault,
      })
      setAddrLabel("")
      setAddrRecipient("")
      setAddrLine("")
      setAddrRegion("")
      setAddrNotes("")
      setAddrDefault(false)
      toast.success("Delivery address saved")
    } catch (err) {
      toast.error("Failed to save address", {
        description: err instanceof Error ? err.message : "Please retry.",
      })
    }
  }

  function handleExportData() {
    const payload = {
      exportedAt: new Date().toISOString(),
      profile,
      savedAddresses: addresses ?? [],
      quotes: myQuotes ?? [],
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `lumera-account-export-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
    toast.success("Account data exported")
  }

  async function handleDeactivate() {
    try {
      await deactivateMyAccount({})
      await authSignOut().catch(() => {})
      toast.success("Account deactivated")
      router.push("/")
    } catch (err) {
      toast.error("Could not deactivate account", {
        description: err instanceof Error ? err.message : "Please retry.",
      })
    }
  }

  if (isPending) {
    return (
      <PublicShell>
        <div className="p-10 text-center text-sm text-muted-foreground">
          Checking session...
        </div>
      </PublicShell>
    )
  }

  if (!isAuthenticated || !profile) {
    return (
      <PublicShell>
        <div className="bg-card border border-border rounded-md p-12 text-center space-y-4">
          <LogIn
            className="size-8 text-muted-foreground mx-auto"
            aria-hidden="true"
          />
          <h1 className="text-xl font-semibold text-foreground">
            Sign in to manage your account
          </h1>
          <p className="text-sm text-muted-foreground">
            Update your profile, saved delivery docks, procurement defaults, and
            security preferences.
          </p>
          <Link
            href="/login?redirect=/settings"
            className="inline-flex items-center justify-center px-6 py-2.5 rounded-md bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90"
          >
            Sign In
          </Link>
        </div>
      </PublicShell>
    )
  }

  return (
    <PublicShell>
      <PageBreadcrumb
        items={[{ label: "Home", href: "/" }, { label: "Account Settings" }]}
      />

      <div className="space-y-6 max-w-4xl">
        <div>
          <h1 className="font-semibold text-2xl sm:text-3xl text-foreground">
            Profile &amp; Settings
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your personal profile, institutional delivery docks, RFQ
            defaults, notifications, and account security.
          </p>
        </div>

        <Tabs defaultValue="profile" className="space-y-6">
          <TabsList className="flex flex-wrap h-auto gap-1">
            <TabsTrigger value="profile" className="gap-1.5">
              <User className="size-3.5" aria-hidden="true" />
              Profile
            </TabsTrigger>
            <TabsTrigger value="organization" className="gap-1.5">
              <Building2 className="size-3.5" aria-hidden="true" />
              Organization
            </TabsTrigger>
            <TabsTrigger value="procurement" className="gap-1.5">
              <ClipboardList className="size-3.5" aria-hidden="true" />
              Procurement
            </TabsTrigger>
            <TabsTrigger value="notifications" className="gap-1.5">
              <Bell className="size-3.5" aria-hidden="true" />
              Notifications
            </TabsTrigger>
            <TabsTrigger value="security" className="gap-1.5">
              <Shield className="size-3.5" aria-hidden="true" />
              Security &amp; Data
            </TabsTrigger>
          </TabsList>

          {/* PROFILE */}
          <TabsContent value="profile" className="space-y-6">
            <ProfileEditorCard
              key={`${profile.userId}-${"updatedAt" in profile ? profile.updatedAt : ""}`}
              profile={{
                name: profile.name,
                email: profile.email,
                role: profile.role,
                phone: "phone" in profile ? profile.phone : undefined,
                jobTitle: "jobTitle" in profile ? profile.jobTitle : undefined,
                department:
                  "department" in profile ? profile.department : undefined,
                avatarUrl:
                  "avatarUrl" in profile ? profile.avatarUrl : undefined,
              }}
            />
            <AppearanceCard />
          </TabsContent>

          {/* ORGANIZATION & SAVED ADDRESSES */}
          <TabsContent value="organization" className="space-y-6">
            <OrganizationForm
              key={`org-${"updatedAt" in profile ? profile.updatedAt : ""}`}
              initialOrg={
                "organization" in profile ? profile.organization ?? "" : ""
              }
              initialType={
                "institutionType" in profile
                  ? profile.institutionType ?? INSTITUTION_TYPES[0]
                  : INSTITUTION_TYPES[0]
              }
              initialTaxId={"taxId" in profile ? profile.taxId ?? "" : ""}
              onSave={async (data) => {
                await updateMyProfile(data)
                toast.success("Organization details saved")
              }}
            />

            <section className="bg-card border border-border rounded-md p-6 space-y-5">
              <div className="border-b border-border pb-3">
                <h2 className="font-semibold text-base text-foreground flex items-center gap-2">
                  <MapPin className="size-4 text-primary" aria-hidden="true" />
                  Saved Delivery Docks &amp; Addresses
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Your default address auto-fills the Delivery Region field on
                  /request-quote.
                </p>
              </div>

              {(addresses ?? []).length > 0 && (
                <div className="space-y-3">
                  {(addresses ?? []).map((addr) => (
                    <div
                      key={addr._id}
                      className="p-4 rounded-lg border border-border bg-muted/30 flex flex-wrap items-start justify-between gap-3"
                    >
                      <div className="space-y-0.5 text-sm">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-foreground">
                            {addr.label}
                          </span>
                          {addr.isDefault && (
                            <Badge variant="secondary">Default</Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {addr.recipientName} · {addr.address}, {addr.region}
                        </p>
                        {addr.dockNotes && (
                          <p className="text-[11px] text-muted-foreground">
                            Dock note: {addr.dockNotes}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {!addr.isDefault && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              void updateAddress({
                                id: addr._id as Id<"savedAddresses">,
                                isDefault: true,
                              })
                            }
                            className="rounded-md h-7 text-xs"
                          >
                            Set Default
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete ${addr.label}`}
                          onClick={() =>
                            void removeAddress({
                              id: addr._id as Id<"savedAddresses">,
                            })
                          }
                          className="h-7 w-7 text-destructive hover:bg-destructive/10 rounded-md"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <form
                onSubmit={handleAddAddress}
                className="space-y-3 pt-4 border-t border-border"
              >
                <p className="text-xs font-semibold text-foreground uppercase tracking-wide">
                  Add New Delivery Dock
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    value={addrLabel}
                    onChange={(e) => setAddrLabel(e.target.value)}
                    placeholder="Label (e.g. Main OR Dock B)"
                    required
                  />
                  <Input
                    value={addrRecipient}
                    onChange={(e) => setAddrRecipient(e.target.value)}
                    placeholder="Recipient / Attention"
                  />
                  <Input
                    value={addrLine}
                    onChange={(e) => setAddrLine(e.target.value)}
                    placeholder="Street address"
                    required
                  />
                  <Input
                    value={addrRegion}
                    onChange={(e) => setAddrRegion(e.target.value)}
                    placeholder="City, State / Region"
                    required
                  />
                  <Input
                    value={addrNotes}
                    onChange={(e) => setAddrNotes(e.target.value)}
                    placeholder="Receiving dock notes (optional)"
                    className="sm:col-span-2"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <Label className="inline-flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                    <Checkbox
                      checked={addrDefault}
                      onCheckedChange={(c) => setAddrDefault(Boolean(c))}
                    />
                    <span>Set as default delivery dock</span>
                  </Label>
                  <Button
                    type="submit"
                    size="sm"
                    className="rounded-md gap-1.5"
                  >
                    <Plus className="size-3.5" aria-hidden="true" />
                    <span>Add Address</span>
                  </Button>
                </div>
              </form>
            </section>
          </TabsContent>

          {/* PROCUREMENT DEFAULTS */}
          <TabsContent value="procurement">
            <ProcurementDefaultsForm
              key={`proc-${"updatedAt" in profile ? profile.updatedAt : ""}`}
              initialUnit={
                "defaultUnit" in profile
                  ? profile.defaultUnit ?? "Boxes"
                  : "Boxes"
              }
              initialPoPrefix={
                "defaultPoPrefix" in profile
                  ? profile.defaultPoPrefix ?? ""
                  : ""
              }
              initialCcEmail={
                "ccEmail" in profile ? profile.ccEmail ?? "" : ""
              }
              onSave={async (data) => {
                await updateMyProfile(data)
                toast.success("Procurement defaults saved")
              }}
            />
          </TabsContent>

          {/* NOTIFICATIONS */}
          <TabsContent value="notifications">
            <NotificationPrefsForm
              key={`notif-${"updatedAt" in profile ? profile.updatedAt : ""}`}
              initialPrefs={profile.notificationPrefs}
              onSave={async (notificationPrefs) => {
                await updateMyProfile({ notificationPrefs })
                toast.success("Notification preferences saved")
              }}
            />
          </TabsContent>

          {/* SECURITY & DATA */}
          <TabsContent value="security" className="space-y-6">
            <PasswordChangeCard />
            <ActiveSessionsCard />

            <section className="bg-card border border-border rounded-md p-6 space-y-4">
              <div className="border-b border-border pb-3">
                <h2 className="font-semibold text-base text-foreground">
                  Data Portability &amp; Account
                </h2>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Export My Data
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Download a JSON archive of your profile, saved docks, and
                    submitted quote history.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleExportData}
                  className="rounded-md gap-1.5"
                >
                  <Download className="size-4" aria-hidden="true" />
                  <span>Export JSON</span>
                </Button>
              </div>

              <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-destructive">
                    Deactivate Account
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Soft-deactivates your account while preserving historical
                    institutional PO/quote audit records.
                  </p>
                </div>
                <AlertDialog>
                  <AlertDialogTrigger
                    render={
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        className="rounded-md"
                      />
                    }
                  >
                    Deactivate Account
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>
                        Deactivate your account?
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        You will be signed out immediately. An administrator can
                        restore your account later if needed.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        variant="destructive"
                        onClick={handleDeactivate}
                      >
                        Yes, Deactivate
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </section>

            <ConnectedAgentsCard />
          </TabsContent>
        </Tabs>
      </div>
    </PublicShell>
  )
}

function OrganizationForm({
  initialOrg,
  initialType,
  initialTaxId,
  onSave,
}: {
  initialOrg: string
  initialType: string
  initialTaxId: string
  onSave: (data: {
    organization: string
    institutionType: string
    taxId: string
  }) => Promise<void>
}) {
  const [organization, setOrganization] = React.useState(initialOrg)
  const [institutionType, setInstitutionType] = React.useState(initialType)
  const [taxId, setTaxId] = React.useState(initialTaxId)
  const [saving, setSaving] = React.useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      await onSave({
        organization: organization.trim(),
        institutionType,
        taxId: taxId.trim(),
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-card border border-border rounded-md p-6 space-y-4"
    >
      <div className="border-b border-border pb-3">
        <h2 className="font-semibold text-base text-foreground">
          Institution Details
        </h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="org-name">Institution / Company Name</Label>
          <Input
            id="org-name"
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
            placeholder="St. Jude Regional Medical Center"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="org-type">Institution Type</Label>
          <Select
            value={institutionType}
            onValueChange={(v) => v && setInstitutionType(v)}
          >
            <SelectTrigger id="org-type" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {INSTITUTION_TYPES.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="org-tax">
            Tax / License / Registration ID (GST / EIN / DEA)
          </Label>
          <Input
            id="org-tax"
            value={taxId}
            onChange={(e) => setTaxId(e.target.value)}
            placeholder="Optional compliance identifier for formal tenders"
            className="font-mono"
          />
        </div>
      </div>
      <div className="flex justify-end">
        <Button
          type="submit"
          disabled={saving}
          className="rounded-md px-6 font-semibold"
        >
          {saving ? "Saving..." : "Save Organization"}
        </Button>
      </div>
    </form>
  )
}

function ProcurementDefaultsForm({
  initialUnit,
  initialPoPrefix,
  initialCcEmail,
  onSave,
}: {
  initialUnit: string
  initialPoPrefix: string
  initialCcEmail: string
  onSave: (data: {
    defaultUnit: string
    defaultPoPrefix: string
    ccEmail: string
  }) => Promise<void>
}) {
  const [defaultUnit, setDefaultUnit] = React.useState(initialUnit)
  const [defaultPoPrefix, setDefaultPoPrefix] = React.useState(initialPoPrefix)
  const [ccEmail, setCcEmail] = React.useState(initialCcEmail)
  const [saving, setSaving] = React.useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      await onSave({
        defaultUnit,
        defaultPoPrefix: defaultPoPrefix.trim(),
        ccEmail: ccEmail.trim(),
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-card border border-border rounded-md p-6 space-y-4"
    >
      <div className="border-b border-border pb-3">
        <h2 className="font-semibold text-base text-foreground">
          RFQ &amp; Procurement Defaults
        </h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Automatically pre-filled when you open /request-quote.
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="proc-unit">Default Quantity Unit</Label>
          <Select
            value={defaultUnit}
            onValueChange={(v) => v && setDefaultUnit(v)}
          >
            <SelectTrigger id="proc-unit" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {UNITS.map((u) => (
                <SelectItem key={u} value={u}>
                  {u}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="proc-po">Default PO / Cost Center Prefix</Label>
          <Input
            id="proc-po"
            value={defaultPoPrefix}
            onChange={(e) => setDefaultPoPrefix(e.target.value)}
            placeholder="e.g. CC-4100-"
            className="font-mono"
          />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="proc-cc">CC Email for Quote Summaries</Label>
          <Input
            id="proc-cc"
            type="email"
            value={ccEmail}
            onChange={(e) => setCcEmail(e.target.value)}
            placeholder="ap-team@hospital.org"
          />
        </div>
      </div>
      <div className="flex justify-end">
        <Button
          type="submit"
          disabled={saving}
          className="rounded-md px-6 font-semibold"
        >
          {saving ? "Saving..." : "Save Defaults"}
        </Button>
      </div>
    </form>
  )
}

function NotificationPrefsForm({
  initialPrefs,
  onSave,
}: {
  initialPrefs: {
    quoteStatusUpdates: boolean
    restockAlerts: boolean
    newCatalogues: boolean
    securityAlerts: boolean
  }
  onSave: (prefs: {
    quoteStatusUpdates: boolean
    restockAlerts: boolean
    newCatalogues: boolean
    securityAlerts: boolean
  }) => Promise<void>
}) {
  const [prefs, setPrefs] = React.useState(initialPrefs)
  const [saving, setSaving] = React.useState(false)

  const items = [
    {
      key: "quoteStatusUpdates" as const,
      title: "Quote Status Updates",
      desc: "Get notified when your enquiry moves from New → In Review → Quoted.",
    },
    {
      key: "restockAlerts" as const,
      title: "Restock Alerts",
      desc: "Alert when previously out-of-stock SKUs return to inventory.",
    },
    {
      key: "newCatalogues" as const,
      title: "New PDF Catalogues",
      desc: "Notify when updated yearly technical catalogues are published.",
    },
    {
      key: "securityAlerts" as const,
      title: "Security & Sign-in Alerts",
      desc: "Important alerts for password changes and new device logins.",
    },
  ]

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      await onSave(prefs)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-card border border-border rounded-md p-6 space-y-4"
    >
      <div className="border-b border-border pb-3">
        <h2 className="font-semibold text-base text-foreground">
          Notification Preferences
        </h2>
      </div>
      <div className="divide-y divide-border">
        {items.map((item) => (
          <label
            key={item.key}
            className="py-3.5 flex items-center justify-between gap-4 cursor-pointer"
          >
            <div>
              <span className="block text-sm font-semibold text-foreground">
                {item.title}
              </span>
              <span className="block text-xs text-muted-foreground mt-0.5">
                {item.desc}
              </span>
            </div>
            <Switch
              checked={prefs[item.key]}
              aria-label={item.title}
              onCheckedChange={(checked) =>
                setPrefs((prev) => ({
                  ...prev,
                  [item.key]: Boolean(checked),
                }))
              }
            />
          </label>
        ))}
      </div>
      <div className="flex justify-end pt-2">
        <Button
          type="submit"
          disabled={saving}
          className="rounded-md px-6 font-semibold"
        >
          {saving ? "Saving..." : "Save Preferences"}
        </Button>
      </div>
    </form>
  )
}
