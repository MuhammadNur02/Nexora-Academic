import { cn } from "cn";
import Image from "next/image";
import type { ReactNode } from "react";

import { Glow, Motif } from "./decor";

export type HeaderImage =
  "ruang-kelas" | "mahasiswa-diskusi" | "perpustakaan" | "hero-siang" | "kampus-malam" | "login-lobi";

type PageHeaderProps = {
  title: ReactNode;
  description?: ReactNode;
  eyebrow?: string;
  actions?: ReactNode;
  className?: string;
  /** Foto kampus penuh di belakang teks (dekoratif, ditutup gradasi tinta dari kiri). */
  image?: HeaderImage;
};

/**
 * Header halaman Nexora: kartu tinta gelap, foto kampus penuh dengan gradasi dari kiri,
 * teks putih. Tombol aksi di dalamnya otomatis berbentuk kapsul; varian non-utama menjadi kapsul putih.
 */
export function PageHeader({ title, description, eyebrow, actions, className, image }: PageHeaderProps) {
  return (
    <header
      data-page-header
      className={cn(
        "relative isolate overflow-hidden rounded-3xl border border-white/8 bg-ink text-white shadow-card",
        className,
      )}
    >
      {image ? (
        <div aria-hidden className="absolute inset-0 -z-10">
          <Image
            src={`/images/campus/${image}-1280.webp`}
            alt=""
            fill
            sizes="(min-width: 1024px) 70vw, 100vw"
            loading="eager"
            fetchPriority="high"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-ink/80 md:bg-transparent md:bg-linear-to-r md:from-ink/97 md:via-ink/60 md:to-ink/15" />
        </div>
      ) : (
        <>
          <Motif className="-z-10 [mask-image:linear-gradient(90deg,transparent_10%,black_70%)] text-white/[0.05]" />
          <Glow className="-right-16 -bottom-36 -z-10 size-72 bg-gold/18" />
        </>
      )}
      <div
        className={cn(
          "flex flex-col gap-5 p-6 md:p-8",
          image ? "md:max-w-[64%]" : "md:flex-row md:items-end md:justify-between",
        )}
      >
        <div className="space-y-2">
          {eyebrow && (
            <p className="flex items-center gap-2 text-[12px] font-semibold tracking-[0.14em] text-white/70 uppercase">
              <span aria-hidden className="h-px w-6 bg-gold" />
              {eyebrow}
            </p>
          )}
          <h1 className="text-[28px] leading-tight font-medium text-white md:text-[32px]">{title}</h1>
          {description && <p className="max-w-2xl text-[15px] text-white/72">{description}</p>}
        </div>
        {actions && (
          <div
            className={cn(
              "flex shrink-0 flex-wrap items-center gap-2",
              "[&_[data-slot=button]]:h-11 [&_[data-slot=button]]:rounded-full [&_[data-slot=button]]:px-[18px] [&_[data-slot=button]]:text-[14px] [&_[data-slot=button]]:font-semibold",
              "[&_[data-slot=button]:not([data-variant=default]):not([data-variant=gold])]:border-white [&_[data-slot=button]:not([data-variant=default]):not([data-variant=gold])]:bg-white [&_[data-slot=button]:not([data-variant=default]):not([data-variant=gold])]:text-ink [&_[data-slot=button]:not([data-variant=default]):not([data-variant=gold])]:hover:bg-white/90",
            )}
          >
            {actions}
          </div>
        )}
      </div>
    </header>
  );
}
