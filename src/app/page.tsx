import {
  RiArrowRightLine,
  RiBookOpenLine,
  RiCheckLine,
  RiFileDownloadLine,
  RiFileList3Line,
} from "@remixicon/react";
import { cn } from "cn";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { NexoraLogoLive } from "@/components/brand/nexora-logo-live";
import { BlurText } from "@/components/reactbits/blur-text";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import {
  HeroBackdrop,
  HeroLayer,
  LandingNav,
  ParallaxMedia,
  QrVisual,
  Reveal,
  WALLPAPER_WINDOW_CLIP,
  WallpaperWindow,
} from "@/features/landing";

export const metadata: Metadata = {
  title: { absolute: `${siteConfig.name} — Portal Akademik ${siteConfig.university}` },
  description: siteConfig.description,
};

const ROLES: { role: string; items: string[] }[] = [
  {
    role: "Untuk Mahasiswa",
    items: ["Mengisi dan memantau KRS", "Absensi melalui kode QR", "Mengumpulkan tugas dan kuis"],
  },
  {
    role: "Untuk Dosen",
    items: ["Membuka sesi absensi", "Menilai tugas dan kuis", "Menyetujui KRS perwalian"],
  },
  {
    role: "Untuk BAAK",
    items: [
      "Mengelola periode dan kurikulum",
      "Mengatur kelas, ruang, dan jadwal",
      "Mengimpor akun dari CSV",
    ],
  },
];

/** Batang IPS contoh di tile KHS (ilustrasi, bukan data nyata). */
const KHS_BARS = [22, 34, 28, 40, 52];

const PHOTO_SHADE =
  "bg-[linear-gradient(180deg,rgba(12,13,16,0)_0%,rgba(12,13,16,0.15)_40%,rgba(12,13,16,0.9)_100%)]";

function PhotoTile({
  src,
  title,
  body,
  className,
  size = "md",
}: {
  src: string;
  title: string;
  body: string;
  className?: string;
  size?: "md" | "lg";
}) {
  return (
    <div className={cn("group relative h-full overflow-hidden rounded-3xl bg-ink", className)}>
      <ParallaxMedia>
        <Image
          src={src}
          alt=""
          fill
          sizes="(min-width: 1024px) 60vw, 100vw"
          className="object-cover transition-transform duration-700 ease-out-expo group-hover:scale-[1.04]"
        />
      </ParallaxMedia>
      <div aria-hidden className={cn("absolute inset-0", PHOTO_SHADE)} />
      <div className="absolute inset-x-0 bottom-0 space-y-2 p-5 text-white md:p-8">
        <h3
          className={cn(
            "font-display font-medium",
            size === "lg" ? "text-[24px] md:text-[32px]" : "text-[24px]",
          )}
        >
          {title}
        </h3>
        <p className="max-w-[440px] text-[15px] leading-normal text-white/80">{body}</p>
      </div>
    </div>
  );
}

/** T3.6.6 — landing publik (desain "03 Landing"). Pengguna yang sudah masuk diarahkan ke dashboard oleh proxy. */
export default function LandingPage() {
  return (
    <div id="top" className="min-h-dvh bg-background">
      {/* ------------------------------------------------------------ hero */}
      <section className="relative isolate overflow-hidden bg-ink px-5 pt-6 pb-5 text-white md:px-10 lg:flex lg:min-h-[max(760px,100svh)] lg:flex-col lg:px-[120px] lg:pt-6 lg:pb-24">
        <HeroBackdrop />
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(90deg,rgba(11,17,27,0.88)_0%,rgba(11,17,27,0.55)_45%,rgba(11,17,27,0.1)_80%),linear-gradient(180deg,rgba(11,17,27,0.35)_0%,transparent_30%)] max-lg:bg-[linear-gradient(90deg,rgba(11,17,27,0.88)_0%,rgba(11,17,27,0.55)_45%,rgba(11,17,27,0.1)_80%),linear-gradient(180deg,rgba(12,13,16,0)_0%,rgba(12,13,16,0.85)_75%)]"
        />
        <LandingNav />

        <div className="relative z-10 mx-auto grid max-w-[1200px] gap-4 pt-12 lg:w-full lg:flex-1 lg:grid-cols-[minmax(0,820px)_340px] lg:content-center lg:items-end lg:justify-between lg:gap-10 lg:pt-16">
          <HeroLayer speed={-0.14} fade className="space-y-4 lg:space-y-6">
            <p className="text-[12px] leading-relaxed font-semibold tracking-[0.18em] text-gold-300 uppercase">
              Portal akademik · {siteConfig.university}
            </p>
            <BlurText
              as="h1"
              text="Kelola studi Anda dalam satu portal."
              className="max-w-[760px] font-display text-[48px] leading-[1.04] font-medium tracking-[-0.03em] lg:text-[64px]"
            />
            <p className="max-w-[640px] text-[18px] leading-relaxed text-white/80">
              KRS, perkuliahan, absensi, tugas, kuis, dan nilai dapat diakses mahasiswa, dosen, dan BAAK
              melalui satu akun kampus.
            </p>
            <div className="flex flex-col gap-2.5 pt-2 sm:flex-row sm:gap-3">
              <Button asChild size="lg" className="rounded-xl">
                <Link href="/login">
                  Masuk dengan akun kampus
                  <RiArrowRightLine aria-hidden />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="rounded-xl border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white"
              >
                <a href="#fitur">Pelajari fitur</a>
              </Button>
            </div>
          </HeroLayer>

          {/* Contoh tampilan jadwal (ilustrasi UI, bukan data nyata); lapisan parallax terdepan */}
          <HeroLayer speed={-0.28}>
            <div
              aria-hidden
              className="mt-4 rounded-3xl bg-surface p-5 text-foreground shadow-[0_24px_48px_rgba(12,13,16,0.25)] lg:mt-0 lg:animate-float"
            >
              <div className="mb-4 flex items-center justify-between">
                <p className="text-[14px] font-semibold">Jadwal Hari Ini</p>
                <span className="text-[11px] font-medium text-muted-foreground">Contoh tampilan</span>
              </div>
              <div className="space-y-4">
                <div className="flex items-center gap-3 rounded-2xl border border-border p-3">
                  <span className="rounded-xl bg-primary px-2.5 py-2 text-[13px] font-semibold text-primary-foreground tabular-nums">
                    08.00
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-medium">E-Learning</p>
                    <p className="truncate text-[12px] text-muted-foreground">Lab Komputer 1</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-success-soft px-2.5 py-1 text-[12px] font-medium whitespace-nowrap text-success">
                    Absensi dibuka
                  </span>
                </div>
                <div className="flex items-center gap-3 rounded-2xl border border-border p-3">
                  <span className="rounded-xl bg-surface-muted px-2.5 py-2 text-[13px] font-semibold tabular-nums">
                    10.30
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-medium">Basis Data Lanjut</p>
                    <p className="text-[12px] text-muted-foreground">Ruang B-204</p>
                  </div>
                </div>
              </div>
            </div>
          </HeroLayer>
        </div>
      </section>

      <main>
        {/* ------------------------------------------------------------ fitur */}
        <section
          id="fitur"
          aria-labelledby="fitur-judul"
          className="mx-auto max-w-[1440px] scroll-mt-24 px-5 py-5 md:px-10 md:py-20 lg:px-[120px] lg:py-28"
        >
          <div className="mb-4 grid gap-2 md:mb-12 md:gap-6 lg:grid-cols-[minmax(0,672px)_420px] lg:items-end lg:justify-between">
            <div className="space-y-4">
              <p className="text-[12px] font-semibold tracking-[0.18em] text-brand uppercase">Fitur utama</p>
              <h2
                id="fitur-judul"
                className="text-[36px] leading-[1.08] font-medium tracking-[-0.02em] md:text-[48px]"
              >
                Layanan akademik yang saling terhubung.
              </h2>
            </div>
            <p className="text-[16px] leading-normal text-muted-foreground">
              KRS yang telah disetujui otomatis membuka akses kelas. Kehadiran tercatat di rekap, dan nilai
              langsung masuk ke KHS.
            </p>
          </div>

          <div className="grid gap-5 lg:grid-cols-3 lg:grid-rows-[360px_280px]">
            <Reveal className="lg:col-span-2">
              <PhotoTile
                size="lg"
                src="/images/campus/perpustakaan-1280.webp"
                title="Materi perkuliahan 16 pertemuan"
                body="Materi PDF, video, dan tautan disusun per pertemuan, dilengkapi pengumuman dan forum diskusi kelas."
                className="min-h-[259px]"
              />
            </Reveal>
            <Reveal delay={0.06}>
              <div className="flex h-full flex-col justify-between gap-6 rounded-3xl border border-white/8 bg-linear-to-b from-ink-soft to-ink p-5 pt-8 text-white md:p-8">
                <QrVisual />
                <div className="space-y-2">
                  <h3 className="font-display text-[28px] font-medium">Absensi kode QR</h3>
                  <p className="text-[15px] leading-normal text-white/75">
                    Kode QR diperbarui setiap beberapa detik untuk mencegah titip absen.
                  </p>
                </div>
              </div>
            </Reveal>
            <Reveal delay={0.12} fadeOnly className="rounded-3xl shadow-card">
              <div
                className={cn(
                  WALLPAPER_WINDOW_CLIP,
                  "relative isolate flex h-full flex-col justify-between gap-6 rounded-3xl border border-white/10 bg-ink p-5 text-white md:p-8",
                )}
              >
                <WallpaperWindow />
                <span className="flex size-12 items-center justify-center rounded-2xl border border-white/20 bg-white/12 text-white backdrop-blur-md">
                  <RiFileList3Line size={24} aria-hidden />
                </span>
                <div className="space-y-2">
                  <h3 className="font-display text-[24px] font-medium">KRS daring</h3>
                  <p className="text-[14px] leading-normal text-white/80">
                    Pilih kelas, periksa bentrok jadwal, lalu ajukan ke dosen wali.
                  </p>
                </div>
              </div>
            </Reveal>
            <Reveal delay={0.18}>
              <PhotoTile
                src="/images/campus/ruang-kelas-1280.webp"
                title="Tugas, kuis, dan penilaian"
                body="Unggah tugas, kerjakan kuis daring, dan lihat nilai beserta umpan balik dosen."
                className="min-h-[206px]"
              />
            </Reveal>
            <Reveal delay={0.24}>
              <div className="flex h-full flex-col justify-between gap-6 rounded-3xl bg-gold p-5 shadow-[0_16px_36px_rgba(255,122,26,0.25)] md:p-8">
                <div
                  aria-hidden
                  className="flex justify-between gap-4 rounded-2xl border border-white/28 bg-white/14 p-4 shadow-[0_10px_24px_rgba(181,64,5,0.15)] backdrop-blur-lg"
                >
                  <div className="flex flex-col justify-between">
                    <span className="text-[11px] font-semibold tracking-[0.1em] text-gold-900 uppercase">
                      IPK kumulatif
                    </span>
                    <div>
                      <p className="font-display text-[36px] leading-tight font-semibold text-ink">3,72</p>
                      <p className="text-[11px] font-medium text-gold-900">▲ 0,08 dari semester lalu</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end justify-between gap-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-1 text-[11px] font-semibold whitespace-nowrap text-ink shadow-[0_4px_10px_rgba(181,64,5,0.2)]">
                      <RiFileDownloadLine size={12} className="text-gold-600" />
                      Transkrip.pdf
                    </span>
                    <div className="flex h-[52px] items-end gap-[7px]">
                      {KHS_BARS.map((h, i) => (
                        <span
                          key={h}
                          style={{ height: h }}
                          className={cn(
                            "w-[13px] rounded-[4px]",
                            i === KHS_BARS.length - 1 ? "bg-white" : "bg-white/35",
                          )}
                        />
                      ))}
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <h3 className="font-display text-[24px] font-medium text-ink">KHS & transkrip</h3>
                  <p className="text-[14px] leading-normal text-gold-900">
                    IPS, IPK, dan riwayat nilai setiap semester, dapat diunduh dalam format PDF.
                  </p>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ------------------------------------------------------------ peran */}
        <section
          id="peran"
          aria-label="Untuk siapa"
          className="mx-auto max-w-[1440px] scroll-mt-24 px-5 pb-5 md:px-10 md:pb-20 lg:px-[120px] lg:pb-28"
        >
          <div className="grid gap-5 md:grid-cols-3">
            {ROLES.map((r, i) => (
              <Reveal key={r.role} delay={i * 0.06} fadeOnly className="rounded-3xl shadow-card">
                <div
                  className={cn(
                    WALLPAPER_WINDOW_CLIP,
                    "relative isolate h-full space-y-5 rounded-3xl border border-white/10 bg-ink p-5 text-white md:p-7",
                  )}
                >
                  <WallpaperWindow />
                  <h3 className="text-[24px] font-medium">{r.role}</h3>
                  <ul className="space-y-3">
                    {r.items.map((t) => (
                      <li key={t} className="flex items-center gap-3 text-[15px]">
                        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                          <RiCheckLine size={15} aria-hidden />
                        </span>
                        {t}
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* ------------------------------------------------------------ CTA */}
        <section
          id="mulai"
          className="mx-auto max-w-[1440px] scroll-mt-24 px-5 pb-5 md:px-10 md:pb-20 lg:px-[120px]"
        >
          <Reveal>
            <div className="relative isolate flex flex-col gap-4 overflow-hidden rounded-[32px] bg-ink px-5 pt-10 pb-5 text-white md:items-center md:px-6 md:py-20 md:text-center">
              <ParallaxMedia className="absolute inset-0 -z-10" distance={8}>
                <Image
                  src="/images/campus/kampus-malam-1280.webp"
                  alt=""
                  fill
                  sizes="100vw"
                  className="object-cover"
                />
              </ParallaxMedia>
              <div aria-hidden className="absolute inset-0 -z-10 bg-[rgba(11,17,27,0.72)]" />
              <NexoraLogoLive width={120} className="mb-2 drop-shadow-[0_14px_32px_rgba(0,0,0,0.5)]" />
              <h2 className="text-[40px] leading-tight font-medium tracking-[-0.02em] md:text-[56px]">
                Akses portal akademik Anda
              </h2>
              <p className="max-w-xl text-[16px] text-white/80">
                Gunakan akun email kampus yang diterbitkan oleh BAAK.
              </p>
              <Button asChild size="lg" className="mt-2 w-fit rounded-xl">
                <Link href="/login">
                  Masuk ke {siteConfig.name}
                  <RiArrowRightLine aria-hidden />
                </Link>
              </Button>
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-1.5 px-5 py-5 text-[13px] text-muted-foreground md:flex-row md:items-center md:justify-between md:px-10 md:py-6 lg:px-[120px]">
          <p>
            {siteConfig.university} · {siteConfig.name}
          </p>
          <p className="flex items-center gap-2">
            <RiBookOpenLine size={16} aria-hidden />
            Portal akademik terpadu
          </p>
        </div>
      </footer>
    </div>
  );
}
