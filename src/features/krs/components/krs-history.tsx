import { RiArrowDownSLine, RiDownload2Line, RiFileList3Line } from "@remixicon/react";

import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { formatClock, formatDateTime } from "@/lib/format";
import { dayLabel } from "@/lib/schedule";

import type { getKrsHistory } from "../queries";

type History = Awaited<ReturnType<typeof getKrsHistory>>;

export function KrsHistory({ items }: { items: History }) {
  if (items.length === 0) {
    return (
      <div className="rounded-3xl border border-border bg-card shadow-card">
        <EmptyState icon={RiFileList3Line} title="Belum ada riwayat KRS" />
      </div>
    );
  }
  return (
    <ul className="space-y-3">
      {items.map((k) => (
        <li key={k.id}>
          <details className="group rounded-3xl border border-border bg-card shadow-card">
            <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-2 rounded-3xl p-5 outline-none focus-visible:ring-4 focus-visible:ring-ring/20 md:p-6 [&::-webkit-details-marker]:hidden">
              <div className="min-w-0 flex-1">
                <p className="text-[17px] font-semibold">{k.periodName}</p>
                <p className="text-[13px] text-muted-foreground">
                  {k.items.length} mata kuliah · {k.totalCredits} / {k.maxCredits} SKS
                  {k.reviewedAt && ` · ditinjau ${formatDateTime(k.reviewedAt)}`}
                </p>
              </div>
              <StatusBadge kind="krs" status={k.status} />
              <RiArrowDownSLine
                size={20}
                aria-hidden
                className="text-muted-foreground transition-transform group-open:rotate-180"
              />
            </summary>
            <div className="space-y-4 border-t border-border px-5 pt-4 pb-5 md:px-6">
              {k.status === "rejected" && k.reviewNote && (
                <p className="rounded-2xl bg-danger-soft px-4 py-3 text-[13px] text-destructive">
                  <span className="font-semibold">Catatan dosen wali:</span> {k.reviewNote}
                </p>
              )}
              {k.items.length === 0 ? (
                <p className="text-[13px] text-muted-foreground">Tidak ada kelas dipilih.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-left text-[14px]">
                    <caption className="sr-only">Kelas KRS {k.periodName}</caption>
                    <thead className="text-[12px] text-muted-foreground">
                      <tr>
                        <th scope="col" className="py-2 pr-3 font-medium">
                          Kode
                        </th>
                        <th scope="col" className="py-2 pr-3 font-medium">
                          Mata kuliah
                        </th>
                        <th scope="col" className="py-2 pr-3 font-medium">
                          Kelas
                        </th>
                        <th scope="col" className="py-2 pr-3 font-medium">
                          Jadwal
                        </th>
                        <th scope="col" className="py-2 text-right font-medium">
                          SKS
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {k.items.map((c) => (
                        <tr key={`${c.code}-${c.className}`}>
                          <td className="py-2 pr-3 tabular">{c.code}</td>
                          <td className="py-2 pr-3">{c.name}</td>
                          <td className="py-2 pr-3">{c.className}</td>
                          <td className="py-2 pr-3 whitespace-nowrap tabular">
                            {dayLabel[c.day]} {formatClock(c.startTime)}–{formatClock(c.endTime)}
                          </td>
                          <td className="py-2 text-right tabular">{c.credits}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {k.status === "approved" && (
                <Button asChild variant="secondary" size="sm">
                  <a href={`/api/krs/${k.id}/pdf`} download>
                    <RiDownload2Line aria-hidden />
                    Unduh KRS (PDF)
                  </a>
                </Button>
              )}
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}
