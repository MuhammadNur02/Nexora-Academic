import type { Metadata } from "next";
import { z } from "zod";

import { SegmentedLinks } from "@/components/shared/segmented-links";
import {
  ActivityTable,
  ClearErrorsButton,
  ErrorList,
  LOG_CATEGORIES,
  LOG_CATEGORY_KEYS,
  LogPagination,
} from "@/features/activity-log";
import { getActivityLog, getAppErrors, getLogStats, LOG_PAGE_SIZE } from "@/features/activity-log/queries";
import { AdminPageHeader, AdminStats } from "@/features/admin";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Log Aktivitas" };

const searchSchema = z.object({
  tab: z.enum(["aktivitas", "error"]).catch("aktivitas"),
  kategori: z
    .enum(LOG_CATEGORY_KEYS as [string, ...string[]])
    .nullable()
    .catch(null),
  jenis: z.enum(["server", "client"]).nullable().catch(null),
  hal: z.coerce.number().int().min(1).max(10_000).catch(1),
});

function qs(params: Record<string, string | number | null>) {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v != null && v !== "" && v !== 1) s.set(k, String(v));
  const str = s.toString();
  return `/admin/log${str ? `?${str}` : ""}`;
}

export default async function AdminLogPage({ searchParams }: PageProps<"/admin/log">) {
  await requireRole("admin");
  const raw = await searchParams;
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;
  const { tab, kategori, jenis, hal } = searchSchema.parse({
    tab: first(raw.tab) ?? undefined,
    kategori: first(raw.kategori),
    jenis: first(raw.jenis),
    hal: first(raw.hal) ?? undefined,
  });
  const category = kategori as keyof typeof LOG_CATEGORIES | null;
  const stats = await getLogStats();

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Log Aktivitas"
        description="Jejak audit aksi penting (KRS, nilai, absensi, akun, aturan) dan error aplikasi untuk pemantauan."
        actions={tab === "error" ? <ErrorsAction kind={jenis as "server" | "client" | null} /> : undefined}
      />
      <AdminStats
        items={[
          { label: "Aktivitas 24 jam", value: stats.today, sub: "Aksi tercatat hari ini" },
          { label: "Aktivitas 7 hari", value: stats.week, sub: `${stats.actors} pengguna terlibat` },
          {
            label: "Error 24 jam",
            value: stats.errors24h,
            sub: stats.errors24h ? "Periksa tab Error sistem" : "Aplikasi berjalan normal",
          },
        ]}
      />
      <SegmentedLinks
        label="Jenis log"
        items={[
          { label: "Aktivitas", href: qs({ tab: null }), active: tab === "aktivitas" },
          {
            label: "Error sistem",
            href: qs({ tab: "error" }),
            active: tab === "error",
            count: stats.errors24h || undefined,
          },
        ]}
      />
      {tab === "aktivitas" ? (
        <ActivitySection category={category} page={hal} />
      ) : (
        <ErrorSection kind={jenis as "server" | "client" | null} page={hal} />
      )}
    </div>
  );
}

async function ErrorsAction({ kind }: { kind: "server" | "client" | null }) {
  const { total } = await getAppErrors({ kind, page: 1 });
  return <ClearErrorsButton kind={kind} total={total} />;
}

async function ActivitySection({
  category,
  page,
}: {
  category: keyof typeof LOG_CATEGORIES | null;
  page: number;
}) {
  const { rows, total } = await getActivityLog({ category, page });
  return (
    <div className="space-y-4">
      <SegmentedLinks
        label="Kategori aktivitas"
        items={[
          { label: "Semua", href: qs({}), active: category == null },
          ...LOG_CATEGORY_KEYS.map((k) => ({
            label: LOG_CATEGORIES[k].label,
            href: qs({ kategori: k }),
            active: category === k,
          })),
        ]}
      />
      <ActivityTable rows={rows} />
      <LogPagination
        page={page}
        pageSize={LOG_PAGE_SIZE}
        total={total}
        href={(n) => qs({ kategori: category, hal: n })}
      />
    </div>
  );
}

async function ErrorSection({ kind, page }: { kind: "server" | "client" | null; page: number }) {
  const { rows, total } = await getAppErrors({ kind, page });
  return (
    <div className="space-y-4">
      <SegmentedLinks
        label="Sumber error"
        items={[
          { label: "Semua", href: qs({ tab: "error" }), active: kind == null },
          { label: "Server", href: qs({ tab: "error", jenis: "server" }), active: kind === "server" },
          { label: "Browser", href: qs({ tab: "error", jenis: "client" }), active: kind === "client" },
        ]}
      />
      <ErrorList rows={rows} />
      <LogPagination
        page={page}
        pageSize={LOG_PAGE_SIZE}
        total={total}
        href={(n) => qs({ tab: "error", jenis: kind, hal: n })}
      />
    </div>
  );
}
