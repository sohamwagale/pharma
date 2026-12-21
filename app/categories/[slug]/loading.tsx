import { PublicShell } from "@/components/layout/public-shell"
import { Skeleton } from "@/components/ui/skeleton"

export default function CategoryLoading() {
  return (
    <PublicShell>
      <Skeleton className="h-6 w-48" />
      <Skeleton className="h-[320px] w-full rounded-lg" />
      <Skeleton className="h-14 w-full rounded-md" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-80 w-full rounded-lg" />
        ))}
      </div>
    </PublicShell>
  )
}
