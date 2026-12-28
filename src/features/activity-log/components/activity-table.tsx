import { RiHistoryLine } from "@remixicon/react";

import { EmptyState } from "@/components/shared/empty-state";
import { Pill } from "@/components/shared/status-badge";
import { formatDateTime } from "@/lib/format";

import { describeLog, ROLE_LABEL } from "../labels";
import type { getActivityLog } from "../queries";

type Row = Awaited<ReturnType<typeof getActivityLog>>["rows"][number];

const th = "px-4 py-3 font-semibold first:pl-6 last:pr-6";
const td = "px-4 py-3 align-top first:pl-6 last:pr-6";

export function ActivityTable({ rows }: { rows: Row[] }) {
  if (rows.length === 0) {
    return (
      <EmptyState
        icon={RiHistoryLine}
        title="Belum ada aktivitas"
        description="Aksi penting seperti persetujuan KRS, finalisasi nilai, dan perubahan aturan akan tercatat di sini."
      />
    );
  }
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-card">
      <table className="w-full min-w-[720px] text-left text-[14px]">
        <caption className="sr-only">Riwayat aktivitas</caption>
        <thead className="border-b border-border bg-foreground/[0.02] text-[12px] text-muted-foreground">
          <tr>
            <th scope="col" className={th}>
              Waktu
            </th>
            <th scope="col" className={th}>
              Aksi
            </th>
            <th scope="col" className={th}>
              Keterangan
            </th>
            <th scope="col" className={th}>
              Pelaku
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const d = describeLog(r.action, r.payload);
            return (
              <tr key={r.id} className="border-b border-border last:border-0">
                <td className={`${td} text-[13px] whitespace-nowrap text-muted-foreground tabular-nums`}>
                  <time dateTime={r.createdAt}>{formatDateTime(r.createdAt)}</time>
                </td>
                <td className={td}>
                  <Pill tone={d.tone} label={d.label} />
                </td>
                <td className={`${td} max-w-[380px] text-[13px] break-words`}>
                  {r.subject && <p className="font-medium">{r.subject}</p>}
                  <p className={r.subject ? "text-muted-foreground" : undefined}>{d.detail ?? "—"}</p>
                </td>
                <td className={td}>
                  {r.actor ? (
                    <>
                      <p className="text-[13px] font-medium">{r.actor.name}</p>
                      <p className="text-[12px] text-muted-foreground">
                        {ROLE_LABEL[r.actor.role] ?? r.actor.role}
                      </p>
                    </>
                  ) : (
                    <span className="text-[13px] text-muted-foreground">Sistem</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
