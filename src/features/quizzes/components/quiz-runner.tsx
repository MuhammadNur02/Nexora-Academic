"use client";

import {
  RiArrowLeftLine,
  RiArrowRightLine,
  RiCheckboxCircleFill,
  RiCloudLine,
  RiCloudOffLine,
  RiEyeLine,
  RiFlag2Fill,
  RiFlag2Line,
  RiLoader4Line,
  RiSendPlaneLine,
  RiTimerLine,
} from "@remixicon/react";
import { cn } from "cn";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { formatTime } from "@/lib/format";

import { recordQuizFocusLostAction, saveQuizAnswerAction, submitQuizAttemptAction } from "../actions";
import type { RunnerQuestion } from "../queries";
import { type DraftAnswer, formatCountdown, isAnswered, OPTION_KEYS, questionKindLabel } from "../rules";

type Props = {
  attemptId: string;
  deadlineAt: string;
  initialNowMs: number;
  title: string;
  subtitle: string;
  questions: RunnerQuestion[];
  initialAnswers: { question_id: string; choice: number | null; essay: string | null }[];
  initialFocusLost: number;
};

type SaveState = "idle" | "saving" | "saved" | "error";

const ESSAY_DEBOUNCE_MS = 900;

export function QuizRunner({
  attemptId,
  deadlineAt,
  initialNowMs,
  title,
  subtitle,
  questions,
  initialAnswers,
  initialFocusLost,
}: Props) {
  const router = useRouter();
  const deadlineMs = Date.parse(deadlineAt);
  const [now, setNow] = useState(initialNowMs);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, DraftAnswer>>(() =>
    Object.fromEntries(initialAnswers.map((a) => [a.question_id, { choice: a.choice, essay: a.essay }])),
  );
  const [flagged, setFlagged] = useState<Set<string>>(() => new Set());
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, startSubmit] = useTransition();

  const queue = useRef<Promise<void>>(Promise.resolve());
  const essayTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const autoSubmitted = useRef(false);
  const answersRef = useRef(answers);
  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);
  const flagKey = `nexora-quiz-flags:${attemptId}`;
  const [focusLost, setFocusLost] = useState(initialFocusLost);

  // ---------------------------------------------------------------- pemantauan pindah tab (dicatat ke server)
  useEffect(() => {
    let last = 0;
    const onHidden = () => {
      if (document.visibilityState !== "hidden" || autoSubmitted.current) return;
      const t = Date.now();
      if (t - last < 3000) return; // satu kepergian = satu catatan
      last = t;
      setFocusLost((n) => n + 1);
      void recordQuizFocusLostAction({ attemptId });
    };
    document.addEventListener("visibilitychange", onHidden);
    return () => document.removeEventListener("visibilitychange", onHidden);
  }, [attemptId]);

  const q = questions[index];
  const remaining = deadlineMs - now;
  const answeredCount = useMemo(
    () => questions.filter((x) => isAnswered(x.kind, answers[x.id])).length,
    [questions, answers],
  );

  // ---------------------------------------------------------------- jam & penanda ragu (localStorage)
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(flagKey);
      if (raw) {
        const ids = JSON.parse(raw) as unknown;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- hidrasi sekali dari localStorage
        if (Array.isArray(ids)) setFlagged(new Set(ids.filter((x): x is string => typeof x === "string")));
      }
    } catch {
      /* localStorage tidak tersedia: penanda ragu hanya di memori */
    }
  }, [flagKey]);

  const toggleFlag = (id: string) =>
    setFlagged((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        window.localStorage.setItem(flagKey, JSON.stringify([...next]));
      } catch {
        /* abaikan */
      }
      return next;
    });

  // ---------------------------------------------------------------- simpan berurutan (jawaban terakhir menang)
  const persist = useCallback(
    (questionId: string, draft: DraftAnswer) => {
      setSaveState("saving");
      queue.current = queue.current.then(async () => {
        const r = await saveQuizAnswerAction({
          attemptId,
          questionId,
          choice: draft.choice,
          essay: draft.essay,
        });
        if (r.ok) {
          setSaveState("saved");
          setSavedAt(r.data.savedAt);
        } else {
          setSaveState("error");
          toast.error(r.error);
        }
      });
      return queue.current;
    },
    [attemptId],
  );

  const flushEssays = useCallback(async () => {
    for (const [qid, t] of essayTimers.current) {
      clearTimeout(t);
      essayTimers.current.delete(qid);
      const draft = answersRef.current[qid];
      if (draft) void persist(qid, draft);
    }
    await queue.current;
  }, [persist]);

  const choose = (question: RunnerQuestion, choice: number) => {
    const draft = { choice, essay: null };
    setAnswers((cur) => ({ ...cur, [question.id]: draft }));
    void persist(question.id, draft);
  };

  const writeEssay = (questionId: string, essay: string) => {
    const draft = { choice: null, essay };
    setAnswers((cur) => ({ ...cur, [questionId]: draft }));
    const prev = essayTimers.current.get(questionId);
    if (prev) clearTimeout(prev);
    essayTimers.current.set(
      questionId,
      setTimeout(() => {
        essayTimers.current.delete(questionId);
        void persist(questionId, draft);
      }, ESSAY_DEBOUNCE_MS),
    );
  };

  // ---------------------------------------------------------------- kumpulkan
  const submit = useCallback(
    (reason: "manual" | "timeout") =>
      startSubmit(async () => {
        await flushEssays();
        const r = await submitQuizAttemptAction({ attemptId });
        if (!r.ok) {
          toast.error(r.error);
          return;
        }
        try {
          window.localStorage.removeItem(flagKey);
        } catch {
          /* abaikan */
        }
        setConfirmOpen(false);
        toast.success(
          reason === "timeout" ? "Waktu habis — jawaban dikumpulkan otomatis" : "Jawaban dikumpulkan",
        );
        router.refresh();
      }),
    [attemptId, flagKey, flushEssays, router],
  );

  useEffect(() => {
    if (remaining <= 0 && !autoSubmitted.current) {
      autoSubmitted.current = true;
      submit("timeout");
    }
  }, [remaining, submit]);

  // ---------------------------------------------------------------- pintasan keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "TEXTAREA" || el.tagName === "INPUT" || el.isContentEditable)) return;
      if (e.altKey || e.ctrlKey || e.metaKey || confirmOpen) return;
      if (e.key === "ArrowRight") setIndex((i) => Math.min(questions.length - 1, i + 1));
      else if (e.key === "ArrowLeft") setIndex((i) => Math.max(0, i - 1));
      else if (q && q.kind !== "essay" && /^[1-6]$/.test(e.key)) {
        const n = Number(e.key) - 1;
        if (n < q.options.length) choose(q, n);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!q) return null;
  const current = answers[q.id];
  const lowTime = remaining < 5 * 60_000;
  const unanswered = questions.length - answeredCount;

  return (
    <div className="space-y-5">
      {/* Bar ujian */}
      <div className="sticky top-20 z-20 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-3xl bg-sidebar px-5 py-4 text-sidebar-foreground shadow-card md:px-6">
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-[17px] font-semibold">{title}</p>
          <p className="truncate text-[12px] text-sidebar-foreground/70">{subtitle}</p>
        </div>
        <p
          className="flex items-center gap-1.5 text-[13px] text-sidebar-foreground/80"
          role="status"
          aria-live="polite"
        >
          {saveState === "saving" && <RiLoader4Line size={16} aria-hidden className="animate-spin" />}
          {saveState === "error" && <RiCloudOffLine size={16} aria-hidden className="text-gold" />}
          {(saveState === "saved" || saveState === "idle") && <RiCloudLine size={16} aria-hidden />}
          {saveState === "saving"
            ? "Menyimpan…"
            : saveState === "error"
              ? "Gagal menyimpan — coba lagi"
              : savedAt
                ? `Tersimpan otomatis · ${formatTime(savedAt)}`
                : "Jawaban tersimpan otomatis"}
        </p>
        <div
          className={cn(
            "flex items-center gap-2 rounded-2xl border px-4 py-2 tabular-nums",
            lowTime ? "border-gold bg-gold text-gold-foreground" : "border-sidebar-border bg-sidebar-accent",
          )}
          aria-label={`Sisa waktu ${formatCountdown(remaining)}`}
        >
          <RiTimerLine size={18} aria-hidden />
          <span className="text-[19px] font-bold tracking-wide">{formatCountdown(remaining)}</span>
        </div>
      </div>

      <p
        className={cn(
          "flex items-center gap-2 rounded-2xl px-4 py-2.5 text-[13px]",
          focusLost > 0 ? "bg-warning-soft text-warning" : "bg-surface-muted text-muted-foreground",
        )}
      >
        <RiEyeLine size={16} aria-hidden className="shrink-0" />
        {focusLost > 0
          ? `Anda tercatat ${focusLost} kali meninggalkan halaman kuis. Catatan ini terlihat oleh dosen.`
          : "Tetap di halaman ini selama mengerjakan. Perpindahan tab atau jendela dicatat dan terlihat oleh dosen."}
      </p>

      <div className="grid gap-5 lg:grid-cols-[1fr_320px] lg:items-start">
        {/* Soal */}
        <section
          aria-labelledby="quiz-q-title"
          className="space-y-6 rounded-3xl border border-border bg-card p-5 shadow-card md:p-8"
        >
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-[13px]">
              <span className="rounded-full bg-brand-soft px-3 py-1 font-semibold text-brand">
                Soal {index + 1} dari {questions.length}
              </span>
              <span className="text-muted-foreground">
                {questionKindLabel[q.kind]} · {q.points.toLocaleString("id-ID")} poin
              </span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-pressed={flagged.has(q.id)}
              onClick={() => toggleFlag(q.id)}
              className={cn(flagged.has(q.id) && "border-warning bg-warning-soft text-warning")}
            >
              {flagged.has(q.id) ? <RiFlag2Fill aria-hidden /> : <RiFlag2Line aria-hidden />}
              {flagged.has(q.id) ? "Ditandai ragu" : "Tandai ragu"}
            </Button>
          </header>

          <h2
            id="quiz-q-title"
            className="text-[19px] leading-relaxed font-semibold whitespace-pre-wrap md:text-[21px]"
          >
            {q.prompt}
          </h2>

          {q.kind === "essay" ? (
            <div className="space-y-2">
              <label htmlFor={`essay-${q.id}`} className="text-[13px] font-medium text-muted-foreground">
                Jawaban esai
              </label>
              <Textarea
                id={`essay-${q.id}`}
                rows={10}
                maxLength={10_000}
                value={current?.essay ?? ""}
                onChange={(e) => writeEssay(q.id, e.target.value)}
                onBlur={() => void flushEssays()}
                placeholder="Tulis jawaban Anda di sini…"
              />
              <p className="text-right text-[12px] text-muted-foreground tabular-nums">
                {(current?.essay ?? "").length.toLocaleString("id-ID")} / 10.000
              </p>
            </div>
          ) : (
            <div role="radiogroup" aria-labelledby="quiz-q-title" className="space-y-3">
              {q.options.map((opt, i) => {
                const on = current?.choice === i;
                return (
                  <button
                    key={i}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => choose(q, i)}
                    className={cn(
                      "flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-[background-color,border-color,transform] outline-none focus-visible:ring-4 focus-visible:ring-ring/20 active:scale-[0.99] motion-reduce:transition-none",
                      on ? "border-brand bg-brand-soft" : "border-border hover:bg-surface-muted",
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-xl text-[14px] font-bold",
                        on ? "bg-brand text-primary-foreground" : "bg-surface-muted text-muted-foreground",
                      )}
                    >
                      {OPTION_KEYS[i]}
                    </span>
                    <span className={cn("flex-1 text-[15px]", on && "font-semibold")}>{opt}</span>
                    {on && <RiCheckboxCircleFill size={20} aria-hidden className="text-brand" />}
                  </button>
                );
              })}
            </div>
          )}

          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
            <Button
              type="button"
              variant="outline"
              disabled={index === 0}
              onClick={() => setIndex((i) => i - 1)}
            >
              <RiArrowLeftLine aria-hidden />
              Sebelumnya
            </Button>
            <p className="hidden text-[12px] text-muted-foreground md:block">
              Pintasan: ← → pindah soal, 1–{Math.max(2, q.options.length)} pilih jawaban
            </p>
            <Button
              type="button"
              disabled={index === questions.length - 1}
              onClick={() => setIndex((i) => i + 1)}
            >
              Berikutnya
              <RiArrowRightLine aria-hidden />
            </Button>
          </footer>
        </section>

        {/* Navigator */}
        <aside
          aria-label="Navigasi soal"
          className="space-y-5 rounded-3xl border border-border bg-card p-5 shadow-card lg:sticky lg:top-44"
        >
          <div className="space-y-2">
            <p className="flex justify-between text-[13px]">
              <span className="text-muted-foreground">Terjawab</span>
              <span className="font-semibold tabular-nums">
                {answeredCount} / {questions.length}
              </span>
            </p>
            <Progress
              value={(answeredCount / questions.length) * 100}
              aria-label="Progres menjawab"
              className="h-2"
            />
          </div>
          <ol className="grid grid-cols-5 gap-2">
            {questions.map((x, i) => {
              const done = isAnswered(x.kind, answers[x.id]);
              const flag = flagged.has(x.id);
              const cur = i === index;
              return (
                <li key={x.id}>
                  <button
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-current={cur ? "step" : undefined}
                    aria-label={`Soal ${i + 1}${done ? ", terjawab" : ", belum dijawab"}${flag ? ", ditandai ragu" : ""}`}
                    className={cn(
                      "flex h-11 w-full items-center justify-center rounded-xl text-[14px] font-bold tabular-nums transition-colors outline-none focus-visible:ring-4 focus-visible:ring-ring/20",
                      flag
                        ? "bg-warning-soft text-warning ring-1 ring-warning/40"
                        : done
                          ? "bg-sidebar text-sidebar-foreground"
                          : "bg-surface-muted text-muted-foreground hover:text-foreground",
                      cur && "ring-2 ring-brand",
                    )}
                  >
                    {i + 1}
                  </button>
                </li>
              );
            })}
          </ol>
          <ul className="space-y-1.5 text-[12px] text-muted-foreground">
            <li className="flex items-center gap-2">
              <span aria-hidden className="size-3 rounded bg-sidebar" /> Sudah dijawab
            </li>
            <li className="flex items-center gap-2">
              <span aria-hidden className="size-3 rounded bg-warning-soft ring-1 ring-warning/40" /> Ditandai
              ragu
            </li>
            <li className="flex items-center gap-2">
              <span aria-hidden className="size-3 rounded bg-surface-muted" /> Belum dijawab
            </li>
          </ul>

          <AlertDialog open={confirmOpen} onOpenChange={(o) => !submitting && setConfirmOpen(o)}>
            <AlertDialogTrigger asChild>
              <Button type="button" className="w-full" size="lg" loading={submitting}>
                <RiSendPlaneLine aria-hidden />
                Kumpulkan jawaban
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Kumpulkan jawaban sekarang?</AlertDialogTitle>
                <AlertDialogDescription>
                  {unanswered > 0
                    ? `Masih ada ${unanswered} soal yang belum dijawab.`
                    : "Semua soal sudah dijawab."}
                  {flagged.size > 0 && ` ${flagged.size} soal ditandai ragu.`} Setelah dikumpulkan, jawaban
                  tidak dapat diubah.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={submitting}>Periksa lagi</AlertDialogCancel>
                <AlertDialogAction
                  disabled={submitting}
                  onClick={(e) => {
                    e.preventDefault();
                    submit("manual");
                  }}
                >
                  {submitting ? "Mengumpulkan…" : "Ya, kumpulkan"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <p className="text-center text-[12px] text-muted-foreground">
            Jawaban dikumpulkan otomatis saat waktu habis.
          </p>
        </aside>
      </div>
    </div>
  );
}
