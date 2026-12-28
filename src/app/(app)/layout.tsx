import { Suspense } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { Skeleton } from "@/components/ui/skeleton";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}

function ShellFallback() {
  return (
    <div className="flex min-h-dvh bg-surface-muted">
      <Skeleton className="m-3 mr-0 hidden h-[calc(100dvh-1.5rem)] w-64 rounded-3xl md:block" />
      <div className="flex-1 px-3 md:px-6">
        <Skeleton className="mt-3 h-14 rounded-full" />
        <div className="pt-6">
          <PageSkeleton />
        </div>
      </div>
    </div>
  );
}
