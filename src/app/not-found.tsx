import { RiCompass3Line } from "@remixicon/react";
import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-surface-muted p-4">
      <div className="w-full max-w-md rounded-3xl glass shadow-elevated">
        <EmptyState
          titleAs="h1"
          icon={RiCompass3Line}
          title="Halaman tidak ditemukan"
          description="Alamat yang Anda buka tidak tersedia atau sudah dipindahkan."
          action={
            <Link href="/dashboard" className={buttonVariants()}>
              Kembali ke dashboard
            </Link>
          }
        />
      </div>
    </main>
  );
}
