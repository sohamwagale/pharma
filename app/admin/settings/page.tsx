"use client"

import * as React from "react"
import { useMutation, useQuery } from "convex/react"
import {
  Activity,
  Bell,
  Boxes,
  Building2,
  ClipboardList,
  Download,
  History,
  Save,
  User,
} from "lucide-react"
import { toast } from "sonner"
import { api } from "@/convex/_generated/api"
import { AdminShell } from "@/components/admin/admin-shell"
import {
  ActiveSessionsCard,
  AppearanceCard,
  PasswordChangeCard,
  ProfileEditorCard,
} from "@/components/settings/shared-account-sections"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useAdminStore } from "@/lib/store/admin-store"

export default function AdminSettingsPage() {
  const { isAdmin, isConvexConnected } = useAdminStore()
  const profile = useQuery(
    api.auth.getMyProfile,
    isConvexConnected ? {} : "skip"
  )
  const settings = useQuery(
    api.settings.getAdmin,
    isConvexConnected && isAdmin ? {} : "skip"
  )
  const auditLogs = useQuery(
    api.settings.listAuditLogs,
    isConvexConnected && isAdmin ? { limit: 100 } : "skip"
  )
  const health = useQuery(
    api.settings.getSystemHealth,
    isConvexConnected && isAdmin ? {} : "skip"
  )
  const updateSettings = useMutation(api.settings.update)

  function exportAuditCsv() {
    const rows = auditLogs ?? []
    const header = ["Timestamp", "Actor", "Role", "Action", "Entity", "Summary"]
    const lines = rows.map((r) =>
      [
        r.createdAt,
        r.actorEmail,
        r.actorRole,
        r.action,
        r.entityType,
        `"${r.summary.replace(/"/g, '""')}"`,
      ].join(",")
    )
    const blob = new Blob([[header.join(","), ...lines].join("\n")], {
      type: "text/csv;charset=utf-8;",
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `lumera-audit-log-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast.success("Exported audit log CSV")
  }

  return (
    <AdminShell title="Platform Settings" subtitleBadge="Production Config">
      <div className="max-w-5xl space-y-6">
        <Tabs defaultValue="company" className="space-y-6">
          <TabsList className="flex flex-wrap h-auto gap-1">
            <TabsTrigger value="profile" className="gap-1.5">
              <User className="size-3.5" aria-hidden="true" />
              My Profile
            </TabsTrigger>
            <TabsTrigger value="company" className="gap-1.5">
              <Building2 className="size-3.5" aria-hidden="true" />
              Company &amp; Legal
            </TabsTrigger>
            <TabsTrigger value="inventory" className="gap-1.5">
              <Boxes className="size-3.5" aria-hidden="true" />
              Inventory Defaults
            </TabsTrigger>
            <TabsTrigger value="rfq" className="gap-1.5">
              <ClipboardList className="size-3.5" aria-hidden="true" />
              RFQ Workflow
            </TabsTrigger>
            <TabsTrigger value="alerts" className="gap-1.5">
              <Bell className="size-3.5" aria-hidden="true" />
              Alerts &amp; Security
            </TabsTrigger>
            <TabsTrigger value="audit" className="gap-1.5">
              <History className="size-3.5" aria-hidden="true" />
              Audit &amp; Health
            </TabsTrigger>
          </TabsList>

          {/* MY PROFILE */}
          <TabsContent value="profile" className="space-y-6">
            {profile ? (
              <ProfileEditorCard
                key={`${profile.userId}-${"updatedAt" in profile ? profile.updatedAt : ""}`}
                profile={{
                  name: profile.name,
                  email: profile.email,
                  role: profile.role,
                  phone: "phone" in profile ? profile.phone : undefined,
                  jobTitle:
                    "jobTitle" in profile ? profile.jobTitle : undefined,
                  department:
                    "department" in profile ? profile.department : undefined,
                  avatarUrl:
                    "avatarUrl" in profile ? profile.avatarUrl : undefined,
                }}
              />
            ) : (
              <div className="bg-card border border-border rounded-md p-8 text-sm text-muted-foreground">
                Loading profile...
              </div>
            )}
            <AppearanceCard />
          </TabsContent>

          {/* COMPANY & LEGAL */}
          <TabsContent value="company">
            {settings ? (
              <CompanySettingsForm
                key={`co-${settings.updatedAt}`}
                settings={settings}
                onSave={async (patch) => {
                  await updateSettings(patch)
                  toast.success("Company & legal settings saved")
                }}
              />
            ) : (
              <LoadingCard />
            )}
          </TabsContent>

          {/* INVENTORY DEFAULTS */}
          <TabsContent value="inventory">
            {settings ? (
              <InventorySettingsForm
                key={`inv-${settings.updatedAt}`}
                settings={settings}
                onSave={async (patch) => {
                  await updateSettings(patch)
                  toast.success("Inventory defaults saved")
                }}
              />
            ) : (
              <LoadingCard />
            )}
          </TabsContent>

          {/* RFQ WORKFLOW */}
          <TabsContent value="rfq">
            {settings ? (
              <RfqSettingsForm
                key={`rfq-${settings.updatedAt}`}
                settings={settings}
                onSave={async (patch) => {
                  await updateSettings(patch)
                  toast.success("RFQ workflow settings saved")
                }}
              />
            ) : (
              <LoadingCard />
            )}
          </TabsContent>

          {/* ALERTS & SECURITY */}
          <TabsContent value="alerts" className="space-y-6">
            {settings ? (
              <AlertsSecurityForm
                key={`al-${settings.updatedAt}`}
                settings={settings}
                onSave={async (patch) => {
                  await updateSettings(patch)
                  toast.success("Alert & security policies saved")
                }}
              />
            ) : (
              <LoadingCard />
            )}
            <PasswordChangeCard />
            <ActiveSessionsCard />
          </TabsContent>

          {/* AUDIT LOG & HEALTH */}
          <TabsContent value="audit" className="space-y-6">
            {health && (
              <section className="bg-card border border-border rounded-md p-6 space-y-4">
                <div className="flex items-center gap-2 border-b border-border pb-3">
                  <Activity
                    className="size-4.5 text-primary"
                    aria-hidden="true"
                  />
                  <h2 className="font-semibold text-base text-foreground">
                    System Health &amp; Table Counts
                  </h2>
                  <Badge variant="secondary" className="ml-auto">
                    Convex Live
                  </Badge>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                  {[
                    { label: "Products", val: health.products },
                    { label: "Categories", val: health.categories },
                    { label: "Catalogues", val: health.catalogues },
                    { label: "Enquiries", val: health.enquiries },
                    { label: "Messages", val: health.messages },
                    { label: "Users", val: health.users },
                    { label: "Audit Logs", val: health.auditLogs },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="p-3 rounded-lg bg-muted/40 border border-border text-center"
                    >
                      <span className="block text-xl font-semibold tabular-nums text-foreground">
                        {item.val}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {item.label}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section className="bg-card border border-border rounded-md overflow-hidden">
              <div className="px-6 py-4 border-b border-border flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-base text-foreground">
                    Compliance Audit Log ({auditLogs?.length ?? 0})
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Immutable record of settings changes, role updates, and
                    account actions.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={exportAuditCsv}
                  className="rounded-md gap-1.5"
                >
                  <Download className="size-3.5" aria-hidden="true" />
                  <span>Export CSV</span>
                </Button>
              </div>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="px-6">Time</TableHead>
                      <TableHead>Actor</TableHead>
                      <TableHead>Action</TableHead>
                      <TableHead>Entity</TableHead>
                      <TableHead className="px-6">Summary</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {!auditLogs || auditLogs.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={5}
                          className="py-10 text-center text-muted-foreground text-sm"
                        >
                          No audit log entries recorded yet.
                        </TableCell>
                      </TableRow>
                    ) : (
                      auditLogs.map((log) => (
                        <TableRow key={log._id}>
                          <TableCell className="px-6 text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                            {new Date(log.createdAt).toLocaleString()}
                          </TableCell>
                          <TableCell className="text-xs">
                            <span className="block font-medium text-foreground">
                              {log.actorEmail}
                            </span>
                            <span className="text-muted-foreground capitalize">
                              {log.actorRole}
                            </span>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="font-mono text-[10px]">
                              {log.action}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            {log.entityType}
                          </TableCell>
                          <TableCell className="px-6 text-xs text-foreground">
                            {log.summary}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </section>
          </TabsContent>
        </Tabs>
      </div>
    </AdminShell>
  )
}

function LoadingCard() {
  return (
    <div className="bg-card border border-border rounded-md p-8 text-sm text-muted-foreground">
      Loading settings...
    </div>
  )
}

interface AdminSettingsShape {
  legalName: string
  brandName: string
  tendersEmail: string
  hotline: string
  headquartersAddress: string
  operatingHours: string
  defaultCurrency: string
  isoCertNumber: string
  isoCertExpiry: string
  defaultReorderLevel: number
  expiryWarningDays: number
  warehouseZones: string[]
  autoReserveOnQuote: boolean
  quoteSlaHours: number
  rfqPrefix: string
  allowedUnits: string[]
  institutionTypes: string[]
  adminAlertEmails: string[]
  alertOnNewRfq: boolean
  alertOnLowStock: boolean
  alertOnExpiringLot: boolean
  webhookUrl?: string
  requireAdmin2FA: boolean
}

function CompanySettingsForm({
  settings,
  onSave,
}: {
  settings: AdminSettingsShape
  onSave: (patch: Partial<AdminSettingsShape>) => Promise<void>
}) {
  const [legalName, setLegalName] = React.useState(settings.legalName)
  const [brandName, setBrandName] = React.useState(settings.brandName)
  const [tendersEmail, setTendersEmail] = React.useState(settings.tendersEmail)
  const [hotline, setHotline] = React.useState(settings.hotline)
  const [hq, setHq] = React.useState(settings.headquartersAddress)
  const [hours, setHours] = React.useState(settings.operatingHours)
  const [currency, setCurrency] = React.useState(settings.defaultCurrency)
  const [isoCert, setIsoCert] = React.useState(settings.isoCertNumber)
  const [isoExpiry, setIsoExpiry] = React.useState(settings.isoCertExpiry)
  const [saving, setSaving] = React.useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      await onSave({
        legalName: legalName.trim(),
        brandName: brandName.trim(),
        tendersEmail: tendersEmail.trim(),
        hotline: hotline.trim(),
        headquartersAddress: hq.trim(),
        operatingHours: hours.trim(),
        defaultCurrency: currency,
        isoCertNumber: isoCert.trim(),
        isoCertExpiry: isoExpiry.trim(),
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-card border border-border rounded-md p-6 space-y-5"
    >
      <div className="border-b border-border pb-3">
        <h2 className="font-semibold text-base text-foreground">
          Company &amp; Regulatory Details
        </h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="co-legal">Legal Entity Name</Label>
          <Input
            id="co-legal"
            value={legalName}
            onChange={(e) => setLegalName(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="co-brand">Brand Display Name</Label>
          <Input
            id="co-brand"
            value={brandName}
            onChange={(e) => setBrandName(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="co-email">Tenders / Contact Email</Label>
          <Input
            id="co-email"
            type="email"
            value={tendersEmail}
            onChange={(e) => setTendersEmail(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="co-hotline">Procurement Hotline</Label>
          <Input
            id="co-hotline"
            value={hotline}
            onChange={(e) => setHotline(e.target.value)}
            className="font-mono"
          />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="co-hq">Headquarters Address</Label>
          <Input
            id="co-hq"
            value={hq}
            onChange={(e) => setHq(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="co-hours">Operating Hours</Label>
          <Input
            id="co-hours"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="co-currency">Default Currency</Label>
          <Select value={currency} onValueChange={(v) => v && setCurrency(v)}>
            <SelectTrigger id="co-currency" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="USD">USD ($)</SelectItem>
              <SelectItem value="INR">INR (₹)</SelectItem>
              <SelectItem value="EUR">EUR (€)</SelectItem>
              <SelectItem value="GBP">GBP (£)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="co-iso">ISO 13485 Certificate Number</Label>
          <Input
            id="co-iso"
            value={isoCert}
            onChange={(e) => setIsoCert(e.target.value)}
            className="font-mono"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="co-iso-exp">ISO Certificate Expiry</Label>
          <Input
            id="co-iso-exp"
            type="date"
            value={isoExpiry}
            onChange={(e) => setIsoExpiry(e.target.value)}
          />
        </div>
      </div>
      <div className="flex justify-end">
        <Button
          type="submit"
          disabled={saving}
          className="rounded-md px-6 gap-1.5 font-semibold"
        >
          <Save className="size-4" aria-hidden="true" />
          <span>{saving ? "Saving..." : "Save Company Settings"}</span>
        </Button>
      </div>
    </form>
  )
}

function InventorySettingsForm({
  settings,
  onSave,
}: {
  settings: AdminSettingsShape
  onSave: (patch: Partial<AdminSettingsShape>) => Promise<void>
}) {
  const [reorder, setReorder] = React.useState(
    String(settings.defaultReorderLevel)
  )
  const [expiryDays, setExpiryDays] = React.useState(
    String(settings.expiryWarningDays)
  )
  const [zones, setZones] = React.useState(settings.warehouseZones.join("\n"))
  const [autoReserve, setAutoReserve] = React.useState(
    settings.autoReserveOnQuote
  )
  const [saving, setSaving] = React.useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      await onSave({
        defaultReorderLevel: Math.max(0, Math.round(Number(reorder) || 100)),
        expiryWarningDays: Math.max(7, Math.round(Number(expiryDays) || 120)),
        warehouseZones: zones
          .split("\n")
          .map((z) => z.trim())
          .filter(Boolean),
        autoReserveOnQuote: autoReserve,
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-card border border-border rounded-md p-6 space-y-5"
    >
      <div className="border-b border-border pb-3">
        <h2 className="font-semibold text-base text-foreground">
          Inventory &amp; Warehouse Defaults
        </h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="inv-reorder">Default Low-Stock Reorder Level</Label>
          <Input
            id="inv-reorder"
            type="number"
            min={0}
            value={reorder}
            onChange={(e) => setReorder(e.target.value)}
            className="tabular-nums"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="inv-exp">Lot Expiry Warning Window (days)</Label>
          <Input
            id="inv-exp"
            type="number"
            min={7}
            value={expiryDays}
            onChange={(e) => setExpiryDays(e.target.value)}
            className="tabular-nums"
          />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="inv-zones">Warehouse Zones (one per line)</Label>
          <textarea
            id="inv-zones"
            rows={5}
            value={zones}
            onChange={(e) => setZones(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-mono outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
          />
        </div>
      </div>
      <Label className="inline-flex items-center gap-2.5 cursor-pointer text-sm">
        <Checkbox
          checked={autoReserve}
          onCheckedChange={(c) => setAutoReserve(Boolean(c))}
        />
        <span>
          Automatically recommend stock reservation when enquiry status moves to
          Quoted
        </span>
      </Label>
      <div className="flex justify-end">
        <Button
          type="submit"
          disabled={saving}
          className="rounded-md px-6 gap-1.5 font-semibold"
        >
          <Save className="size-4" aria-hidden="true" />
          <span>{saving ? "Saving..." : "Save Inventory Defaults"}</span>
        </Button>
      </div>
    </form>
  )
}

function RfqSettingsForm({
  settings,
  onSave,
}: {
  settings: AdminSettingsShape
  onSave: (patch: Partial<AdminSettingsShape>) => Promise<void>
}) {
  const [sla, setSla] = React.useState(String(settings.quoteSlaHours))
  const [prefix, setPrefix] = React.useState(settings.rfqPrefix)
  const [units, setUnits] = React.useState(settings.allowedUnits.join(", "))
  const [instTypes, setInstTypes] = React.useState(
    settings.institutionTypes.join("\n")
  )
  const [saving, setSaving] = React.useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      await onSave({
        quoteSlaHours: Math.max(1, Math.round(Number(sla) || 48)),
        rfqPrefix: prefix.trim().toUpperCase() || "ENQ",
        allowedUnits: units
          .split(",")
          .map((u) => u.trim())
          .filter(Boolean),
        institutionTypes: instTypes
          .split("\n")
          .map((t) => t.trim())
          .filter(Boolean),
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-card border border-border rounded-md p-6 space-y-5"
    >
      <div className="border-b border-border pb-3">
        <h2 className="font-semibold text-base text-foreground">
          RFQ &amp; Enquiry Workflow
        </h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="rfq-sla">Target Response SLA (hours)</Label>
          <Input
            id="rfq-sla"
            type="number"
            min={1}
            value={sla}
            onChange={(e) => setSla(e.target.value)}
            className="tabular-nums"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="rfq-prefix">Reference Code Prefix</Label>
          <Input
            id="rfq-prefix"
            value={prefix}
            onChange={(e) => setPrefix(e.target.value)}
            className="font-mono"
          />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="rfq-units">Allowed Units (comma-separated)</Label>
          <Input
            id="rfq-units"
            value={units}
            onChange={(e) => setUnits(e.target.value)}
          />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="rfq-inst">Institution Types (one per line)</Label>
          <textarea
            id="rfq-inst"
            rows={4}
            value={instTypes}
            onChange={(e) => setInstTypes(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
          />
        </div>
      </div>
      <div className="flex justify-end">
        <Button
          type="submit"
          disabled={saving}
          className="rounded-md px-6 gap-1.5 font-semibold"
        >
          <Save className="size-4" aria-hidden="true" />
          <span>{saving ? "Saving..." : "Save RFQ Settings"}</span>
        </Button>
      </div>
    </form>
  )
}

function AlertsSecurityForm({
  settings,
  onSave,
}: {
  settings: AdminSettingsShape
  onSave: (patch: Partial<AdminSettingsShape>) => Promise<void>
}) {
  const [emails, setEmails] = React.useState(
    settings.adminAlertEmails.join(", ")
  )
  const [webhookUrl, setWebhookUrl] = React.useState(settings.webhookUrl ?? "")
  const [alertRfq, setAlertRfq] = React.useState(settings.alertOnNewRfq)
  const [alertStock, setAlertStock] = React.useState(settings.alertOnLowStock)
  const [alertExpiry, setAlertExpiry] = React.useState(
    settings.alertOnExpiringLot
  )
  const [require2fa, setRequire2fa] = React.useState(settings.requireAdmin2FA)
  const [saving, setSaving] = React.useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      await onSave({
        adminAlertEmails: emails
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean),
        webhookUrl: webhookUrl.trim(),
        alertOnNewRfq: alertRfq,
        alertOnLowStock: alertStock,
        alertOnExpiringLot: alertExpiry,
        requireAdmin2FA: require2fa,
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-card border border-border rounded-md p-6 space-y-5"
    >
      <div className="border-b border-border pb-3">
        <h2 className="font-semibold text-base text-foreground">
          Operations Alerts &amp; Security Policy
        </h2>
      </div>
      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="al-emails">
            Alert Recipient Emails (comma-separated)
          </Label>
          <Input
            id="al-emails"
            value={emails}
            onChange={(e) => setEmails(e.target.value)}
            placeholder="ops@lumera-medical.com, tenders@lumera-medical.com"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="al-webhook">
            Webhook URL (Slack / Teams / ERP — optional)
          </Label>
          <Input
            id="al-webhook"
            type="url"
            value={webhookUrl}
            onChange={(e) => setWebhookUrl(e.target.value)}
            placeholder="https://hooks.slack.com/services/..."
          />
        </div>
        <div className="space-y-2.5 pt-2">
          <Label className="flex items-center gap-2.5 cursor-pointer text-sm">
            <Checkbox
              checked={alertRfq}
              onCheckedChange={(c) => setAlertRfq(Boolean(c))}
            />
            <span>Notify on new bulk quote enquiries</span>
          </Label>
          <Label className="flex items-center gap-2.5 cursor-pointer text-sm">
            <Checkbox
              checked={alertStock}
              onCheckedChange={(c) => setAlertStock(Boolean(c))}
            />
            <span>Notify when SKU drops below reorder threshold</span>
          </Label>
          <Label className="flex items-center gap-2.5 cursor-pointer text-sm">
            <Checkbox
              checked={alertExpiry}
              onCheckedChange={(c) => setAlertExpiry(Boolean(c))}
            />
            <span>Notify on lots expiring within warning window</span>
          </Label>
          <Label className="flex items-center gap-2.5 cursor-pointer text-sm pt-2 border-t border-border">
            <Checkbox
              checked={require2fa}
              onCheckedChange={(c) => setRequire2fa(Boolean(c))}
            />
            <span>Require 2FA policy flag for administrator accounts</span>
          </Label>
        </div>
      </div>
      <div className="flex justify-end">
        <Button
          type="submit"
          disabled={saving}
          className="rounded-md px-6 gap-1.5 font-semibold"
        >
          <Save className="size-4" aria-hidden="true" />
          <span>{saving ? "Saving..." : "Save Alert & Security Settings"}</span>
        </Button>
      </div>
    </form>
  )
}
