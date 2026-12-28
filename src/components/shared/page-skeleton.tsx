import { Skeleton } from "@/components/ui/skeleton";

/** Skeleton konten halaman (bento) — dipakai loading.tsx & fallback Suspense. */
export function PageSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Memuat halaman">
      <div className="space-y-3">
        <Skeleton className="h-3 w-40 rounded-full" />
        <Skeleton className="h-10 w-72 rounded-2xl" />
        <Skeleton className="h-4 w-96 max-w-full rounded-full" />
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-6 lg:grid-cols-12 lg:gap-5">
        <Skeleton className="h-40 rounded-2xl md:col-span-3 lg:col-span-4" />
        <Skeleton className="h-40 rounded-2xl md:col-span-3 lg:col-span-4" />
        <Skeleton className="h-40 rounded-2xl md:col-span-6 lg:col-span-4" />
        <Skeleton className="h-80 rounded-2xl md:col-span-6 lg:col-span-7" />
        <Skeleton className="h-80 rounded-2xl md:col-span-6 lg:col-span-5" />
      </div>
    </div>
  );
}
