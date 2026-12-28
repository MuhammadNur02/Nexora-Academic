import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { NotificationCenter } from "@/features/notifications";
import { requireProfile } from "@/lib/auth";

export const metadata: Metadata = { title: "Notifikasi" };

export default async function NotifikasiPage() {
  const profile = await requireProfile();
  return (
    <div className="max-w-[766px] space-y-6">
      <PageHeader
        image="kampus-malam"
        title="Notifikasi"
        description="Pemberitahuan akademik terbaru untuk akun Anda."
      />
      <NotificationCenter userId={profile.id} />
    </div>
  );
}
