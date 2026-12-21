"use client"

import * as React from "react"
import Link from "next/link"
import { CheckCircle2, ChevronDown, Download, X } from "lucide-react"
import { toast } from "sonner"
import { AdminShell } from "@/components/admin/admin-shell"
import { SlidingTabs } from "@/components/shared/sliding-tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useAdminStore } from "@/lib/store/admin-store"
import type { EnquiryStatus } from "@/lib/types"
import { cn } from "@/lib/utils"
import { exportToCsv } from "@/lib/utils/export-csv"

const STATUS_TABS: Array<"all" | EnquiryStatus> = [
  "all",
  "New",
  "In Review",
  "Quoted",
  "Archived",
]

const STATUS_OPTIONS: EnquiryStatus[] = [
  "New",
  "In Review",
  "Quoted",
  "Archived",
]

function statusVariant(status: EnquiryStatus) {
  switch (status) {
    case "New":
      return "secondary" as const
    case "Quoted":
      return "default" as const
    default:
      return "outline" as const
  }
}

export default function AdminEnquiriesPage() {
  const { enquiries, updateEnquiryStatus } = useAdminStore()
  const [activeTab, setActiveTab] = React.useState<"all" | EnquiryStatus>("all")
  const [searchQuery, setSearchQuery] = React.useState("")
  const [selectedId, setSelectedId] = React.useState<string>(
    enquiries[0]?.id ?? ""
  )
  const [checkedIds, setCheckedIds] = React.useState<string[]>([])
  const [noteDraft, setNoteDraft] = React.useState<string | null>(null)
  const [savedNotice, setSavedNotice] = React.useState(false)

  const newCount = enquiries.filter((e) => e.status === "New").length

  const filtered = enquiries.filter((enq) => {
    const matchesTab = activeTab === "all" || enq.status === activeTab
    const q = searchQuery.trim().toLowerCase()
    const matchesSearch =
      !q ||
      enq.institutionName.toLowerCase().includes(q) ||
      enq.referenceCode.toLowerCase().includes(q) ||
      enq.contactPerson.toLowerCase().includes(q)
    return matchesTab && matchesSearch
  })

  const selectedEnquiry =
    filtered.find((e) => e.id === selectedId) ?? filtered[0] ?? enquiries[0]

  const displayedNote = noteDraft ?? selectedEnquiry?.internalNote ?? ""

  const tabOptions = React.useMemo(
    () =>
      STATUS_TABS.map((tab) => {
        const count =
          tab === "all"
            ? enquiries.length
            : enquiries.filter((e) => e.status === tab).length
        return {
          value: tab,
          label: tab === "all" ? `All (${count})` : `${tab} (${count})`,
        }
      }),
    [enquiries]
  )

  const allFilteredChecked =
    filtered.length > 0 && filtered.every((e) => checkedIds.includes(e.id))

  function toggleAllFiltered() {
    if (allFilteredChecked) {
      setCheckedIds((prev) =>
        prev.filter((id) => !filtered.some((e) => e.id === id))
      )
    } else {
      const next = new Set([...checkedIds, ...filtered.map((e) => e.id)])
      setCheckedIds(Array.from(next))
    }
  }

  function toggleRowCheck(id: string) {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  function handleSelectEnquiry(id: string) {
    setSelectedId(id)
    setNoteDraft(null)
    setSavedNotice(false)
  }

  function handleStatusChange(nextStatus: EnquiryStatus) {
    if (!selectedEnquiry) return
    updateEnquiryStatus(selectedEnquiry.id, nextStatus, displayedNote)
    setSavedNotice(true)
    toast.success(`${selectedEnquiry.referenceCode} marked as ${nextStatus}`, {
      description: "Enquiry status saved.",
    })
  }

  function handleInlineStatus(
    id: string,
    refCode: string,
    status: EnquiryStatus
  ) {
    updateEnquiryStatus(id, status)
    toast.success(`${refCode} → ${status}`)
  }

  function handleBulkStatus(status: EnquiryStatus) {
    checkedIds.forEach((id) => updateEnquiryStatus(id, status))
    toast.success(`Updated ${checkedIds.length} enquiries to ${status}`)
    setCheckedIds([])
  }

  function handleExportCsv(onlySelected = false) {
    const source = onlySelected
      ? enquiries.filter((e) => checkedIds.includes(e.id))
      : filtered
    exportToCsv(
      `lumera-enquiries-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "Reference",
        "Institution",
        "Contact",
        "Email",
        "Category",
        "Est. Volume",
        "Status",
        "Submitted",
        "Internal Note",
      ],
      source.map((e) => [
        e.referenceCode,
        e.institutionName,
        e.contactPerson,
        e.email,
        e.primaryCategory,
        e.estimatedVolume,
        e.status,
        e.submittedAt,
        e.internalNote,
      ])
    )
    toast.success(`Exported ${source.length} enquiries to CSV`)
  }

  return (
    <AdminShell
      title="Bulk Quote Enquiries"
      subtitleBadge={`${newCount} New Requests`}
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Search hospital or ID..."
    >
      <div className="space-y-6">
        {/* Sliding Status Tabs + Export CSV */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SlidingTabs
            options={tabOptions}
            value={activeTab}
            onChange={setActiveTab}
            ariaLabel="Filter enquiries by status"
          />

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleExportCsv(false)}
            className="gap-1.5 rounded-md"
          >
            <Download className="size-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </Button>
        </div>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Enquiries List */}
          <section className="overflow-hidden rounded-md border border-border bg-card lg:col-span-7">
            <div className="hidden sm:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10 pr-1 pl-4">
                      <Checkbox
                        checked={allFilteredChecked}
                        onCheckedChange={toggleAllFiltered}
                        aria-label="Select all visible enquiries"
                      />
                    </TableHead>
                    <TableHead className="px-3">Enquiry</TableHead>
                    <TableHead>Institution &amp; Contact</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="px-5 text-right">Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="py-10 text-center text-muted-foreground"
                      >
                        No enquiries match the selected filter.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filtered.map((enq) => {
                      const isSelected = selectedEnquiry?.id === enq.id
                      const isChecked = checkedIds.includes(enq.id)
                      return (
                        <TableRow
                          key={enq.id}
                          onClick={() => handleSelectEnquiry(enq.id)}
                          className={cn(
                            "cursor-pointer",
                            isSelected && "bg-muted/60"
                          )}
                        >
                          <TableCell
                            className="pr-1 pl-4"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Checkbox
                              checked={isChecked}
                              onCheckedChange={() => toggleRowCheck(enq.id)}
                              aria-label={`Select ${enq.referenceCode}`}
                            />
                          </TableCell>
                          <TableCell className="px-3 font-mono text-xs text-primary">
                            {enq.referenceCode}
                          </TableCell>
                          <TableCell>
                            <span className="block font-semibold text-foreground">
                              {enq.institutionName}
                            </span>
                            <span className="block text-xs text-muted-foreground">
                              {enq.primaryCategory} · {enq.estimatedVolume}
                            </span>
                          </TableCell>
                          <TableCell onClick={(e) => e.stopPropagation()}>
                            <DropdownMenu>
                              <DropdownMenuTrigger
                                className="inline-flex cursor-pointer items-center gap-1 outline-none"
                                aria-label={`Change status for ${enq.referenceCode}`}
                              >
                                <Badge variant={statusVariant(enq.status)}>
                                  {enq.status}
                                  <ChevronDown className="ml-0.5 size-3 opacity-70" />
                                </Badge>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent
                                align="start"
                                className="w-36"
                              >
                                {STATUS_OPTIONS.map((opt) => (
                                  <DropdownMenuItem
                                    key={opt}
                                    onClick={() =>
                                      handleInlineStatus(
                                        enq.id,
                                        enq.referenceCode,
                                        opt
                                      )
                                    }
                                    className="cursor-pointer text-xs"
                                  >
                                    {opt}
                                  </DropdownMenuItem>
                                ))}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                          <TableCell className="px-5 text-right text-xs text-muted-foreground">
                            {enq.submittedAt}
                          </TableCell>
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Mobile List */}
            <div className="divide-y divide-border sm:hidden">
              {filtered.map((enq) => (
                <Link
                  key={enq.id}
                  href={`/admin/enquiries/${enq.id}`}
                  className="block space-y-1.5 p-4 hover:bg-muted/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-primary">
                      {enq.referenceCode}
                    </span>
                    <Badge variant={statusVariant(enq.status)}>
                      {enq.status}
                    </Badge>
                  </div>
                  <p className="text-sm font-semibold text-foreground">
                    {enq.institutionName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {enq.primaryCategory} · {enq.estimatedVolume}
                  </p>
                </Link>
              ))}
            </div>
          </section>

          {/* Enquiry Detail Drawer */}
          {selectedEnquiry && (
            <section className="space-y-5 rounded-md border border-border bg-card p-6 lg:col-span-5">
              <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
                <div>
                  <span className="font-mono text-xs text-primary">
                    {selectedEnquiry.referenceCode}
                  </span>
                  <h2 className="mt-1 text-lg font-semibold text-foreground">
                    {selectedEnquiry.institutionName}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {selectedEnquiry.contactPerson} ·{" "}
                    {selectedEnquiry.contactRole}
                  </p>
                </div>
                <Badge variant={statusVariant(selectedEnquiry.status)}>
                  {selectedEnquiry.status}
                </Badge>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">Email</span>
                  <span className="text-right font-medium">
                    {selectedEnquiry.email}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">Delivery Region</span>
                  <span className="text-right font-medium">
                    {selectedEnquiry.deliveryRegion}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">Target Delivery</span>
                  <span className="text-right font-medium">
                    {selectedEnquiry.targetDelivery}
                  </span>
                </div>
              </div>

              <div className="space-y-2 rounded-lg border border-border bg-muted/50 p-4">
                <span className="text-xs font-semibold text-muted-foreground uppercase">
                  Requested Line Items
                </span>
                {selectedEnquiry.lineItems.map((item) => (
                  <div
                    key={item.sku}
                    className="flex justify-between gap-2 text-xs sm:text-sm"
                  >
                    <span>
                      {item.sku} · {item.productName}
                    </span>
                    <span className="shrink-0 font-semibold">
                      {item.quantity}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="enq-internal-note">
                  Quote Reference / Internal Note
                </Label>
                <Input
                  id="enq-internal-note"
                  value={displayedNote}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="e.g. QT-2026-4410 sent via institutional portal"
                />
              </div>

              {savedNotice && (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-lg bg-accent p-3 text-xs text-accent-foreground"
                >
                  <CheckCircle2 className="size-4 shrink-0" />
                  <span>Enquiry status updated.</span>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <Button
                  type="button"
                  onClick={() => handleStatusChange("Quoted")}
                  className="flex-1 rounded-md font-semibold"
                >
                  Mark as Quoted
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleStatusChange("In Review")}
                  className="rounded-md font-semibold"
                >
                  In Review
                </Button>
                <Link
                  href={`/admin/enquiries/${selectedEnquiry.id}`}
                  className="ml-auto text-xs font-semibold text-primary hover:underline"
                >
                  Full View →
                </Link>
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Floating Bulk Action Bar */}
      {checkedIds.length > 0 && (
        <div className="fixed bottom-6 left-1/2 z-30 flex -translate-x-1/2 flex-wrap items-center gap-2.5 rounded-md border border-border bg-card/95 px-4 py-2.5 shadow-xl backdrop-blur-xl">
          <span className="px-1 text-xs font-semibold text-foreground">
            {checkedIds.length} selected
          </span>
          <Button
            type="button"
            size="sm"
            onClick={() => handleBulkStatus("Quoted")}
            className="h-7 rounded-md px-3 text-xs"
          >
            Mark Quoted
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleBulkStatus("Archived")}
            className="h-7 rounded-md px-3 text-xs"
          >
            Archive
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleExportCsv(true)}
            className="h-7 gap-1 rounded-md px-3 text-xs"
          >
            <Download className="size-3" />
            CSV
          </Button>
          <button
            type="button"
            aria-label="Clear selection"
            onClick={() => setCheckedIds([])}
            className="cursor-pointer pl-1 text-muted-foreground hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>
      )}
    </AdminShell>
  )
}
