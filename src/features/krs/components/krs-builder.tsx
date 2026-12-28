"use client";

import {
  RiAddLine,
  RiCheckLine,
  RiCloseLine,
  RiErrorWarningLine,
  RiMapPin2Line,
  RiSearchLine,
  RiSendPlaneLine,
  RiTimeLine,
  RiUser3Line,
} from "@remixicon/react";
import { cn } from "cn";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/shared/empty-state";
import { ScheduleTimeline } from "@/components/shared/schedule-timeline";
import { StatusBadge } from "@/components/shared/status-badge";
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
import { Input } from "@/components/ui/input";
import { formatClock } from "@/lib/format";
import { courseToneMap } from "@/lib/course-colors";
import { spring } from "@/lib/motion";
import { dayLabel } from "@/lib/schedule";
import type { Enums } from "@/types/database.types";

import { addKrsItemAction, removeKrsItemAction, submitKrsAction } from "../actions";
import type { OfferedClass } from "../queries";
import {
  checkCreditLimit,
  clashingClassIds,
  detectScheduleClash,
  slotsOverlap,
  type KrsSlot,
} from "../utils";

type Props = {
  krs: {
    id: string;
    status: Enums<"krs_status">;
    reviewNote: string | null;
    selectedIds: string[];
  };
  offered: OfferedClass[];
  maxCredits: number;
  editable: boolean;
  currentSemester: number | null;
};

const toSlot = (c: OfferedClass): KrsSlot => ({
  classId: c.id,
  courseId: c.course.id,
  courseName: c.course.name,
  credits: c.course.credits,
  day: c.day,
  startTime: c.startTime,
  endTime: c.endTime,
});

export function KrsBuilder({ krs, offered, maxCredits, editable, currentSemester }: Props) {
  const [pending, startTransition] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [serverErrors, setServerErrors] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [semester, setSemester] = useState<number | "all">(
    currentSemester && offered.some((c) => c.course.semester === currentSemester) ? currentSemester : "all",
  );

  const [selectedIds, setOptimistic] = useOptimistic(
    krs.selectedIds,
    (ids: string[], action: { type: "add" | "remove"; id: string }) =>
      action.type === "add" ? [...ids, action.id] : ids.filter((i) => i !== action.id),
  );

  const byId = useMemo(() => new Map(offered.map((c) => [c.id, c])), [offered]);
  const selected = selectedIds.map((id) => byId.get(id)).filter((c): c is OfferedClass => Boolean(c));
  const slots = selected.map(toSlot);
  const clashes = detectScheduleClash(slots);
  const clashIds = clashingClassIds(clashes);
  const credits = checkCreditLimit(slots, maxCredits);
  const toneOf = courseToneMap(selected.map((c) => c.course.code));
  const semesters = [
    ...new Set(offered.map((c) => c.course.semester).filter((s): s is number => s != null)),
  ].sort();

  const q = query.trim().toLowerCase();
  const visible = offered.filter(
    (c) =>
      (semester === "all" || c.course.semester === semester) &&
      (!q ||
        c.course.name.toLowerCase().includes(q) ||
        c.course.code.toLowerCase().includes(q) ||
        (c.lecturer ?? "").toLowerCase().includes(q)),
  );

  /** Satu mutasi sekaligus: tombol dikunci selama `pending` agar update optimistic tidak saling menimpa. */
  function toggle(c: OfferedClass) {
    const isSelected = selectedIds.includes(c.id);
    setServerErrors([]);
    setBusyId(c.id);
    startTransition(async () => {
      setOptimistic({ type: isSelected ? "remove" : "add", id: c.id });
      const action = isSelected ? removeKrsItemAction : addKrsItemAction;
      const res = await action({ krsId: krs.id, classId: c.id });
      setBusyId(null);
      if (!res.ok) toast.error(res.error);
    });
  }

  function submit() {
    startTransition(async () => {
      const res = await submitKrsAction({ krsId: krs.id });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      if (!res.data.ok) {
        setServerErrors(res.data.errors);
        toast.error("KRS belum valid — periksa daftar masalah");
        return;
      }
      toast.success("KRS diajukan ke dosen wali");
    });
  }

  const blocked = clashes.length > 0 || credits.exceeded || selected.length === 0;

  const summary = (
    <div className="space-y-5">
      <div>
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="mb-1 text-[13px] text-muted-foreground">Total SKS</p>
            <p className="font-display text-[36px] leading-none font-semibold tracking-[-0.03em] tabular">
              {credits.total}
              <span className="text-[18px] font-semibold text-muted-foreground"> / {credits.max}</span>
            </p>
          </div>
          <StatusBadge kind="krs" status={krs.status} />
        </div>
        <div
          role="meter"
          aria-valuemin={0}
          aria-valuemax={credits.max}
          aria-valuenow={credits.total}
          aria-label={`${credits.total} dari ${credits.max} SKS`}
          className="mt-3 flex h-2.5 gap-[3px] overflow-hidden rounded-[4px] bg-border"
        >
          {credits.exceeded ? (
            <span className="h-full w-full bg-destructive" />
          ) : (
            selected.map((c) => (
              <span
                key={c.id}
                className={cn("h-full", toneOf(c.course.code).dot)}
                style={{ width: `${(c.course.credits / credits.max) * 100}%` }}
              />
            ))
          )}
        </div>
        <p
          className={cn("mt-2 text-[13px]", credits.exceeded ? "text-destructive" : "text-muted-foreground")}
        >
          {credits.exceeded
            ? `Melebihi batas ${-credits.remaining} SKS`
            : `Sisa ${credits.remaining} SKS dari batas IPS semester lalu`}
        </p>
      </div>

      {krs.status === "rejected" && krs.reviewNote && (
        <div className="rounded-2xl bg-danger-soft p-4 text-[13px] text-destructive" role="status">
          <p className="font-semibold">Catatan dosen wali</p>
          <p className="mt-1">{krs.reviewNote}</p>
        </div>
      )}

      {(clashes.length > 0 || serverErrors.length > 0) && (
        <ul className="space-y-1.5 text-[13px] text-destructive" aria-live="polite">
          {clashes.map((p) => (
            <li key={`${p.a.classId}-${p.b.classId}`} className="flex gap-2">
              <RiErrorWarningLine size={16} aria-hidden className="mt-0.5 shrink-0" />
              {p.kind === "duplicate"
                ? `${p.a.courseName} dipilih di dua kelas`
                : `Bentrok ${dayLabel[p.a.day]}: ${p.a.courseName} & ${p.b.courseName}`}
            </li>
          ))}
          {serverErrors.map((e) => (
            <li key={e} className="flex gap-2">
              <RiErrorWarningLine size={16} aria-hidden className="mt-0.5 shrink-0" />
              {e}
            </li>
          ))}
        </ul>
      )}

      {selected.length > 0 ? (
        <ul className="space-y-1.5 pt-1.5">
          <AnimatePresence initial={false}>
            {selected.map((c) => (
              <motion.li
                key={c.id}
                layout
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={spring.smooth}
                className={cn(
                  "flex items-center gap-3 rounded-xl border px-3 py-[11px]",
                  clashIds.has(c.id) ? "border-destructive/30 bg-danger-soft" : "border-border bg-card",
                )}
              >
                <span
                  aria-hidden
                  className={cn("w-1 self-stretch rounded-full", toneOf(c.course.code).dot)}
                />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="text-[14px] leading-snug font-semibold">{c.course.name}</p>
                  <p className="text-[12px] text-muted-foreground tabular">
                    {c.course.code} · {c.className} · {dayLabel[c.day]} {formatClock(c.startTime)}
                  </p>
                </div>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-[9px] py-[3px] text-[11px] font-bold tabular",
                    toneOf(c.course.code).soft,
                  )}
                >
                  {c.course.credits} SKS
                </span>
                {editable && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Hapus ${c.course.name}`}
                    disabled={pending}
                    onClick={() => toggle(c)}
                  >
                    <RiCloseLine aria-hidden />
                  </Button>
                )}
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      ) : (
        <p className="text-[13px] text-muted-foreground">Belum ada kelas dipilih.</p>
      )}

      {editable && (
        <SubmitButton
          disabled={blocked || pending}
          pending={pending && busyId === null}
          onConfirm={submit}
          credits={credits.total}
        />
      )}
    </div>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <section aria-label="Kelas ditawarkan" className="min-w-0 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <RiSearchLine
              size={18}
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari mata kuliah, kode, atau dosen"
              aria-label="Cari kelas"
              className="pl-10"
            />
          </div>
          <div
            role="radiogroup"
            aria-label="Filter semester"
            className="flex flex-wrap gap-0.5 rounded-xl bg-surface-muted p-[3px]"
          >
            {(["all", ...semesters] as const).map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={semester === s}
                onClick={() => setSemester(s)}
                className={cn(
                  "h-[34px] rounded-lg px-3.5 text-[13px] font-medium transition-colors outline-none focus-visible:ring-4 focus-visible:ring-ring/20",
                  semester === s
                    ? "bg-surface text-foreground shadow-card"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {s === "all" ? "Semua" : `Smt ${s}`}
              </button>
            ))}
          </div>
        </div>

        {visible.length === 0 ? (
          <EmptyState
            icon={RiSearchLine}
            title="Tidak ada kelas yang cocok"
            description="Ubah kata kunci atau filter semester."
          />
        ) : (
          <ul className="grid gap-3 xl:grid-cols-2">
            {visible.map((c) => {
              const isSelected = selectedIds.includes(c.id);
              const full = c.enrolled >= c.capacity;
              const wouldClash =
                !isSelected && slots.some((s) => s.courseId === c.course.id || slotsOverlap(s, toSlot(c)));
              const tone = toneOf(c.course.code);
              const clashWith = wouldClash
                ? selected.find((s) => s.course.id === c.course.id || slotsOverlap(toSlot(s), toSlot(c)))
                : undefined;
              const quotaPct = c.capacity > 0 ? Math.min((c.enrolled / c.capacity) * 100, 100) : 0;
              return (
                <li
                  key={c.id}
                  className={cn(
                    "relative flex flex-col gap-3 overflow-hidden rounded-2xl border bg-card py-[18px] pr-[18px] pb-4 pl-[22px] transition-[border-color,box-shadow]",
                    isSelected
                      ? clashIds.has(c.id)
                        ? "border-destructive/40 shadow-card"
                        : "border-border shadow-card"
                      : "border-border-strong",
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "absolute inset-y-0 left-0 w-[5px]",
                      isSelected ? tone.dot : "bg-border-strong",
                    )}
                  />
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-[15px] leading-snug font-bold">{c.course.name}</p>
                      <p className="text-[13px] text-muted-foreground tabular">
                        {c.course.code} · Kelas {c.className}
                        {c.course.semester ? ` · Smt ${c.course.semester}` : ""}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-[12px] font-bold tabular",
                        isSelected ? cn(tone.soft, "text-foreground") : "bg-muted text-muted-foreground",
                      )}
                    >
                      {c.course.credits} SKS
                    </span>
                  </div>
                  <div className="grid gap-1.5 text-[13px] text-muted-foreground">
                    <span className="flex items-center gap-1.5 tabular">
                      <RiTimeLine
                        size={13}
                        aria-hidden
                        className={isSelected ? tone.text : "text-subtle-foreground"}
                      />
                      {dayLabel[c.day]}, {formatClock(c.startTime)}–{formatClock(c.endTime)}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <RiMapPin2Line
                        size={13}
                        aria-hidden
                        className={isSelected ? tone.text : "text-subtle-foreground"}
                      />
                      {c.room}
                    </span>
                    {c.lecturer && (
                      <span className="flex min-w-0 items-center gap-1.5">
                        <RiUser3Line
                          size={13}
                          aria-hidden
                          className={cn("shrink-0", isSelected ? tone.text : "text-subtle-foreground")}
                        />
                        <span className="truncate">{c.lecturer}</span>
                      </span>
                    )}
                  </div>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-border pt-3">
                    <span
                      className={cn(
                        "flex items-center gap-2 text-[12px] tabular",
                        full ? "text-destructive" : "text-muted-foreground",
                      )}
                    >
                      Kuota {c.enrolled}/{c.capacity}
                      {full && " · penuh"}
                      <span aria-hidden className="h-[5px] w-14 overflow-hidden rounded-full bg-border">
                        <span
                          className={cn(
                            "block h-full rounded-full",
                            isSelected ? tone.dot : "bg-border-strong",
                          )}
                          style={{ width: `${Math.max(quotaPct, 4)}%` }}
                        />
                      </span>
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {clashWith && editable && (
                        <span className="inline-flex h-[26px] items-center gap-1 rounded-full bg-brand-soft px-[11px] text-[12px] font-semibold text-brand">
                          <RiErrorWarningLine size={13} aria-hidden />
                          {clashWith.course.id === c.course.id
                            ? "Sudah dipilih di kelas lain"
                            : `Bentrok dengan ${clashWith.course.name}`}
                        </span>
                      )}
                      {editable ? (
                        <Button
                          size="sm"
                          variant={isSelected ? "default" : "outline"}
                          className="h-[30px] rounded-full px-3"
                          disabled={(!isSelected && full) || pending}
                          loading={pending && busyId === c.id}
                          onClick={() => toggle(c)}
                          aria-label={`${isSelected ? "Batalkan" : "Ambil"} ${c.course.name} kelas ${c.className}`}
                        >
                          {isSelected ? <RiCheckLine aria-hidden /> : <RiAddLine aria-hidden />}
                          {isSelected ? "Dipilih" : "Ambil"}
                        </Button>
                      ) : (
                        isSelected && (
                          <span className="inline-flex h-[26px] items-center gap-1 rounded-full border border-primary-border bg-primary px-[11px] text-[12px] font-semibold text-primary-foreground shadow-[0_4px_12px_color-mix(in_srgb,var(--primary)_20%,transparent)]">
                            <RiCheckLine size={14} aria-hidden />
                            Diambil
                          </span>
                        )
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {selected.length > 0 && (
          <section
            aria-label="Jadwal mingguan"
            className="rounded-3xl border border-border bg-card p-5 shadow-card"
          >
            <h2 className="mb-3 font-display text-[16px] font-semibold">Jadwal Mingguan</h2>
            <ScheduleTimeline
              items={selected.map((c) => ({
                id: c.id,
                title: c.course.name,
                subtitle: c.room,
                day: c.day,
                startTime: c.startTime,
                endTime: c.endTime,
                conflict: clashIds.has(c.id),
                tone: toneOf(c.course.code),
              }))}
            />
          </section>
        )}
      </section>

      {/* Ringkasan: sticky di desktop */}
      <aside aria-label="Ringkasan KRS" className="hidden lg:block">
        <div className="sticky top-24 rounded-3xl border border-border bg-card p-6 shadow-card">
          {summary}
        </div>
      </aside>

      {/* Ringkasan di mobile/tablet (di atas daftar terasa sesak → di bawah + bottom bar) */}
      <aside
        aria-label="Ringkasan KRS"
        className="rounded-3xl border border-border bg-card p-5 shadow-card lg:hidden"
      >
        {summary}
      </aside>
      {editable && (
        <div className="fixed inset-x-3 bottom-[calc(max(env(safe-area-inset-bottom),12px)+76px)] z-30 flex items-center justify-between gap-3 rounded-full glass py-2 pr-2 pl-5 shadow-elevated lg:hidden">
          <span className={cn("text-[14px] font-semibold tabular", credits.exceeded && "text-destructive")}>
            {credits.total}/{credits.max} SKS
            {clashes.length > 0 && <span className="ml-2 text-destructive">· {clashes.length} bentrok</span>}
          </span>
          <SubmitButton
            compact
            disabled={blocked || pending}
            pending={pending && busyId === null}
            onConfirm={submit}
            credits={credits.total}
          />
        </div>
      )}
    </div>
  );
}

function SubmitButton({
  disabled,
  pending,
  onConfirm,
  credits,
  compact = false,
}: {
  disabled: boolean;
  pending: boolean;
  onConfirm: () => void;
  credits: number;
  compact?: boolean;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          size={compact ? "sm" : "lg"}
          className={cn(!compact && "w-full")}
          disabled={disabled}
          loading={pending}
        >
          <RiSendPlaneLine aria-hidden />
          Ajukan KRS
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Ajukan KRS ke dosen wali?</AlertDialogTitle>
          <AlertDialogDescription>
            {credits} SKS akan dikirim untuk ditinjau. Selama menunggu persetujuan, KRS tidak dapat diubah.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Batal</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>Ajukan</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
