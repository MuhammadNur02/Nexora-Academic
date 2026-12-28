import {
  RiDeviceLine,
  RiLockPasswordLine,
  RiNotification3Line,
  RiPaletteLine,
  RiShieldKeyholeLine,
} from "@remixicon/react";
import type { Metadata } from "next";

import { SectionCard } from "@/components/shared/section-card";
import { roleLabel } from "@/config/nav";
import {
  AvatarUploader,
  CATEGORIES_FOR_ROLE,
  type LockedField,
  DeliveryChannels,
  NotificationPrefs,
  PasswordForm,
  PreferencesPanel,
  ProfileForm,
  SessionList,
  TwoFactorCard,
} from "@/features/profile";
import { getProfileDetail } from "@/features/profile/queries";
import { requireProfile } from "@/lib/auth";
import { formatDate } from "@/lib/format";

const notSet = "Belum diisi BAAK";

export const metadata: Metadata = { title: "Profil" };

export default async function ProfilPage() {
  const profile = await requireProfile();
  const detail = await getProfileDetail(profile);
  const firstName = profile.full_name.split(/\s+/)[0] ?? profile.full_name;

  const meta = [
    profile.nim && `NIM ${profile.nim}`,
    profile.nidn && `NIDN ${profile.nidn}`,
    detail.studyProgram,
    detail.entryYear && `Angkatan ${detail.entryYear}`,
    profile.current_semester && `Semester ${profile.current_semester}`,
  ].filter(Boolean);

  const personal: LockedField[] = [
    { label: "Nama lengkap", value: profile.full_name },
    { label: "Peran", value: roleLabel[profile.role] },
    ...(profile.nim ? [{ label: "NIM", value: profile.nim }] : []),
    ...(profile.nidn ? [{ label: "NIDN", value: profile.nidn }] : []),
    ...(detail.studyProgram ? [{ label: "Program studi", value: detail.studyProgram }] : []),
    ...(detail.faculty ? [{ label: "Fakultas", value: detail.faculty }] : []),
    ...(detail.entryYear ? [{ label: "Angkatan", value: String(detail.entryYear) }] : []),
    {
      label: "NIK",
      value: detail.private?.nik ? detail.private.nik.replace(/(\d{4})(?=\d)/g, "$1 ") : notSet,
    },
    {
      label: "Tempat, tanggal lahir",
      value:
        detail.private?.birth_place && detail.private.birth_date
          ? `${detail.private.birth_place}, ${formatDate(`${detail.private.birth_date}T12:00:00+07:00`)}`
          : notSet,
    },
    {
      label: "Jenis kelamin",
      value:
        detail.private?.gender === "L" ? "Laki-laki" : detail.private?.gender === "P" ? "Perempuan" : notSet,
    },
    { label: "Agama", value: detail.private?.religion ?? notSet },
  ];
  const contact: LockedField[] = [{ label: "Email kampus", value: profile.email }];

  return (
    <div className="space-y-6">
      <h1 className="sr-only">Profil & Pengaturan</h1>

      <section
        aria-label="Kartu profil"
        className="relative isolate overflow-hidden rounded-3xl border border-white/8 bg-ink p-6 text-white shadow-card md:p-8"
      >
        <span
          aria-hidden
          className="absolute -top-24 -right-16 -z-10 size-72 rounded-full bg-gold/12 blur-3xl"
        />
        <AvatarUploader
          userId={profile.id}
          name={profile.full_name}
          avatarUrl={profile.avatar_url}
          tone="inverse"
        >
          <div className="min-w-0 space-y-2">
            <p className="flex flex-wrap items-center justify-center gap-3 sm:justify-start">
              <span className="font-display text-[24px] leading-tight font-semibold md:text-[28px]">
                {profile.full_name}
              </span>
              <span className="rounded-full bg-success-soft px-2.5 py-1 text-[12px] font-medium text-success">
                {roleLabel[profile.role]}
              </span>
            </p>
            {meta.length > 0 && <p className="text-[14px] text-white/72">{meta.join(" · ")}</p>}
            {detail.advisor && (
              <p className="text-[14px] text-white/72">
                Dosen pembimbing akademik: {detail.advisor.full_name}
                {detail.advisor.nidn && ` (NIDN ${detail.advisor.nidn})`}
              </p>
            )}
          </div>
        </AvatarUploader>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,688fr)_minmax(0,400fr)] lg:items-start">
        <ProfileForm
          nickname={profile.nickname}
          phone={detail.phone}
          firstName={firstName}
          personal={personal}
          contact={contact}
        />

        <div className="space-y-6 lg:sticky lg:top-24">
          <SectionCard
            id="keamanan"
            title="Keamanan Akun"
            icon={RiLockPasswordLine}
            description="Ganti kata sandi. Masukkan kata sandi saat ini untuk konfirmasi."
          >
            <PasswordForm />
          </SectionCard>
          <SectionCard
            id="2fa"
            title="Verifikasi Dua Langkah"
            icon={RiShieldKeyholeLine}
            description="Kode dari aplikasi autentikator setiap kali masuk."
          >
            <TwoFactorCard />
          </SectionCard>
          <SectionCard
            id="sesi"
            title="Sesi Login"
            icon={RiDeviceLine}
            description="Perangkat yang sedang masuk ke akun Anda."
          >
            <SessionList sessions={detail.sessions} />
          </SectionCard>
          <SectionCard
            id="notifikasi"
            title="Notifikasi"
            icon={RiNotification3Line}
            description="Pilih jenis notifikasi yang ingin Anda terima."
          >
            <div className="space-y-6">
              <NotificationPrefs
                categories={CATEGORIES_FOR_ROLE[profile.role]}
                disabled={detail.disabledNotifications}
              />
              {CATEGORIES_FOR_ROLE[profile.role].length > 0 && (
                <div className="space-y-3 border-t border-border pt-5">
                  <h3 className="text-[13px] font-semibold text-muted-foreground">Kirim juga ke</h3>
                  <DeliveryChannels email={profile.email} emailEnabled={detail.emailNotifications} />
                </div>
              )}
            </div>
          </SectionCard>
          <SectionCard id="preferensi" title="Tampilan" icon={RiPaletteLine}>
            <PreferencesPanel />
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
