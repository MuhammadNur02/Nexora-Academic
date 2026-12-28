"use client";

import {
  RiAddLine,
  RiFullscreenExitLine,
  RiFullscreenLine,
  RiRefreshLine,
  RiStopCircleLine,
  RiUserFollowLine,
} from "@remixicon/react";
import { cn } from "cn";
import { motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { ConfirmAction } from "@/components/shared/confirm-action";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatTime } from "@/lib/format";
import { subscribeWithAuth } from "@/lib/supabase/realtime";

import {
  closeAttendanceSessionAction,
  extendAttendanceSessionAction,
  regenerateAttendanceTokenAction,
  setAttendanceStatusAction,
} from "../attendance-actions";
import type { AttendanceSessionDetail } from "../attendance-queries";
import { ATTENDANCE_STATUSES, sessionPhase, type AttendanceStatus } from "../attendance-rules";

const STATUS_LABEL: Record<AttendanceStatus, string> = {
  hadir: "Hadir",
  izin: "Izin",
  sakit: "Sakit",
  alpha: "Alpha",
};
const METHOD_LABEL = { token: "kode", qr: "QR", manual: "manual", auto: "otomatis" } as const;

/** FR-KAB-02/03/04 — layar presentasi QR + kontrol sesi + rekap realtime. */
export function SessionControl({ detail, nowMs }: { detail: AttendanceSessionDetail; nowMs: number }) {
  const { session, rows } = detail;
  const router = useRouter();
  const [now, setNow] = useState(nowMs);
  const phase = sessionPhase(session, now);
  const present = rows.filter((r) => r.status === "hadir").length;

  useEffect(() => {
    if (phase === "closed") return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [phase]);

  // Check-in baru → refresh data server (debounce agar gelombang check-in tidak membanjiri)
  useEffect(() => {
    if (phase === "closed") return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const cleanup = subscribeWithAuth((supabase) =>
      supabase.channel(`attendance:${session.id}`).on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "attendance_records",
          filter: `session_id=eq.${session.id}`,
        },
        () => {
          clearTimeout(timer);
          timer = setTimeout(() => router.refresh(), 400);
        },
      ),
    );
    return () => {
      clearTimeout(timer);
      cleanup();
    };
  }, [phase, router, session.id]);

  return (
    <div className="space-y-6">
      {phase !== "closed" ? (
        <Presentation
          sessionId={session.id}
          token={session.token}
          meeting={session.meeting_number}
          topic={session.topic}
          expiresAt={session.expires_at}
          now={now}
          expired={phase === "expired"}
          present={present}
          total={rows.length}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-4">
          {ATTENDANCE_STATUSES.map((st) => (
            <div key={st} className="rounded-3xl border border-border bg-card p-5 shadow-card">
              <p className="text-[13px] text-muted-foreground">{STATUS_LABEL[st]}</p>
              <p className="text-3xl font-bold tabular-nums">{rows.filter((r) => r.status === st).length}</p>
            </div>
          ))}
        </div>
      )}
      <Recap sessionId={session.id} rows={rows} closed={phase === "closed"} />
    </div>
  );
}

function Presentation({
  sessionId,
  token,
  meeting,
  topic,
  expiresAt,
  now,
  expired,
  present,
  total,
}: {
  sessionId: string;
  token: string;
  meeting: number;
  topic: string | null;
  expiresAt: string;
  now: number;
  expired: boolean;
  present: number;
  total: number;
}) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion() ?? false;
  const [svg, setSvg] = useState<string | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [pending, startTransition] = useTransition();
  const remaining = Math.max(0, new Date(expiresAt).getTime() - now);
  const mm = String(Math.floor(remaining / 60000)).padStart(2, "0");
  const ss = String(Math.floor((remaining % 60000) / 1000)).padStart(2, "0");

  useEffect(() => {
    const url = `${window.location.origin}/mahasiswa/absensi/check-in?token=${token}`;
    void QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M" }).then(setSvg);
  }, [token]);

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === ref.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  function run(fn: () => Promise<{ ok: boolean; error?: string }>, success: string) {
    startTransition(async () => {
      const r = await fn();
      if (!r.ok) toast.error(r.error ?? "Gagal");
      else toast.success(success);
    });
  }

  return (
    <section
      ref={ref}
      aria-label={`Sesi absensi pertemuan ${meeting}`}
      className={cn(
        "rounded-3xl border border-border bg-card p-6 shadow-card",
        fullscreen && "flex flex-col items-center justify-center overflow-auto rounded-none border-0 p-10",
      )}
    >
      <div
        className={cn("grid items-center gap-8 md:grid-cols-[auto_1fr]", fullscreen && "w-full max-w-5xl")}
      >
        <motion.div
          key={token}
          initial={reduce ? { opacity: 0 } : { opacity: 0, rotateY: 90 }}
          animate={{ opacity: 1, rotateY: 0 }}
          transition={{ duration: reduce ? 0.15 : 0.4, ease: [0.16, 1, 0.3, 1] }}
          className={cn(
            "mx-auto aspect-square w-64 rounded-3xl bg-white p-3 shadow-elevated [transform-style:preserve-3d] md:w-72 [&_svg]:size-full",
            fullscreen && "w-[min(60vh,28rem)] md:w-[min(60vh,28rem)]",
            expired && "opacity-30",
          )}
          role="img"
          aria-label={`QR check-in, kode ${token}`}
          // SVG dihasilkan pustaka qrcode dari URL milik sendiri (bukan input pengguna)
          dangerouslySetInnerHTML={svg ? { __html: svg } : undefined}
        />
        <div className="space-y-5 text-center md:text-left">
          <div>
            <p className="text-[13px] font-medium text-muted-foreground">
              Pertemuan {meeting}
              {topic ? ` · ${topic}` : ""}
            </p>
            <p className="mt-1 text-[13px] text-muted-foreground">Kode check-in</p>
            <p
              className={cn(
                "font-mono text-5xl font-bold tracking-[0.25em] md:text-6xl",
                fullscreen && "md:text-8xl",
              )}
              aria-live="polite"
            >
              {token}
            </p>
          </div>
          <div className="flex flex-wrap items-end justify-center gap-8 md:justify-start">
            <div>
              <p className="text-[13px] text-muted-foreground">{expired ? "Waktu habis" : "Sisa waktu"}</p>
              <p
                className={cn("text-4xl font-bold tabular-nums", remaining < 60_000 && "text-destructive")}
                role="timer"
                aria-label={`Sisa waktu ${mm} menit ${ss} detik`}
              >
                {mm}:{ss}
              </p>
            </div>
            <div>
              <p className="text-[13px] text-muted-foreground">Sudah hadir</p>
              <p className="text-4xl font-bold tabular-nums" aria-live="polite">
                {present}
                <span className="text-2xl text-muted-foreground">/{total}</span>
              </p>
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-2 md:justify-start">
            <Button
              variant="secondary"
              size="sm"
              disabled={pending}
              onClick={() =>
                run(() => extendAttendanceSessionAction({ sessionId, minutes: 5 }), "Diperpanjang 5 menit")
              }
            >
              <RiAddLine aria-hidden />5 menit
            </Button>
            {!expired && (
              <Button
                variant="secondary"
                size="sm"
                disabled={pending}
                onClick={() => run(() => regenerateAttendanceTokenAction({ sessionId }), "Kode baru dibuat")}
              >
                <RiRefreshLine aria-hidden />
                Kode baru
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                fullscreen ? void document.exitFullscreen() : void ref.current?.requestFullscreen()
              }
            >
              {fullscreen ? <RiFullscreenExitLine aria-hidden /> : <RiFullscreenLine aria-hidden />}
              {fullscreen ? "Keluar layar penuh" : "Layar penuh"}
            </Button>
            <ConfirmAction
              trigger={
                <Button size="sm" variant="destructive" disabled={pending}>
                  <RiStopCircleLine aria-hidden />
                  Tutup sesi
                </Button>
              }
              title="Tutup sesi absensi?"
              description={`${total - present > 0 ? `${total - present} peserta yang belum check-in akan ditandai alpha. ` : ""}Status masih dapat diubah manual setelahnya.`}
              confirmLabel="Tutup sesi"
              successMessage="Sesi ditutup"
              onConfirm={async () => {
                const r = await closeAttendanceSessionAction({ sessionId });
                return r.ok ? { ok: true } : r;
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function Recap({
  sessionId,
  rows,
  closed,
}: {
  sessionId: string;
  rows: AttendanceSessionDetail["rows"];
  closed: boolean;
}) {
  return (
    <section aria-labelledby="rekap" className="space-y-3">
      <h2 id="rekap" className="text-lg font-semibold">
        {closed ? "Rekap kehadiran" : "Peserta"}
      </h2>
      <div className="overflow-x-auto rounded-3xl border border-border bg-card shadow-card">
        <table className="w-full min-w-[640px] text-left text-[14px]">
          <caption className="sr-only">Status kehadiran peserta</caption>
          <thead className="border-b border-border text-[12px] text-muted-foreground">
            <tr>
              <th scope="col" className="px-5 py-3 font-medium">
                Mahasiswa
              </th>
              <th scope="col" className="px-5 py-3 font-medium">
                Status
              </th>
              <th scope="col" className="px-5 py-3 font-medium">
                Waktu
              </th>
              <th scope="col" className="px-5 py-3 font-medium">
                Ubah status
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.studentId} className="border-b border-border last:border-0">
                <td className="px-5 py-3">
                  <p className="font-medium">{r.name}</p>
                  <p className="font-mono text-[12px] text-muted-foreground">{r.nim}</p>
                </td>
                <td className="px-5 py-3">
                  {r.status ? (
                    <StatusBadge kind="attendance" status={r.status} />
                  ) : (
                    <span className="text-[13px] text-muted-foreground">Belum check-in</span>
                  )}
                </td>
                <td className="px-5 py-3 text-[13px] text-muted-foreground">
                  {r.checkedInAt ? formatTime(r.checkedInAt) : "—"}
                  {r.method && ` · ${METHOD_LABEL[r.method]}`}
                </td>
                <td className="px-5 py-3">
                  <StatusSelect
                    sessionId={sessionId}
                    studentId={r.studentId}
                    name={r.name}
                    value={r.status}
                  />
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={4} className="px-5 py-8 text-center text-muted-foreground">
                  <RiUserFollowLine className="mx-auto mb-2" aria-hidden />
                  Belum ada peserta.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function StatusSelect({
  sessionId,
  studentId,
  name,
  value,
}: {
  sessionId: string;
  studentId: string;
  name: string;
  value: AttendanceStatus | null;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <Select
      value={value ?? undefined}
      disabled={pending}
      onValueChange={(v) => {
        const status = ATTENDANCE_STATUSES.find((s) => s === v);
        if (!status || status === value) return;
        startTransition(async () => {
          const r = await setAttendanceStatusAction({ sessionId, studentId, status });
          if (!r.ok) toast.error(r.error);
          else toast.success(`${name}: ${STATUS_LABEL[status]}`);
        });
      }}
    >
      <SelectTrigger size="sm" className="w-32" aria-label={`Ubah status ${name}`}>
        <SelectValue placeholder="Pilih" />
      </SelectTrigger>
      <SelectContent>
        {ATTENDANCE_STATUSES.map((s) => (
          <SelectItem key={s} value={s}>
            {STATUS_LABEL[s]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
