"use client";

import { RiCalendarScheduleLine, RiDeleteBinLine, RiMapPin2Line, RiTimeLine } from "@remixicon/react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { ConfirmAction } from "@/components/shared/confirm-action";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatDate, formatTime } from "@/lib/format";

import { deleteAdvisingSessionAction, scheduleAdvisingAction } from "../actions";
import type { AdvisingSchedule as Schedule } from "../queries";

type Errors = Record<string, string[] | undefined>;

/** Radix Select tidak menerima nilai "" → penanda untuk "semua mahasiswa". */
const ALL = "__semua__";

/** Jadwal perwalian: dialog penjadwalan + daftar sesi mendatang. Mahasiswa menerima notifikasi & melihatnya di Kalender. */
export function AdvisingSchedule({ data }: { data: Schedule }) {
  return (
    <section
      aria-labelledby="jadwal-perwalian"
      className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 id="jadwal-perwalian" className="font-display text-[18px] font-semibold">
            Jadwal Perwalian
          </h2>
          <p className="text-[13px] text-muted-foreground">
            Mahasiswa mendapat notifikasi dan jadwal muncul di Kalender mereka.
          </p>
        </div>
        <ScheduleDialog data={data} />
      </div>
      {data.sessions.length === 0 ? (
        <p className="rounded-2xl bg-surface-muted px-4 py-6 text-center text-[13px] text-muted-foreground">
          Belum ada jadwal perwalian mendatang.
        </p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {data.sessions.map((s) => (
            <li key={s.id} className="flex gap-3 rounded-2xl border border-border p-4">
              <div className="flex w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-ink py-2 text-center text-inverse-foreground">
                <span className="text-[11px] font-medium text-gold">
                  {formatDate(s.startsAt).split(" ")[1]}
                </span>
                <span className="font-display text-[20px] leading-none font-semibold tabular-nums">
                  {formatDate(s.startsAt).split(" ")[0]}
                </span>
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <p id={`adv-s-${s.id}`} className="truncate text-[14px] font-semibold">
                  {s.studentName ?? `Semua bimbingan (${data.students.length})`}
                </p>
                <p className="flex items-center gap-1.5 text-[12px] text-muted-foreground tabular-nums">
                  <RiTimeLine size={14} aria-hidden />
                  {formatTime(s.startsAt)} WIB · {s.durationMinutes} menit
                </p>
                <p className="flex items-center gap-1.5 truncate text-[12px] text-muted-foreground">
                  <RiMapPin2Line size={14} aria-hidden />
                  {s.location}
                </p>
                {s.note && <p className="line-clamp-2 text-[12px] text-subtle-foreground">{s.note}</p>}
              </div>
              <ConfirmAction
                trigger={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Hapus jadwal"
                    aria-describedby={`adv-s-${s.id}`}
                  >
                    <RiDeleteBinLine aria-hidden />
                  </Button>
                }
                title="Hapus jadwal perwalian?"
                description="Jadwal hilang dari Kalender mahasiswa dan mereka menerima notifikasi pembatalan."
                confirmLabel="Hapus"
                successMessage="Jadwal perwalian dihapus"
                onConfirm={async () => {
                  const r = await deleteAdvisingSessionAction({ id: s.id });
                  return r.ok ? { ok: true } : { ok: false, error: r.error };
                }}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ScheduleDialog({ data }: { data: Schedule }) {
  const [open, setOpen] = useState(false);
  const [studentId, setStudentId] = useState("");
  const [date, setDate] = useState(data.tomorrow);
  const [time, setTime] = useState("13:00");
  const [duration, setDuration] = useState("30");
  const [location, setLocation] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit() {
    setFormError(null);
    startTransition(async () => {
      const r = await scheduleAdvisingAction({
        studentId,
        date,
        time,
        durationMinutes: duration,
        location,
        note,
      });
      if (!r.ok) {
        setErrors(r.fieldErrors ?? {});
        if (!r.fieldErrors) setFormError(r.error);
        return;
      }
      setErrors({});
      setLocation("");
      setNote("");
      setOpen(false);
      toast.success("Jadwal perwalian dibuat, mahasiswa sudah dinotifikasi");
    });
  }

  const err = (k: string) => errors[k]?.map((message) => ({ message }));

  return (
    <Dialog open={open} onOpenChange={(o) => !pending && setOpen(o)}>
      <DialogTrigger asChild>
        <Button className="rounded-full" disabled={data.students.length === 0}>
          <RiCalendarScheduleLine aria-hidden />
          Jadwalkan perwalian
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Jadwalkan perwalian</DialogTitle>
          <DialogDescription>Waktu dalam WIB. Notifikasi langsung dikirim ke peserta.</DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <Field>
            <FieldLabel htmlFor="adv-student">Peserta</FieldLabel>
            <Select value={studentId || ALL} onValueChange={(v) => setStudentId(v === ALL ? "" : v)}>
              <SelectTrigger id="adv-student" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Semua mahasiswa bimbingan ({data.students.length})</SelectItem>
                {data.students.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                    {s.nim ? ` · ${s.nim}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field data-invalid={Boolean(errors.date) || undefined}>
              <FieldLabel htmlFor="adv-date">Tanggal</FieldLabel>
              <Input
                id="adv-date"
                type="date"
                min={data.today}
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
              <FieldError errors={err("date")} />
            </Field>
            <Field data-invalid={Boolean(errors.time) || undefined}>
              <FieldLabel htmlFor="adv-time">Jam</FieldLabel>
              <Input
                id="adv-time"
                type="time"
                step={300}
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
              <FieldError errors={err("time")} />
            </Field>
            <Field data-invalid={Boolean(errors.durationMinutes) || undefined}>
              <FieldLabel htmlFor="adv-duration">Durasi (menit)</FieldLabel>
              <Input
                id="adv-duration"
                type="number"
                inputMode="numeric"
                min={10}
                max={240}
                step={5}
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
              />
              <FieldError errors={err("durationMinutes")} />
            </Field>
          </div>
          <Field data-invalid={Boolean(errors.location) || undefined}>
            <FieldLabel htmlFor="adv-location">Lokasi / tautan rapat</FieldLabel>
            <Input
              id="adv-location"
              placeholder="Mis. Ruang Dosen Gedung B lt. 3"
              maxLength={200}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              aria-invalid={Boolean(errors.location) || undefined}
            />
            <FieldError errors={err("location")} />
          </Field>
          <Field data-invalid={Boolean(errors.note) || undefined}>
            <FieldLabel htmlFor="adv-note">Catatan (opsional)</FieldLabel>
            <Textarea
              id="adv-note"
              rows={3}
              maxLength={500}
              placeholder="Mis. Bawa draf KRS dan rencana studi"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <FieldError errors={err("note")} />
          </Field>
          {formError && (
            <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-[13px] text-destructive">
              {formError}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
              Batal
            </Button>
            <Button type="submit" loading={pending}>
              Simpan jadwal
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
