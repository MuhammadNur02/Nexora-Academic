import { cn } from "cn";
import Image from "next/image";
import type { ReactNode } from "react";

export type HeroImage = "ruang-kelas" | "mahasiswa-diskusi" | "perpustakaan" | "hero-siang" | "kampus-malam";

/**
 * Banner sambutan berfoto kampus (Nexora): foto + gradasi tinta dari kiri agar teks putih ≥ AA.
 * Foto dekoratif (alt kosong); isi bermakna ada di teks.
 */
export function HeroBanner({
  image,
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  image: HeroImage;
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "relative isolate flex min-h-[188px] flex-col justify-center overflow-hidden rounded-3xl border border-white/8 bg-ink px-6 py-8 text-white shadow-elevated md:min-h-[238px] md:px-10 md:py-10",
        className,
      )}
    >
      <Image
        src={`/images/campus/${image}-1280.webp`}
        alt=""
        fill
        priority
        sizes="(min-width: 768px) 75vw, 100vw"
        className="-z-20 object-cover"
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-ink/70 md:bg-transparent md:bg-[linear-gradient(90deg,rgba(12,13,16,0.86)_0%,rgba(12,13,16,0.55)_42%,rgba(12,13,16,0.08)_78%)]"
      />
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl space-y-2">
          {eyebrow && <p className="text-[13px] font-medium text-white/80">{eyebrow}</p>}
          <h1 className="text-[32px] leading-tight font-semibold md:text-[40px]">{title}</h1>
          {description && <p className="text-[15px] text-white/80">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
      </div>
    </section>
  );
}
