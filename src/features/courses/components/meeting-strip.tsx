import { cn } from "cn";
import Link from "next/link";

import { MEETINGS } from "../constants";

/** FR-MAT-04: 16 pertemuan; titik = ada materi, terisi = sudah berlangsung. */
export function MeetingStrip({
  classId,
  withMaterials,
  held = [],
  current,
}: {
  classId: string;
  withMaterials: number[];
  held?: number[];
  current?: number;
}) {
  const has = new Set(withMaterials);
  const done = new Set(held);
  return (
    <nav aria-label="Daftar pertemuan">
      <ol className="grid grid-cols-8 gap-1.5 sm:grid-cols-16">
        {Array.from({ length: MEETINGS }, (_, i) => i + 1).map((n) => {
          const active = n === current;
          return (
            <li key={n}>
              <Link
                href={`/mahasiswa/perkuliahan/${classId}/pertemuan/${n}`}
                aria-current={active ? "page" : undefined}
                aria-label={`Pertemuan ${n}${has.has(n) ? ", ada materi" : ""}${done.has(n) ? ", sudah berlangsung" : ""}`}
                className={cn(
                  "relative flex aspect-square items-center justify-center rounded-xl text-[13px] font-semibold tabular-nums transition-colors outline-none focus-visible:ring-4 focus-visible:ring-ring/20",
                  active
                    ? "bg-primary text-primary-foreground"
                    : done.has(n)
                      ? "bg-brand-soft text-brand hover:bg-brand/15"
                      : "border border-border bg-card text-muted-foreground hover:border-border-strong hover:text-foreground",
                )}
              >
                {n}
                {has.has(n) && (
                  <span
                    aria-hidden
                    className={cn("absolute bottom-1 size-1 rounded-full", active ? "bg-gold" : "bg-brand")}
                  />
                )}
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
