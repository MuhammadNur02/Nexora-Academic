import { RiArrowRightLine, RiCheckboxCircleLine, RiLock2Line, RiSurveyLine } from "@remixicon/react";
import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { Pill } from "@/components/shared/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format";

type Row = {
  classId: string;
  code: string;
  name: string;
  credits: number;
  className: string;
  lecturer: string;
  submittedAt: string | null;
};

/** Daftar kelas yang dievaluasi mahasiswa: belum diisi di atas, dengan tombol isi bila EDOM dibuka. */
export function EdomClassList({ classes, open }: { classes: Row[]; open: boolean }) {
  if (classes.length === 0) {
    return (
      <EmptyState
        icon={RiSurveyLine}
        title="Belum ada kelas untuk dievaluasi"
        description="Kelas muncul setelah KRS Anda disetujui dosen wali."
      />
    );
  }
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {classes.map((c) => (
        <li
          key={c.classId}
          className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-5 shadow-card md:p-6"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <p className="text-[12px] font-semibold text-muted-foreground">
                {c.code} · {c.credits} SKS · Kelas {c.className}
              </p>
              <h2 className="text-[17px] leading-snug font-semibold">{c.name}</h2>
              <p className="text-[13px] text-muted-foreground">{c.lecturer}</p>
            </div>
            {c.submittedAt ? (
              <Pill tone="success" icon={RiCheckboxCircleLine} label="Sudah diisi" />
            ) : open ? (
              <Pill tone="warning" label="Belum diisi" />
            ) : (
              <Pill tone="neutral" icon={RiLock2Line} label="Belum dibuka" />
            )}
          </div>
          <div className="mt-auto flex items-center justify-between gap-3">
            <p className="text-[12px] text-muted-foreground">
              {c.submittedAt ? `Dikirim ${formatDateTime(c.submittedAt)}` : "10 pernyataan · ±3 menit"}
            </p>
            {!c.submittedAt && open && (
              <Link href={`/mahasiswa/edom/${c.classId}`} className={buttonVariants({ size: "sm" })}>
                Isi evaluasi
                <RiArrowRightLine aria-hidden />
              </Link>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
