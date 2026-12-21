"use client"

import * as React from "react"
import { useMutation } from "convex/react"
import { FileText, Trash2, Upload } from "lucide-react"
import { toast } from "sonner"
import { api } from "@/convex/_generated/api"
import { AdminShell } from "@/components/admin/admin-shell"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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
import type { Catalogue } from "@/lib/types"

export default function AdminCataloguesPage() {
  const { catalogues, addCatalogue, updateCatalogue, deleteCatalogue } =
    useAdminStore()
  const generateUploadUrl = useMutation(api.files.generateUploadUrl)
  const [uploadOpen, setUploadOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<Catalogue | null>(null)
  const [lastUploadedName, setLastUploadedName] = React.useState<string | null>(
    null
  )
  const [title, setTitle] = React.useState("")
  const [categoryScope, setCategoryScope] = React.useState("All 5 Categories")
  const [version, setVersion] = React.useState("v4.3")
  const [fileSize, setFileSize] = React.useState("12.4 MB")
  const [pdfFile, setPdfFile] = React.useState<File | null>(null)
  const [isUploading, setIsUploading] = React.useState(false)

  function openCreate() {
    setEditing(null)
    setTitle("")
    setCategoryScope("All 5 Categories")
    setVersion("v4.3")
    setFileSize("12.4 MB")
    setPdfFile(null)
    setUploadOpen(true)
  }

  function openEdit(cat: Catalogue) {
    setEditing(cat)
    setTitle(cat.title)
    setCategoryScope(cat.categoryScope)
    setVersion(cat.version)
    setFileSize(cat.fileSize)
    setPdfFile(null)
    setUploadOpen(true)
  }

  async function handleUploadSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    setIsUploading(true)
    try {
      let storageId: string | undefined
      let computedSize = fileSize.trim() || "8.0 MB"

      if (pdfFile && process.env.NEXT_PUBLIC_CONVEX_URL) {
        const postUrl = await generateUploadUrl({})
        const res = await fetch(postUrl, {
          method: "POST",
          headers: { "Content-Type": pdfFile.type || "application/pdf" },
          body: pdfFile,
        })
        if (!res.ok) {
          throw new Error("PDF upload to Convex Storage failed.")
        }
        const json = (await res.json()) as { storageId: string }
        storageId = json.storageId
        computedSize = `${Math.max(0.1, pdfFile.size / (1024 * 1024)).toFixed(1)} MB`
      }

      const updatedLabel = new Date().toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
      })
      if (editing) {
        updateCatalogue(editing.id, {
          title: title.trim(),
          categoryScope: categoryScope.trim(),
          version: version.trim() || editing.version,
          fileSize: computedSize,
          updatedAt: updatedLabel,
          ...(storageId ? { storageId } : {}),
        })
        toast.success(`Updated ${title.trim()}`)
      } else {
        addCatalogue({
          title: title.trim(),
          categoryScope,
          edition: "2027 Edition",
          version: version.trim() || "v1.0",
          fileSize: computedSize,
          pageCount: 64,
          downloads: 0,
          description: "Institutional procurement PDF specification catalogue.",
          previewImage: "/images/pdf_catalogues_desktop/image_1.png",
          status: "Published",
          updatedAt: updatedLabel,
          ...(storageId ? { storageId } : {}),
        })
        const fileName =
          pdfFile?.name || `${title.trim().replace(/\s+/g, "_")}_${version}.pdf`
        setLastUploadedName(fileName)
        toast.success(
          storageId
            ? "PDF uploaded to Convex File Storage"
            : "Catalogue metadata saved",
          { description: fileName }
        )
      }
      setUploadOpen(false)
      setEditing(null)
      setTitle("")
      setPdfFile(null)
    } catch (err) {
      toast.error("Failed to upload PDF", {
        description: err instanceof Error ? err.message : "Please retry.",
      })
    } finally {
      setIsUploading(false)
    }
  }

  function handleDelete(cat: Catalogue) {
    deleteCatalogue(cat.id)
    toast.success(`Deleted "${cat.title}"`)
  }

  function togglePublish(id: string, current: "Published" | "Unpublished") {
    const next = current === "Published" ? "Unpublished" : "Published"
    updateCatalogue(id, { status: next })
    toast.info(`Catalogue marked ${next}`)
  }

  return (
    <AdminShell
      title="PDF Catalogues"
      subtitleBadge={`${catalogues.length} Documents`}
      headerAction={
        <Button
          type="button"
          onClick={openCreate}
          className="rounded-md px-5 font-semibold"
        >
          <Upload className="size-4" aria-hidden="true" />
          <span>Upload PDF Catalogue</span>
        </Button>
      }
    >
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3 lg:hidden">
          <h2 className="text-lg font-semibold text-foreground">
            Catalogues ({catalogues.length})
          </h2>
          <Button
            type="button"
            size="sm"
            onClick={() => setUploadOpen(true)}
            className="rounded-md"
          >
            <Upload className="size-3.5" aria-hidden="true" />
            <span>Upload PDF</span>
          </Button>
        </div>

        {lastUploadedName && (
          <section className="space-y-3 rounded-md border border-border bg-card p-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <FileText className="size-5 text-primary" aria-hidden="true" />
                <div>
                  <span className="block text-sm font-semibold text-foreground">
                    {lastUploadedName}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    Upload complete · Saved to catalogue
                  </span>
                </div>
              </div>
              <Badge variant="secondary">Ready</Badge>
            </div>
            <div className="h-2 overflow-hidden rounded-md bg-muted">
              <div className="h-full w-full rounded-md bg-primary" />
            </div>
          </section>
        )}

        {/* Desktop Table */}
        <section className="hidden overflow-hidden rounded-md border border-border bg-card md:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="px-6">Catalogue Title</TableHead>
                <TableHead>Category Scope</TableHead>
                <TableHead>Version</TableHead>
                <TableHead>Size</TableHead>
                <TableHead>Downloads</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="px-6 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {catalogues.map((cat) => (
                <TableRow key={cat.id}>
                  <TableCell className="px-6 font-semibold text-foreground">
                    {cat.title}
                  </TableCell>
                  <TableCell>{cat.categoryScope}</TableCell>
                  <TableCell className="font-mono text-xs">
                    {cat.version}
                  </TableCell>
                  <TableCell className="tabular-nums">{cat.fileSize}</TableCell>
                  <TableCell className="tabular-nums">
                    {cat.downloads}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        cat.status === "Published" ? "secondary" : "outline"
                      }
                    >
                      {cat.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="space-x-3 px-6 text-right">
                    <button
                      type="button"
                      onClick={() => openEdit(cat)}
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      Replace
                    </button>
                    <button
                      type="button"
                      onClick={() => togglePublish(cat.id, cat.status)}
                      className="text-xs font-semibold text-muted-foreground hover:underline"
                    >
                      {cat.status === "Published" ? "Unpublish" : "Publish"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(cat)}
                      aria-label={`Delete ${cat.title}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-destructive hover:underline"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>

        {/* Mobile Cards */}
        <section className="space-y-3 md:hidden">
          {catalogues.map((cat) => (
            <article
              key={cat.id}
              className="space-y-2.5 rounded-md border border-border bg-card p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs text-primary">
                  {cat.version} · {cat.fileSize}
                </span>
                <Badge
                  variant={cat.status === "Published" ? "secondary" : "outline"}
                >
                  {cat.status}
                </Badge>
              </div>
              <h3 className="text-sm font-semibold text-foreground">
                {cat.title}
              </h3>
              <p className="text-xs text-muted-foreground">
                {cat.categoryScope} · {cat.downloads} downloads
              </p>
              <div className="flex justify-end gap-3 border-t border-border pt-2">
                <button
                  type="button"
                  onClick={() => togglePublish(cat.id, cat.status)}
                  className="text-xs font-semibold text-muted-foreground"
                >
                  {cat.status === "Published" ? "Unpublish" : "Publish"}
                </button>
              </div>
            </article>
          ))}
        </section>
      </div>

      {/* Upload PDF Dialog */}
      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Update PDF Catalogue" : "Upload PDF Catalogue"}
            </DialogTitle>
            <DialogDescription>
              {editing
                ? "Update version details or metadata for this catalogue."
                : "Register a new technical specification PDF catalogue."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUploadSubmit} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="catlog-title">Catalogue Title *</Label>
              <Input
                id="catlog-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Lumera Master Catalogue 2027"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="catlog-scope">Category Scope</Label>
              <Input
                id="catlog-scope"
                value={categoryScope}
                onChange={(e) => setCategoryScope(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="catlog-ver">Version</Label>
                <Input
                  id="catlog-ver"
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                  className="font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="catlog-size">File Size</Label>
                <Input
                  id="catlog-size"
                  value={fileSize}
                  onChange={(e) => setFileSize(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="catlog-file">PDF File (Convex Storage)</Label>
              <Input
                id="catlog-file"
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null
                  setPdfFile(file)
                  if (file) {
                    setFileSize(
                      `${Math.max(0.1, file.size / (1024 * 1024)).toFixed(1)} MB`
                    )
                  }
                }}
              />
              <p className="text-[11px] text-muted-foreground">
                {pdfFile
                  ? `Selected: ${pdfFile.name} (${(pdfFile.size / (1024 * 1024)).toFixed(1)} MB)`
                  : "Upload a PDF to serve a real download URL to buyers."}
              </p>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setUploadOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isUploading}>
                {isUploading
                  ? "Uploading..."
                  : editing
                    ? "Save Changes"
                    : "Upload & Publish"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AdminShell>
  )
}
