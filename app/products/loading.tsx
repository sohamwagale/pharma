import { PublicShell } from "@/components/layout/public-shell"
import { Skeleton } from "@/components/ui/skeleton"

export default function ProductsLoading() {
  return (
    <PublicShell>
      <Skeleton className="h-44 w-full rounded-lg" />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <Skeleton className="hidden h-72 rounded-md lg:col-span-3 lg:block" />
        <div className="space-y-4 lg:col-span-9">
          <Skeleton className="h-8 w-56" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-80 w-full rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    </PublicShell>
  )
}
