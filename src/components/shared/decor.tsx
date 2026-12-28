import { cn } from "cn";

/**
 * Motif geometris "lingkar bersilang" (terinspirasi pola tradisional, digambar ulang sederhana)
 * sebagai tekstur dekoratif. Warna mengikuti `currentColor`; atur lewat className (mis. text-white/10).
 * `variant` membedakan id pattern bila beberapa motif berbeda skala tampil di satu halaman.
 */
export function Motif({
  className,
  size = 44,
  variant = "a",
}: {
  className?: string;
  size?: number;
  variant?: string;
}) {
  const id = `motif-${variant}-${size}`;
  const r = size / 2;
  return (
    <svg aria-hidden className={cn("pointer-events-none absolute inset-0 size-full", className)}>
      <defs>
        <pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse">
          <g fill="none" stroke="currentColor" strokeWidth="1">
            <circle cx="0" cy="0" r={r} />
            <circle cx={size} cy="0" r={r} />
            <circle cx="0" cy={size} r={r} />
            <circle cx={size} cy={size} r={r} />
            <circle cx={r} cy={r} r={r * 0.28} />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

/** Cahaya lembut oranye untuk latar (dekoratif). */
export function Glow({ className }: { className?: string }) {
  return <div aria-hidden className={cn("pointer-events-none absolute rounded-full blur-3xl", className)} />;
}
