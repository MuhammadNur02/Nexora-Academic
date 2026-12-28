import { RiCheckboxCircleLine, RiComputerLine, RiServerLine } from "@remixicon/react";

import { EmptyState } from "@/components/shared/empty-state";
import { Pill } from "@/components/shared/status-badge";
import { formatDateTime } from "@/lib/format";

import type { getAppErrors } from "../queries";

type Row = Awaited<ReturnType<typeof getAppErrors>>["rows"][number];

export function ErrorList({ rows }: { rows: Row[] }) {
  if (rows.length === 0) {
    return (
      <EmptyState
        icon={RiCheckboxCircleLine}
        title="Tidak ada error tercatat"
        description="Error di server maupun browser pengguna otomatis tercatat di sini (disimpan 60 hari)."
      />
    );
  }
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-card">
      {rows.map((e) => (
        <li key={e.id} className="px-5 py-4 md:px-6">
          <div className="flex flex-wrap items-center gap-2 text-[12px] text-muted-foreground">
            <Pill
              tone={e.kind === "server" ? "danger" : "warning"}
              label={e.kind === "server" ? "Server" : "Browser"}
              icon={e.kind === "server" ? RiServerLine : RiComputerLine}
            />
            <time dateTime={e.created_at} className="tabular-nums">
              {formatDateTime(e.created_at)}
            </time>
            {e.path && (
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[12px] text-foreground">
                {e.method ? `${e.method} ` : ""}
                {e.path}
              </code>
            )}
            {e.user?.full_name && <span>· {e.user.full_name}</span>}
            {e.digest && <span className="font-mono">· digest {e.digest}</span>}
          </div>
          <p className="mt-2 text-[14px] font-medium break-words">{e.message}</p>
          {e.stack && (
            <details className="group mt-2">
              <summary className="cursor-pointer text-[12px] font-semibold text-muted-foreground hover:text-foreground">
                Stack trace
              </summary>
              <pre className="mt-2 max-h-72 overflow-auto rounded-xl bg-muted p-3 font-mono text-[11px] leading-relaxed whitespace-pre-wrap">
                {e.stack}
              </pre>
            </details>
          )}
        </li>
      ))}
    </ul>
  );
}
