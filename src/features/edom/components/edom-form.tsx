"use client";

import { RiShieldUserLine } from "@remixicon/react";
import { cn } from "cn";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

import { submitEdomAction } from "../actions";
import { LIKERT } from "../constants";
import { missingQuestions } from "../schemas";

type Question = { id: number; position: number; category: string; text: string };

/**
 * Formulir EDOM: tiap pernyataan = fieldset radio 1–5 (aksesibel dengan keyboard), dikelompokkan
 * per kompetensi. Butir yang terlewat disorot dan difokuskan saat kirim.
 */
export function EdomForm({ classId, questions }: { classId: string; questions: Question[] }) {
  const router = useRouter();
  const [scores, setScores] = useState<Record<string, number>>({});
  const [comment, setComment] = useState("");
  const [missing, setMissing] = useState<number[]>([]);
  const [pending, startTransition] = useTransition();
  const groups = [...new Set(questions.map((q) => q.category))];
  const answered =
    questions.length -
    missingQuestions(
      questions.map((q) => q.id),
      scores,
    ).length;

  function submit() {
    const miss = missingQuestions(
      questions.map((q) => q.id),
      scores,
    );
    setMissing(miss);
    if (miss.length) {
      toast.error(`Masih ada ${miss.length} pernyataan yang belum dinilai`);
      const first = document.getElementById(`edom-q-${miss[0]}`);
      first?.scrollIntoView({ behavior: "smooth", block: "center" });
      first?.querySelector<HTMLInputElement>("input")?.focus({ preventScroll: true });
      return;
    }
    startTransition(async () => {
      const r = await submitEdomAction({ classId, scores, comment: comment || undefined });
      if (!r.ok) return void toast.error(r.error);
      toast.success("Terima kasih, evaluasi Anda terkirim secara anonim");
      router.push("/mahasiswa/edom");
    });
  }

  return (
    <form
      noValidate
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <p className="flex items-start gap-2.5 rounded-2xl bg-info-soft px-4 py-3 text-[13px] text-info">
        <RiShieldUserLine size={18} className="mt-px shrink-0" aria-hidden />
        Jawaban bersifat anonim. Dosen hanya melihat rata-rata dan komentar tanpa nama, dan baru setelah cukup
        banyak mahasiswa mengisi.
      </p>

      {groups.map((g) => (
        <section key={g} aria-labelledby={`edom-g-${g}`} className="space-y-3">
          <h2
            id={`edom-g-${g}`}
            className="text-[13px] font-semibold tracking-wide text-muted-foreground uppercase"
          >
            Kompetensi {g}
          </h2>
          {questions
            .filter((q) => q.category === g)
            .map((q) => {
              const isMissing = missing.includes(q.id) && !scores[String(q.id)];
              return (
                <fieldset
                  key={q.id}
                  id={`edom-q-${q.id}`}
                  aria-invalid={isMissing || undefined}
                  className={cn(
                    "rounded-2xl border bg-card p-4 shadow-card md:p-5",
                    isMissing ? "border-destructive" : "border-border",
                  )}
                >
                  <legend className="sr-only">
                    Pernyataan {q.position}: {q.text}
                  </legend>
                  <p aria-hidden className="text-[15px] leading-snug font-medium">
                    <span className="mr-1.5 text-muted-foreground tabular-nums">{q.position}.</span>
                    {q.text}
                  </p>
                  <div className="mt-3.5 grid grid-cols-5 gap-1.5 sm:gap-2">
                    {LIKERT.map((l) => {
                      const checked = scores[String(q.id)] === l.value;
                      return (
                        <label
                          key={l.value}
                          className={cn(
                            "flex cursor-pointer flex-col items-center gap-1 rounded-xl border px-1 py-2.5 text-center transition-colors has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-ring/25",
                            checked
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-surface hover:bg-accent",
                          )}
                        >
                          <input
                            type="radio"
                            name={`q-${q.id}`}
                            value={l.value}
                            checked={checked}
                            onChange={() => setScores((s) => ({ ...s, [String(q.id)]: l.value }))}
                            className="sr-only"
                          />
                          <span className="text-[16px] font-bold tabular-nums">{l.value}</span>
                          <span
                            className={cn(
                              "hidden text-[11px] leading-tight sm:block",
                              checked ? "text-primary-foreground/85" : "text-muted-foreground",
                            )}
                          >
                            {l.label}
                          </span>
                          <span className="sr-only sm:hidden">{l.label}</span>
                        </label>
                      );
                    })}
                  </div>
                  {isMissing && (
                    <p className="mt-2 text-[12px] text-destructive">Pilih salah satu nilai 1–5.</p>
                  )}
                </fieldset>
              );
            })}
        </section>
      ))}

      <div className="space-y-2">
        <label htmlFor="edom-comment" className="text-[14px] font-semibold">
          Saran untuk dosen (opsional)
        </label>
        <Textarea
          id="edom-comment"
          rows={4}
          maxLength={1000}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Apa yang sudah baik dan apa yang bisa ditingkatkan? Hindari menyebut identitas diri."
        />
        <p className="text-right text-[12px] text-muted-foreground tabular-nums">{comment.length}/1.000</p>
      </div>

      <div className="sticky bottom-[calc(max(env(safe-area-inset-bottom),12px)+86px)] z-10 flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface/95 p-3 pl-5 shadow-elevated backdrop-blur md:bottom-4">
        <p className="text-[13px] text-muted-foreground tabular-nums">
          {answered}/{questions.length} dinilai
        </p>
        <Button type="submit" loading={pending}>
          Kirim evaluasi
        </Button>
      </div>
    </form>
  );
}
