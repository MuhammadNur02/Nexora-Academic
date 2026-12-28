"use client";

import { cn } from "cn";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { seg: "", label: "Materi" },
  { seg: "pengumuman", label: "Pengumuman" },
  { seg: "tugas", label: "Tugas" },
  { seg: "kuis", label: "Kuis" },
  { seg: "forum", label: "Forum" },
  { seg: "nilai", label: "Nilai" },
  { seg: "absensi", label: "Absensi" },
  { seg: "peserta", label: "Peserta" },
  { seg: "edom", label: "EDOM" },
  { seg: "pengaturan", label: "Bobot nilai" },
] as const;

/** Navigasi tab detail kelas dosen (FR-KLS) — tiap tab adalah route sendiri. */
export function ClassTabs({ classId }: { classId: string }) {
  const pathname = usePathname();
  const base = `/dosen/kelas/${classId}`;
  return (
    <nav aria-label="Bagian kelas" className="flex max-w-full gap-1 overflow-x-auto">
      {TABS.map((t) => {
        const href = t.seg ? `${base}/${t.seg}` : base;
        const active = t.seg ? pathname === href || pathname.startsWith(`${href}/`) : pathname === base;
        return (
          <Link
            key={t.seg || "materi"}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center border-b-2 px-3.5 pt-3 pb-3.5 text-[14px] whitespace-nowrap transition-colors outline-none focus-visible:ring-4 focus-visible:ring-ring/20",
              active
                ? "border-gold font-bold text-foreground"
                : "border-transparent font-medium text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
