"use client";

import { RiDownload2Line, RiSearchLine, RiTeamLine } from "@remixicon/react";
import { cn } from "cn";
import { useMemo, useState } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { downloadCsv, toCsv } from "@/lib/csv";

export type RosterStudent = {
  enrollmentId: string;
  studentId: string;
  name: string;
  nim: string;
  email: string;
  phone: string | null;
  program: string | null;
  percent: number | null;
};

/** FR-KLS-04 — daftar peserta + kehadiran; pencarian lokal, ekspor CSV. */
export function RosterTable({
  students,
  held,
  fileName,
}: {
  students: RosterStudent[];
  held: number;
  fileName: string;
}) {
  const [q, setQ] = useState("");
  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return students;
    return students.filter((s) => s.name.toLowerCase().includes(term) || s.nim.includes(term));
  }, [q, students]);

  if (students.length === 0) {
    return (
      <div className="rounded-3xl border border-border bg-card shadow-card">
        <EmptyState
          icon={RiTeamLine}
          title="Belum ada peserta"
          description="Peserta muncul setelah KRS mahasiswa disetujui."
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-xs">
          <RiSearchLine
            size={16}
            aria-hidden
            className="absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            aria-label="Cari peserta"
            placeholder="Cari nama atau NIM"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button
          variant="secondary"
          onClick={() =>
            downloadCsv(
              fileName,
              toCsv(
                ["NIM", "Nama", "Program Studi", "Email", "Telepon", "Kehadiran (%)"],
                students.map((s) => [
                  s.nim,
                  s.name,
                  s.program ?? "",
                  s.email,
                  s.phone ?? "",
                  s.percent ?? "",
                ]),
              ),
            )
          }
        >
          <RiDownload2Line aria-hidden />
          Ekspor CSV
        </Button>
      </div>
      <div className="overflow-x-auto rounded-3xl border border-border bg-card shadow-card">
        <table className="w-full min-w-[640px] text-left text-[14px]">
          <caption className="sr-only">
            Peserta kelas ({students.length} mahasiswa, {held} sesi absensi selesai)
          </caption>
          <thead className="border-b border-border text-[12px] text-muted-foreground">
            <tr>
              <th scope="col" className="px-5 py-3 font-medium">
                NIM
              </th>
              <th scope="col" className="px-5 py-3 font-medium">
                Nama
              </th>
              <th scope="col" className="px-5 py-3 font-medium">
                Kontak
              </th>
              <th scope="col" className="px-5 py-3 text-right font-medium">
                Kehadiran
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.enrollmentId} className="border-b border-border last:border-0">
                <td className="px-5 py-3 font-mono text-[13px] tabular-nums">{s.nim}</td>
                <td className="px-5 py-3">
                  <p className="font-medium">{s.name}</p>
                  {s.program && <p className="text-[12px] text-muted-foreground">{s.program}</p>}
                </td>
                <td className="px-5 py-3 text-[13px]">
                  <a href={`mailto:${s.email}`} className="text-brand hover:underline">
                    {s.email}
                  </a>
                  {s.phone && <p className="text-muted-foreground">{s.phone}</p>}
                </td>
                <td
                  className={cn(
                    "px-5 py-3 text-right font-semibold tabular-nums",
                    s.percent !== null && s.percent < 75 && "text-destructive",
                  )}
                >
                  {s.percent === null ? "—" : `${s.percent}%`}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={4} className="px-5 py-8 text-center text-muted-foreground">
                  Tidak ada peserta yang cocok dengan “{q}”.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="text-[12px] text-muted-foreground">
        Kehadiran dihitung dari {held} sesi yang sudah ditutup. Merah = di bawah batas 75%.
      </p>
    </div>
  );
}
