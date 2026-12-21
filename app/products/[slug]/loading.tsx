import { PublicShell } from "@/components/layout/public-shell"
import { Skeleton } from "@/components/ui/skeleton"

export default function ProductDetailLoading() {
  return (
    <PublicShell>
      <Skeleton className="h-6 w-60" />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-6">
          <Skeleton className="aspect-[4/3] w-full rounded-lg" />
          <div className="grid grid-cols-3 gap-3">
            <Skeleton className="aspect-[4/3] w-full rounded-lg" />
            <Skeleton className="aspect-[4/3] w-full rounded-lg" />
            <Skeleton className="aspect-[4/3] w-full rounded-lg" />
          </div>
        </div>
        <Skeleton className="h-[420px] rounded-lg lg:col-span-6" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Skeleton className="h-64 rounded-lg lg:col-span-7" />
        <Skeleton className="h-64 rounded-lg lg:col-span-5" />
      </div>
    </PublicShell>
  )
}
