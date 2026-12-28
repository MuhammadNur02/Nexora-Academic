import type { ReactNode } from "react";

/** Header halaman admin BAAK (desain 25–29): polos — meta kecil, judul display, deskripsi, aksi opsional. */
export function AdminPageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0 space-y-1.5">
        <p className="text-[13px] font-medium text-muted-foreground">Admin Akademik · BAAK</p>
        <h1 className="font-display text-[28px] leading-tight font-semibold md:text-[32px]">{title}</h1>
        {description && <p className="text-[14px] text-muted-foreground">{description}</p>}
      </div>
      {actions}
    </header>
  );
}

/** Kartu ringkasan admin (label · nilai · keterangan). */
export function AdminStats({ items }: { items: { label: string; value: ReactNode; sub?: string }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {items.map((s) => (
        <div
          key={s.label}
          className="flex flex-col gap-1.5 rounded-2xl border border-border bg-surface p-5 shadow-card"
        >
          <dt className="text-[13px] font-medium text-muted-foreground">{s.label}</dt>
          <dd className="font-display text-[24px] leading-tight font-semibold tabular-nums">{s.value}</dd>
          {s.sub && <dd className="text-[12px] text-muted-foreground">{s.sub}</dd>}
        </div>
      ))}
    </dl>
  );
}
