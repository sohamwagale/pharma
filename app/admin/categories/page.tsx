"use client"

import * as React from "react"
import Image from "next/image"
import { Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { AdminShell } from "@/components/admin/admin-shell"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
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
import { Textarea } from "@/components/ui/textarea"
import { useAdminStore } from "@/lib/store/admin-store"
import type { Category } from "@/lib/types"

function toSlug(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
}

export default function AdminCategoriesPage() {
  const { categories, addCategory, updateCategory, deleteCategory } =
    useAdminStore()
  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<Category | null>(null)
  const [deleteTarget, setDeleteTarget] = React.useState<Category | null>(null)

  const [name, setName] = React.useState("")
  const [shortName, setShortName] = React.useState("")
  const [slug, setSlug] = React.useState("")
  const [tagline, setTagline] = React.useState("")
  const [description, setDescription] = React.useState("")
  const [image, setImage] = React.useState(
    "/images/homepage_desktop/image_4.png"
  )
  const [order, setOrder] = React.useState("1")
  const [featured, setFeatured] = React.useState(true)
  const [status, setStatus] = React.useState<"Published" | "Draft">("Published")
  const [subcategoriesInput, setSubcategoriesInput] = React.useState("")

  function openCreate() {
    setEditing(null)
    setName("")
    setShortName("")
    setSlug("")
    setTagline("")
    setDescription("")
    setImage("/images/homepage_desktop/image_4.png")
    setOrder(String(categories.length + 1))
    setFeatured(true)
    setStatus("Published")
    setSubcategoriesInput("")
    setDialogOpen(true)
  }

  function openEdit(cat: Category) {
    setEditing(cat)
    setName(cat.name)
    setShortName(cat.shortName)
    setSlug(cat.slug)
    setTagline(cat.tagline)
    setDescription(cat.description)
    setImage(cat.image)
    setOrder(String(cat.order))
    setFeatured(cat.featured)
    setStatus(cat.status)
    setSubcategoriesInput(cat.subcategories.join(", "))
    setDialogOpen(true)
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return

    const subcategories = subcategoriesInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)

    if (editing) {
      updateCategory(editing.id, {
        name: name.trim(),
        shortName: shortName.trim() || name.trim(),
        tagline: tagline.trim() || editing.tagline,
        description: description.trim(),
        image: image.trim() || editing.image,
        order: Number(order) || editing.order,
        featured,
        status,
        subcategories,
      })
      toast.success(`Updated "${name.trim()}"`, {
        description: "Category metadata saved.",
      })
    } else {
      const nextSlug = toSlug(slug || name)
      if (!nextSlug) {
        toast.error("Please enter a valid category name or slug.")
        return
      }
      if (categories.some((c) => c.slug === nextSlug)) {
        toast.error(`Category slug "${nextSlug}" already exists.`)
        return
      }
      addCategory({
        slug: nextSlug,
        name: name.trim(),
        shortName: shortName.trim() || name.trim(),
        tagline: tagline.trim() || "Institutional Medical Supply",
        description:
          description.trim() ||
          "ISO-certified medical supplies and equipment for institutional buyers.",
        image: image.trim() || "/images/homepage_desktop/image_4.png",
        skuCount: 0,
        order: Number(order) || categories.length + 1,
        featured,
        status,
        subcategories,
      })
      toast.success(`Created category "${name.trim()}"`)
    }
    setDialogOpen(false)
    setEditing(null)
  }

  function confirmDelete() {
    if (!deleteTarget) return
    deleteCategory(deleteTarget.id)
    toast.success(`Deleted "${deleteTarget.name}"`)
    setDeleteTarget(null)
  }

  return (
    <AdminShell
      title="Equipment Categories"
      subtitleBadge={`${categories.length} Categories`}
      headerAction={
        <Button
          type="button"
          onClick={openCreate}
          className="rounded-md px-5 font-semibold"
        >
          <Plus className="size-4" aria-hidden="true" />
          <span>New Category</span>
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="flex justify-end lg:hidden">
          <Button
            type="button"
            size="sm"
            onClick={openCreate}
            className="rounded-md font-semibold"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>New Category</span>
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <article
              key={cat.id}
              className="flex flex-col justify-between gap-4 rounded-md border border-border bg-card p-4 shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="space-y-4">
                <div className="relative aspect-[4/3] overflow-hidden rounded-md border border-border/50 bg-muted">
                  <Image
                    src={cat.image}
                    alt={cat.name}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    unoptimized
                    className="object-cover dark:brightness-95"
                  />
                  <span className="absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 rounded-sm border border-border/60 bg-card/85 px-2.5 py-1 text-[11px] font-semibold tracking-wider text-foreground uppercase backdrop-blur-sm">
                    <span>{cat.status}</span>
                  </span>
                </div>

                <div className="flex flex-col gap-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-sm border border-primary/20 bg-accent/70 px-2.5 py-1 font-mono text-xs font-medium text-accent-foreground">
                      /{cat.slug}
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {cat.skuCount} SKU{cat.skuCount === 1 ? "" : "s"} · #
                      {cat.order}
                    </span>
                  </div>

                  <h2 className="text-lg leading-snug font-semibold tracking-tight text-foreground">
                    {cat.name}
                  </h2>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {cat.description}
                  </p>

                  {cat.subcategories.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {cat.subcategories.map((sub) => (
                        <Badge
                          key={sub}
                          variant="outline"
                          className="text-[11px]"
                        >
                          {sub}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  onClick={() => openEdit(cat)}
                  className="h-10 flex-1 rounded-md font-semibold"
                >
                  Edit Category
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setDeleteTarget(cat)}
                  aria-label={`Delete ${cat.name}`}
                  className="h-10 w-10 shrink-0 rounded-md text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Create / Edit Category Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editing ? `Edit ${editing.name}` : "Create Equipment Category"}
            </DialogTitle>
            <DialogDescription>
              Configure display copy, URL slug, subcategories, and status.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4 pt-2">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cat-name">Category Name *</Label>
                <Input
                  id="cat-name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value)
                    if (!editing) setSlug(toSlug(e.target.value))
                  }}
                  placeholder="e.g. Diagnostic Imaging"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cat-short">Short Label</Label>
                <Input
                  id="cat-short"
                  value={shortName}
                  onChange={(e) => setShortName(e.target.value)}
                  placeholder="e.g. Imaging"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cat-slug">URL Slug *</Label>
                <Input
                  id="cat-slug"
                  value={slug}
                  disabled={Boolean(editing)}
                  onChange={(e) => setSlug(toSlug(e.target.value))}
                  placeholder="diagnostic-imaging"
                  className="font-mono"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cat-tagline">Tagline</Label>
                <Input
                  id="cat-tagline"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="Clinical Monitoring Systems"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cat-desc">Description</Label>
              <Textarea
                id="cat-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cat-subs">Subcategories (comma-separated)</Label>
              <Input
                id="cat-subs"
                value={subcategoriesInput}
                onChange={(e) => setSubcategoriesInput(e.target.value)}
                placeholder="Luer-Lock, Luer-Slip, Safety Syringes"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cat-img">Banner Image URL</Label>
              <Input
                id="cat-img"
                value={image}
                onChange={(e) => setImage(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 items-end gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="cat-order">Display Order</Label>
                <Input
                  id="cat-order"
                  type="number"
                  min={1}
                  value={order}
                  onChange={(e) => setOrder(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cat-status">Status</Label>
                <select
                  id="cat-status"
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as "Published" | "Draft")
                  }
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="Published">Published</option>
                  <option value="Draft">Draft</option>
                </select>
              </div>
              <Label className="inline-flex cursor-pointer items-center gap-2 pb-2 text-sm">
                <Checkbox
                  checked={featured}
                  onCheckedChange={(c) => setFeatured(Boolean(c))}
                />
                <span>Featured</span>
              </Label>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">
                {editing ? "Save Category" : "Create Category"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Category?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove{" "}
              <span className="font-semibold text-foreground">
                {deleteTarget?.name}
              </span>{" "}
              ({deleteTarget?.skuCount} linked SKUs). Products in this category
              will remain but should be reassigned.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmDelete}>
              Delete Category
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminShell>
  )
}
