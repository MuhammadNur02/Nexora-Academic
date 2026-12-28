import { RiChat3Line, RiLock2Line, RiSurveyLine } from "@remixicon/react";
import type { CSSProperties } from "react";

import { CountUp } from "@/components/reactbits/count-up";
import { EmptyState } from "@/components/shared/empty-state";
import { InView } from "@/components/shared/in-view";
import { SectionCard } from "@/components/shared/section-card";
import { formatGpa } from "@/lib/format";

import { edomPredicate, LIKERT } from "../constants";
import type { EdomSummary } from "../queries";

/**
 * Hasil EDOM satu kelas (dosen pengampu & BAAK): rata-rata keseluruhan, per kompetensi, per butir
 * (dengan sebaran 1–5), dan komentar anonim. Tersembunyi bila responden < ambang.
 */
export function EdomSummaryView({ summary }: { summary: EdomSummary }) {
  const rate = summary.enrolled ? Math.round((summary.responses / summary.enrolled) * 100) : 0;

  if (!summary.visible) {
    return (
      <EmptyState
        icon={RiLock2Line}
        title="Hasil EDOM belum dapat ditampilkan"
        description={`Untuk menjaga anonimitas, hasil tampil setelah minimal ${summary.threshold} mahasiswa mengisi. Saat ini ${summary.responses} dari ${summary.enrolled} peserta.`}
      />
    );
  }

  const categories = [...new Set(summary.questions.map((q) => q.category))].map((c) => {
    const qs = summary.questions.filter((q) => q.category === c && q.average != null);
    const avg = qs.length ? qs.reduce((s, q) => s + (q.average ?? 0), 0) / qs.length : null;
    return { name: c, average: avg };
  });

  return (
    <InView className="space-y-6">
      <div className="grid gap-4 md:grid-cols-[minmax(0,320px)_1fr]">
        <div className="flex flex-col justify-between gap-4 rounded-3xl border border-white/8 bg-inverse p-6 text-inverse-foreground shadow-card">
          <p className="text-[13px] font-medium text-inverse-muted">Rata-rata keseluruhan</p>
          <div>
            <p className="font-display text-[56px] leading-none font-semibold tracking-[-0.03em] tabular-nums">
              <CountUp value={summary.average ?? 0} decimals={2} duration={1.1} />
              <span className="text-[20px] text-inverse-muted"> / 5</span>
            </p>
            <p className="mt-2 text-[14px] font-semibold text-gold">{edomPredicate(summary.average ?? 0)}</p>
          </div>
          <p className="text-[13px] text-inverse-muted">
            {summary.responses} dari {summary.enrolled} peserta mengisi ({rate}%)
          </p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {categories.map((c, i) => (
            <li
              key={c.name}
              className="flex anim-rise flex-col justify-between gap-3 rounded-2xl border border-border bg-card p-5 shadow-card"
              style={{ "--i": i } as CSSProperties}
            >
              <p className="text-[13px] font-medium text-muted-foreground">Kompetensi {c.name}</p>
              <p className="font-display text-[28px] leading-none font-semibold tabular-nums">
                {formatGpa(c.average)}
                <span className="text-[14px] text-muted-foreground"> / 5</span>
              </p>
              <span aria-hidden className="h-1.5 overflow-hidden rounded-full bg-muted">
                <span
                  className="block h-full anim-grow-right rounded-full bg-gold"
                  style={{ width: `${((c.average ?? 0) / 5) * 100}%`, "--i": i } as CSSProperties}
                />
              </span>
            </li>
          ))}
        </ul>
      </div>

      <SectionCard
        title="Per pernyataan"
        icon={RiSurveyLine}
        description="Sebaran jawaban 1 (sangat tidak setuju) – 5 (sangat setuju)."
      >
        <ol className="divide-y divide-border">
          {summary.questions.map((q, i) => {
            const total = (q.distribution ?? []).reduce((s, n) => s + n, 0);
            return (
              <li
                key={q.id}
                className="grid gap-3 py-4 first:pt-0 last:pb-0 md:grid-cols-[1fr_260px] md:items-center"
              >
                <p className="text-[14px] leading-snug">
                  <span className="mr-1.5 text-muted-foreground tabular-nums">{q.position}.</span>
                  {q.text}
                </p>
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-2.5 flex-1 gap-px overflow-hidden rounded-full bg-muted"
                    role="img"
                    aria-label={LIKERT.map((l, k) => `${l.label}: ${q.distribution?.[k] ?? 0}`).join(", ")}
                  >
                    {(q.distribution ?? []).map((n, k) =>
                      n > 0 ? (
                        <span
                          key={k}
                          className="h-full anim-grow-right"
                          style={
                            {
                              width: `${(n / Math.max(total, 1)) * 100}%`,
                              "--i": i,
                              backgroundColor: `color-mix(in srgb, var(--gold) ${20 + k * 20}%, var(--muted))`,
                            } as CSSProperties
                          }
                        />
                      ) : null,
                    )}
                  </span>
                  <span className="w-10 text-right text-[14px] font-bold tabular-nums">
                    {formatGpa(q.average)}
                  </span>
                </div>
              </li>
            );
          })}
        </ol>
      </SectionCard>

      <SectionCard
        title="Komentar mahasiswa"
        icon={RiChat3Line}
        description="Ditampilkan acak dan tanpa identitas."
      >
        {summary.comments.length === 0 ? (
          <p className="text-[14px] text-muted-foreground">Belum ada komentar tertulis.</p>
        ) : (
          <ul className="space-y-3">
            {summary.comments.map((c, i) => (
              <li key={i} className="rounded-2xl bg-surface-muted px-4 py-3 text-[14px] leading-relaxed">
                “{c}”
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </InView>
  );
}
