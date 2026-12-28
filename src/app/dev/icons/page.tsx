import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { IconGallery } from "./icon-gallery";

export const metadata: Metadata = { title: "QA ikon (dev)", robots: { index: false } };

/** T3.2.2 — halaman QA animasi ikon. Hanya ada saat `next dev`; di build produksi selalu 404. */
export default function DevIconsPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main className="mx-auto max-w-5xl space-y-6 p-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">QA animasi ikon</h1>
        <p className="text-[14px] text-muted-foreground">
          Arahkan kursor / fokus Tab ke tiap ikon. Aktifkan “reduce motion” di OS untuk memastikan animasi
          mati.
        </p>
      </header>
      <IconGallery />
    </main>
  );
}
