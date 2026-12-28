import { RiArrowRightSLine, RiNotification3Line, RiUserVoiceLine } from "@remixicon/react";
import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";

import { BentoTile } from "@/components/shared/bento";
import { PageHeader } from "@/components/shared/page-header";
import { SegmentedLinks } from "@/components/shared/segmented-links";
import { AnnouncementFeed, MarkAnnouncementsRead } from "@/features/announcements";
import {
  ANNOUNCEMENT_LIMIT,
  getAnnouncements,
  type AnnouncementScope,
} from "@/features/announcements/queries";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Pengumuman" };

const scopeSchema = z.enum(["semua", "kampus", "kelas"]).catch("semua");

const EMPTY: Record<AnnouncementScope, string> = {
  semua: "Belum ada pengumuman",
  kampus: "Belum ada pengumuman kampus",
  kelas: "Belum ada pengumuman kelas",
};

export default async function PengumumanPage({ searchParams }: PageProps<"/pengumuman">) {
  // Admin mengelola pengumuman di /admin/pengumuman
  const profile = await requireRole(["mahasiswa", "dosen"]);
  const { jenis } = await searchParams;
  const scope = scopeSchema.parse(jenis);
  const items = await getAnnouncements(scope, profile.id);

  const tabs = (["semua", "kampus", "kelas"] as const).map((s) => ({
    label: s === "semua" ? "Semua" : s === "kampus" ? "Kampus" : "Kelas saya",
    href: s === "semua" ? "/pengumuman" : `/pengumuman?jenis=${s}`,
    active: scope === s,
  }));

  const unreadIds = items.filter((a) => a.isNew).map((a) => a.id);

  const senders = [
    ...items
      .reduce((m, a) => {
        const name = a.isCampus ? "Kampus" : (a.author ?? a.source);
        return m.set(name, (m.get(name) ?? 0) + 1);
      }, new Map<string, number>())
      .entries(),
  ].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

  return (
    <div className="space-y-6">
      <PageHeader
        image="hero-siang"
        title="Pengumuman"
        description={
          unreadIds.length > 0
            ? `${unreadIds.length} pengumuman belum Anda baca. Informasi dari BAAK, fakultas, dan dosen pengampu.`
            : "Informasi dari BAAK, fakultas, dan dosen pengampu."
        }
      />
      <MarkAnnouncementsRead ids={unreadIds} />
      <SegmentedLinks label="Jenis pengumuman" items={tabs} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,748fr)_minmax(0,340fr)]">
        <div className="min-w-0 space-y-4">
          <AnnouncementFeed items={items} emptyTitle={EMPTY[scope]} />
          {items.length === ANNOUNCEMENT_LIMIT && (
            <p className="text-center text-[13px] text-muted-foreground">
              Menampilkan {ANNOUNCEMENT_LIMIT} pengumuman terbaru.
            </p>
          )}
        </div>
        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start" aria-label="Ringkasan pengumuman">
          {senders.length > 0 && (
            <BentoTile title="Pengirim" icon={RiUserVoiceLine} spotlight={false}>
              <ul className="-mt-1 divide-y divide-border">
                {senders.map(([name, n]) => (
                  <li key={name} className="flex items-center justify-between gap-3 py-2.5 text-[14px]">
                    <span className="truncate font-medium">{name}</span>
                    <span className="text-[13px] font-semibold text-muted-foreground tabular">{n}</span>
                  </li>
                ))}
              </ul>
            </BentoTile>
          )}
          <BentoTile title="Notifikasi" icon={RiNotification3Line} spotlight={false}>
            <p className="text-[13px] text-muted-foreground">
              Pengumuman baru dari kelas yang Anda ikuti juga masuk ke halaman Notifikasi, bersama tugas baru
              dan hasil penilaian.
            </p>
            <Link
              href="/notifikasi"
              className="mt-4 inline-flex h-[34px] w-fit items-center gap-1.5 rounded-full bg-foreground/[0.05] px-3.5 text-[13px] font-semibold outline-none hover:bg-foreground/10 focus-visible:ring-4 focus-visible:ring-ring/20"
            >
              Buka notifikasi
              <RiArrowRightSLine size={16} aria-hidden />
            </Link>
          </BentoTile>
        </aside>
      </div>
    </div>
  );
}
