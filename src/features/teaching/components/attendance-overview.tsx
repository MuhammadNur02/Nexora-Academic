"use client";

import { RiDownload2Line, RiPlayCircleLine, RiQrCodeLine } from "@remixicon/react";
import { cn } from "cn";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { MEETINGS } from "@/features/courses/constants";
import { downloadCsv, toCsv } from "@/lib/csv";
import { formatDateTime } from "@/lib/format";
import { type DayOfWeek, nextSessionLabel } from "@/lib/schedule";
import type { SyllabusItem } from "@/lib/syllabus";

import { openAttendanceSessionAction } from "../attendance-actions";
import type { AttendanceOverview as Overview } from "../attendance-queries";
import {
  ATTENDANCE_STATUSES,
  nextMeeting,
  sessionPhase,
  STATUS_SHORT,
  type AttendanceStatus,
} from "../attendance-rules";

const STATUS_CELL: Record<AttendanceStatus, string> = {
  hadir: "bg-success-soft text-success",
  izin: "bg-info-soft text-info",
  sakit: "bg-course-4/12 text-course-4",
  alpha: "bg-danger-soft text-destructive",
};

type Props = {
  classId: string;
  data: Overview;
  syllabus: SyllabusItem[];
  nowMs: number;
  fileName: string;
  /** Jadwal kelas mingguan — untuk label waktu pertemuan berikutnya ("Senin depan · 07.30"). */
  schedule: { day: DayOfWeek; startTime: string; endTime: string };
};

/** FR-KAB — daftar pertemuan, buka sesi, matriks kehadiran + ekspor CSV. */
export function AttendanceOverview({ classId, data, syllabus, nowMs, fileName, schedule }: Props) {
  const [openFor, setOpenFor] = useState<number | null>(null);
  const byMeeting = new Map(data.sessions.map((s) => [s.meeting, s]));
  const live = data.sessions.find(
    (s) => sessionPhase({ expires_at: s.expiresAt, closed_at: s.closedAt }, nowMs) !== "closed",
  );
  const topic = new Map(syllabus.map((s) => [s.meeting, s.topic]));
  const upcoming = nextMeeting(data.sessions.map((s) => s.meeting));
  const closedCount = data.sessions.filter(
    (s) => sessionPhase({ expires_at: s.expiresAt, closed_at: s.closedAt }, nowMs) === "closed",
  ).length;

  return (
    <div className="space-y-6">
      {live && (
        <Link
          href={`/dosen/kelas/${classId}/absensi/${live.id}`}
          className="flex flex-wrap items-center gap-3 rounded-3xl bg-primary p-5 text-primary-foreground shadow-card outline-none focus-visible:ring-4 focus-visible:ring-ring/30"
        >
          <RiQrCodeLine size={28} aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">Sesi pertemuan {live.meeting} sedang berjalan</p>
            <p className="text-[13px] opacity-90">
              {live.counts.hadir} hadir dari {data.total} · berakhir {formatDateTime(live.expiresAt)}
            </p>
          </div>
          <span className="rounded-full bg-primary-foreground/15 px-4 py-2 text-[14px] font-medium">
            Tampilkan QR
          </span>
        </Link>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="font-display text-[20px] font-semibold">Pertemuan</h2>
          <span className="rounded-full bg-foreground/5 px-2.5 py-0.5 text-[12px] font-semibold text-muted-foreground tabular-nums">
            {closedCount}/{MEETINGS} selesai
          </span>
        </div>
        <Button className="rounded-full" onClick={() => setOpenFor(upcoming)}>
          <RiPlayCircleLine aria-hidden />
          Buka absensi
        </Button>
      </div>

      <ol className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: MEETINGS }, (_, i) => i + 1).map((m) => {
          const s = byMeeting.get(m);
          const phase = s ? sessionPhase({ expires_at: s.expiresAt, closed_at: s.closedAt }, nowMs) : null;
          const isNext = !s && m === upcoming;
          return (
            <li
              key={m}
              className={cn(
                "flex flex-col gap-2.5 rounded-2xl border bg-card p-[18px] shadow-card",
                isNext ? "border-gold" : s ? "border-border" : "border-border-strong",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[15px] font-bold">Pertemuan {m}</p>
                {phase === "open" && <Chip className="bg-brand-soft text-brand">Berjalan</Chip>}
                {phase === "expired" && <Chip className="bg-warning-soft text-warning">Waktu habis</Chip>}
                {phase === "closed" && <Chip className="bg-success-soft text-success">Selesai</Chip>}
                {isNext && <Chip className="bg-brand-soft text-brand">Berikutnya</Chip>}
                {!s && !isNext && <Chip className="bg-foreground/5 text-muted-foreground">Terjadwal</Chip>}
              </div>
              <p className="line-clamp-2 min-h-10 text-[14px] text-foreground/75">
                {s?.topic ?? topic.get(m) ?? "—"}
              </p>
              <MeetingPresence
                counts={s?.counts ?? null}
                total={data.total}
                pendingLabel={isNext ? nextSessionLabel(schedule, nowMs) : "belum dibuka"}
              />
              {s ? (
                <Button
                  asChild
                  size="sm"
                  variant="outline"
                  className="mt-1 h-[34px] rounded-full text-[13px] font-semibold"
                >
                  <Link href={`/dosen/kelas/${classId}/absensi/${s.id}`}>
                    {phase === "closed" ? "Rekap" : "Kelola sesi"}
                    <span className="sr-only"> pertemuan {m}</span>
                  </Link>
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  className={cn(
                    "mt-1 h-[34px] rounded-full text-[13px]",
                    isNext ? "font-semibold" : "font-medium text-muted-foreground",
                  )}
                  onClick={() => setOpenFor(m)}
                >
                  {isNext ? "Buka sesi" : "Buka"}
                  <span className="sr-only"> absensi pertemuan {m}</span>
                </Button>
              )}
            </li>
          );
        })}
      </ol>

      <Matrix data={data} fileName={fileName} />

      <OpenSessionDialog
        classId={classId}
        meeting={openFor}
        defaultTopic={openFor ? (byMeeting.get(openFor)?.topic ?? topic.get(openFor) ?? "") : ""}
        reopening={openFor !== null && byMeeting.has(openFor)}
        onClose={() => setOpenFor(null)}
      />
    </div>
  );
}

function Chip({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span className={cn("rounded-full px-2.5 py-[3px] text-[11px] font-bold whitespace-nowrap", className)}>
      {children}
    </span>
  );
}

const SEG: Record<AttendanceStatus, string> = {
  hadir: "bg-success",
  izin: "bg-info",
  sakit: "bg-course-4",
  alpha: "bg-destructive",
};
const STATUS_LABEL: Record<AttendanceStatus, string> = {
  hadir: "Hadir",
  izin: "Izin",
  sakit: "Sakit",
  alpha: "Alpa",
};
const CHIP: Record<Exclude<AttendanceStatus, "hadir">, string> = {
  izin: "bg-info-soft text-info",
  sakit: "bg-course-4/12 text-course-4",
  alpha: "bg-danger-soft text-destructive",
};

/** Jumlah hadir + chip status non-hadir + bar per peserta (urut hadir → alpa; sisanya belum tercatat). */
function MeetingPresence({
  counts,
  total,
  pendingLabel,
}: {
  counts: Record<AttendanceStatus, number> | null;
  total: number;
  /** Teks saat sesi belum dibuka: jadwal untuk pertemuan berikutnya, selain itu "belum dibuka". */
  pendingLabel: string;
}) {
  const cells = counts
    ? ATTENDANCE_STATUSES.flatMap((st) => Array.from({ length: counts[st] }, () => st))
    : [];
  const missing = Math.max(total - cells.length, 0);
  const others = counts ? (["izin", "sakit", "alpha"] as const).filter((st) => counts[st] > 0) : [];
  return (
    <div className="mt-auto space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-baseline gap-1">
          <span className={cn("text-[15px] font-bold tabular-nums", !counts && "text-muted-foreground")}>
            {counts ? counts.hadir : "–"}/{total}
          </span>
          <span className="text-[12px] text-muted-foreground">{counts ? "hadir" : pendingLabel}</span>
        </p>
        {counts && (
          <span className="flex gap-1">
            {counts.hadir === total && total > 0 ? (
              <Chip className="bg-success-soft text-success">Lengkap</Chip>
            ) : (
              others.map((st) => (
                <Chip key={st} className={CHIP[st]}>
                  <abbr title={STATUS_LABEL[st]} className="no-underline">
                    {STATUS_SHORT[st]}
                  </abbr>{" "}
                  {counts[st]}
                </Chip>
              ))
            )}
          </span>
        )}
      </div>
      {total > 0 && (
        <div className={cn("flex h-1.5", total > 30 ? "gap-px" : "gap-[3px]")} aria-hidden>
          {cells.map((st, i) => (
            <span key={i} className={cn("flex-1 rounded-full", SEG[st])} />
          ))}
          {Array.from({ length: missing }, (_, i) => (
            <span key={`m${i}`} className="flex-1 rounded-full bg-foreground/6" />
          ))}
        </div>
      )}
    </div>
  );
}

function Matrix({ data, fileName }: { data: Overview; fileName: string }) {
  const meetings = data.sessions.map((s) => s.meeting);
  if (data.students.length === 0 || meetings.length === 0) return null;
  return (
    <section aria-labelledby="matriks" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="matriks" className="font-display text-[20px] font-semibold">
          Matriks Kehadiran
        </h2>
        <Button
          variant="outline"
          size="sm"
          className="rounded-full"
          onClick={() =>
            downloadCsv(
              fileName,
              toCsv(
                ["NIM", "Nama", ...meetings.map((m) => `P${m}`), "Hadir", "Persentase (%)"],
                data.students.map((s) => {
                  const present = meetings.filter((m) => s.cells[m] && s.cells[m] !== "alpha").length;
                  return [
                    s.nim,
                    s.name,
                    ...meetings.map((m) => (s.cells[m] ? STATUS_SHORT[s.cells[m]] : "")),
                    present,
                    Math.round((present / meetings.length) * 100),
                  ];
                }),
              ),
            )
          }
        >
          <RiDownload2Line aria-hidden />
          Ekspor CSV
        </Button>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-card">
        <table className="w-full border-separate border-spacing-0 text-[13px]">
          <caption className="sr-only">Matriks kehadiran: H hadir, I izin, S sakit, A alpa</caption>
          <thead className="bg-surface-muted text-[12px] text-muted-foreground">
            <tr>
              <th
                scope="col"
                className="sticky left-0 z-10 border-b border-border bg-surface-muted px-4 py-3 text-left font-medium"
              >
                Mahasiswa
              </th>
              {meetings.map((m) => (
                <th
                  key={m}
                  scope="col"
                  className="border-b border-border px-1.5 py-3 text-center font-medium"
                >
                  P{m}
                </th>
              ))}
              <th scope="col" className="border-b border-border px-4 py-3 text-right font-bold text-brand">
                %
              </th>
            </tr>
          </thead>
          <tbody>
            {data.students.map((s) => {
              const present = meetings.filter((m) => s.cells[m] && s.cells[m] !== "alpha").length;
              const pct = Math.round((present / meetings.length) * 100);
              return (
                <tr key={s.studentId} className="group">
                  <th
                    scope="row"
                    className="sticky left-0 z-10 border-b border-border bg-card px-4 py-2 text-left font-medium group-last:border-0"
                  >
                    <span className="block max-w-56 truncate text-[13px]">{s.name}</span>
                    <span className="font-mono text-[11px] font-normal text-muted-foreground">{s.nim}</span>
                  </th>
                  {meetings.map((m) => {
                    const st = s.cells[m];
                    return (
                      <td
                        key={m}
                        className="border-b border-border px-1.5 py-2 text-center group-last:border-0"
                      >
                        <span
                          className={cn(
                            "inline-flex size-[26px] items-center justify-center rounded-full text-[11px] font-bold",
                            st ? STATUS_CELL[st] : "text-muted-foreground",
                          )}
                          title={st ?? "belum ada data"}
                        >
                          {st ? STATUS_SHORT[st] : "·"}
                        </span>
                      </td>
                    );
                  })}
                  <td
                    className={cn(
                      "border-b border-border px-4 py-2 text-right font-semibold tabular-nums group-last:border-0",
                      pct < 75 && "text-destructive",
                    )}
                  >
                    {pct}%
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="flex flex-wrap gap-3 text-[12px] text-muted-foreground">
        {ATTENDANCE_STATUSES.map((st) => (
          <span key={st} className="inline-flex items-center gap-1.5">
            <span
              className={cn(
                "inline-flex size-5 items-center justify-center rounded-full text-[10px] font-bold",
                STATUS_CELL[st],
              )}
            >
              {STATUS_SHORT[st]}
            </span>
            {STATUS_LABEL[st]}
          </span>
        ))}
      </p>
    </section>
  );
}

function OpenSessionDialog({
  classId,
  meeting,
  defaultTopic,
  reopening,
  onClose,
}: {
  classId: string;
  meeting: number | null;
  defaultTopic: string;
  reopening: boolean;
  onClose: () => void;
}) {
  return (
    <Dialog open={meeting !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        {meeting !== null && (
          <OpenSessionForm
            key={meeting}
            classId={classId}
            meeting={meeting}
            defaultTopic={defaultTopic}
            reopening={reopening}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function OpenSessionForm({
  classId,
  meeting: initialMeeting,
  defaultTopic,
  reopening,
  onClose,
}: {
  classId: string;
  meeting: number;
  defaultTopic: string;
  reopening: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [meeting, setMeeting] = useState(String(initialMeeting));
  const [minutes, setMinutes] = useState("15");
  const [topic, setTopic] = useState(defaultTopic);
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [pending, startTransition] = useTransition();

  return (
    <>
      <DialogHeader>
        <DialogTitle>Buka absensi</DialogTitle>
        <DialogDescription>
          {reopening
            ? "Pertemuan ini pernah dibuka — membuka ulang membuat token baru; status yang sudah tercatat tetap."
            : "Peserta mendapat notifikasi dan dapat check-in dengan kode 6 karakter atau scan QR."}
        </DialogDescription>
      </DialogHeader>
      <form
        noValidate
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            const r = await openAttendanceSessionAction({
              classId,
              meeting,
              minutes,
              topic: topic || undefined,
            });
            if (!r.ok) {
              setErrors(r.fieldErrors ?? {});
              if (!r.fieldErrors) toast.error(r.error);
              return;
            }
            toast.success("Absensi dibuka");
            onClose();
            router.push(`/dosen/kelas/${classId}/absensi/${r.data.id}`);
          });
        }}
      >
        <div className="grid grid-cols-2 gap-3">
          <Field data-invalid={Boolean(errors.meeting) || undefined}>
            <FieldLabel htmlFor="ses-meeting">Pertemuan</FieldLabel>
            <Input
              id="ses-meeting"
              type="number"
              min={1}
              max={16}
              value={meeting}
              onChange={(e) => setMeeting(e.target.value)}
            />
            <FieldError errors={errors.meeting?.map((message) => ({ message }))} />
          </Field>
          <Field data-invalid={Boolean(errors.minutes) || undefined}>
            <FieldLabel htmlFor="ses-minutes">Durasi (menit)</FieldLabel>
            <Input
              id="ses-minutes"
              type="number"
              min={1}
              max={120}
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
            />
            <FieldError errors={errors.minutes?.map((message) => ({ message }))} />
          </Field>
        </div>
        <Field>
          <FieldLabel htmlFor="ses-topic">Topik (opsional)</FieldLabel>
          <Input id="ses-topic" value={topic} maxLength={200} onChange={(e) => setTopic(e.target.value)} />
        </Field>
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose} disabled={pending}>
            Batal
          </Button>
          <Button type="submit" loading={pending}>
            Buka &amp; tampilkan QR
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
