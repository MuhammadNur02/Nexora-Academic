"use client";

import { RiAddLine, RiDeleteBinLine, RiFileList3Line, RiMedalLine } from "@remixicon/react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatGpa } from "@/lib/format";

import { saveAcademicRulesAction, saveGradeScaleAction } from "../actions";
import type { AcademicRules } from "../queries";
import { creditRulesProblem, gradeRanges, gradeScaleProblem } from "../rules";

type Draft<T> = { [K in keyof T]: string };

const num = (s: string) => (s.trim() === "" ? Number.NaN : Number(s.replace(",", ".")));
const cellCls = "px-2 py-2 first:pl-0 last:pr-0";

/** PRD §8 #1–#2 — skala nilai huruf & batas SKS per IPS yang diatur BAAK (sebelumnya tertulis di kode). */
export function AcademicRulesEditor({ rules }: { rules: AcademicRules }) {
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <GradeScaleCard initial={rules.scale} />
      <CreditRulesCard rules={rules} />
    </div>
  );
}

function GradeScaleCard({ initial }: { initial: AcademicRules["scale"] }) {
  const [rows, setRows] = useState<Draft<AcademicRules["scale"][number]>[]>(() =>
    initial.map((r) => ({ letter: r.letter, minScore: String(r.minScore), point: String(r.point) })),
  );
  const [pending, startTransition] = useTransition();
  const parsed = rows.map((r) => ({
    letter: r.letter.trim().toUpperCase(),
    minScore: num(r.minScore),
    point: num(r.point),
  }));
  const invalidCell = parsed.some(
    (r) =>
      !/^[A-E][A-E+-]?$/.test(r.letter) ||
      !(r.minScore >= 0 && r.minScore <= 100) ||
      !(r.point >= 0 && r.point <= 4),
  );
  const problem = invalidCell
    ? "Periksa isian: huruf A–E, nilai minimum 0–100, bobot 0–4"
    : gradeScaleProblem(parsed);
  const set = (i: number, k: keyof Draft<AcademicRules["scale"][number]>) => (v: string) =>
    setRows((rs) => rs.map((r, j) => (j === i ? { ...r, [k]: v } : r)));

  return (
    <SectionCard
      id="skala-nilai"
      title="Skala nilai huruf"
      description="Konversi nilai akhir (0–100) ke huruf & bobot untuk KHS, IPS, dan IPK."
      icon={RiMedalLine}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-[14px]">
          <caption className="sr-only">Skala nilai huruf</caption>
          <thead className="text-left text-[12px] text-muted-foreground">
            <tr>
              <th scope="col" className={cellCls}>
                Huruf
              </th>
              <th scope="col" className={cellCls}>
                Nilai minimum
              </th>
              <th scope="col" className={cellCls}>
                Bobot
              </th>
              <th scope="col" className={cellCls}>
                <span className="sr-only">Hapus</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td className={cellCls}>
                  <Input
                    aria-label={`Huruf tingkat ${i + 1}`}
                    value={r.letter}
                    maxLength={2}
                    onChange={(e) => set(i, "letter")(e.target.value)}
                    className="w-20 font-semibold uppercase"
                  />
                </td>
                <td className={cellCls}>
                  <Input
                    aria-label={`Nilai minimum huruf ${r.letter || i + 1}`}
                    inputMode="decimal"
                    value={r.minScore}
                    onChange={(e) => set(i, "minScore")(e.target.value)}
                    className="w-28 tabular-nums"
                  />
                </td>
                <td className={cellCls}>
                  <Input
                    aria-label={`Bobot huruf ${r.letter || i + 1}`}
                    inputMode="decimal"
                    value={r.point}
                    onChange={(e) => set(i, "point")(e.target.value)}
                    className="w-24 tabular-nums"
                  />
                </td>
                <td className={`${cellCls} text-right`}>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Hapus huruf ${r.letter || i + 1}`}
                    disabled={rows.length <= 2}
                    onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}
                  >
                    <RiDeleteBinLine aria-hidden />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!problem && (
        <p className="mt-4 rounded-xl bg-surface-muted px-4 py-3 text-[13px] text-muted-foreground">
          Pratinjau:{" "}
          {gradeRanges(parsed)
            .map(
              (r) => `${r.letter} ${formatGpa(r.minScore)}–${formatGpa(r.maxScore)} (${formatGpa(r.point)})`,
            )
            .join(" · ")}
        </p>
      )}
      {problem && (
        <p role="alert" className="mt-4 rounded-xl bg-danger-soft px-4 py-3 text-[13px] text-destructive">
          {problem}
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={rows.length >= 12}
          onClick={() => setRows((rs) => [...rs, { letter: "", minScore: "", point: "" }])}
        >
          <RiAddLine aria-hidden />
          Tambah tingkat
        </Button>
        <Button
          loading={pending}
          disabled={Boolean(problem)}
          onClick={() =>
            startTransition(async () => {
              const r = await saveGradeScaleAction({ rows: parsed });
              if (!r.ok) return void toast.error(r.fieldErrors?.rows?.[0] ?? r.error);
              toast.success(
                r.data.recomputed
                  ? `Skala nilai disimpan · ${r.data.recomputed} nilai belum final dihitung ulang`
                  : "Skala nilai disimpan",
              );
            })
          }
        >
          Simpan skala nilai
        </Button>
      </div>
      <p className="mt-3 text-[12px] text-muted-foreground">
        Nilai yang sudah difinalisasi dosen tidak berubah. Nilai yang belum final dihitung ulang otomatis.
      </p>
    </SectionCard>
  );
}

function CreditRulesCard({ rules }: { rules: AcademicRules }) {
  const [rows, setRows] = useState<Draft<AcademicRules["limits"][number]>[]>(() =>
    rules.limits.map((r) => ({ minIps: String(r.minIps), maxCredits: String(r.maxCredits) })),
  );
  const [general, setGeneral] = useState({
    defaultMaxCredits: String(rules.settings.defaultMaxCredits),
    examMinAttendance: String(rules.settings.examMinAttendance),
    edomMinResponses: String(rules.settings.edomMinResponses),
  });
  const [pending, startTransition] = useTransition();
  const parsed = rows.map((r) => ({ minIps: num(r.minIps), maxCredits: num(r.maxCredits) }));
  const g = {
    defaultMaxCredits: num(general.defaultMaxCredits),
    examMinAttendance: num(general.examMinAttendance),
    edomMinResponses: num(general.edomMinResponses),
  };
  const intIn = (v: number, lo: number, hi: number) => Number.isInteger(v) && v >= lo && v <= hi;
  const problem = parsed.some((r) => !(r.minIps >= 0 && r.minIps <= 4) || !intIn(r.maxCredits, 1, 30))
    ? "Periksa isian: IPS 0–4, batas SKS 1–30"
    : !intIn(g.defaultMaxCredits, 1, 30)
      ? "Batas SKS mahasiswa baru harus 1–30"
      : !intIn(g.examMinAttendance, 0, 100)
        ? "Minimal kehadiran harus 0–100%"
        : !intIn(g.edomMinResponses, 1, 20)
          ? "Ambang responden EDOM harus 1–20"
          : creditRulesProblem(parsed);
  const setRow = (i: number, k: keyof Draft<AcademicRules["limits"][number]>) => (v: string) =>
    setRows((rs) => rs.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const setG = (k: keyof typeof general) => (e: { target: { value: string } }) =>
    setGeneral((s) => ({ ...s, [k]: e.target.value }));

  return (
    <SectionCard
      id="batas-sks"
      title="Batas SKS & syarat"
      description="Batas SKS di KRS berdasarkan IPS semester terakhir, serta syarat ujian dan EDOM."
      icon={RiFileList3Line}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-[14px]">
          <caption className="sr-only">Batas SKS berdasarkan IPS</caption>
          <thead className="text-left text-[12px] text-muted-foreground">
            <tr>
              <th scope="col" className={cellCls}>
                IPS minimum
              </th>
              <th scope="col" className={cellCls}>
                Maks. SKS
              </th>
              <th scope="col" className={cellCls}>
                <span className="sr-only">Hapus</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td className={cellCls}>
                  <Input
                    aria-label={`IPS minimum tingkat ${i + 1}`}
                    inputMode="decimal"
                    value={r.minIps}
                    onChange={(e) => setRow(i, "minIps")(e.target.value)}
                    className="w-28 tabular-nums"
                  />
                </td>
                <td className={cellCls}>
                  <Input
                    aria-label={`Maksimal SKS tingkat ${i + 1}`}
                    inputMode="numeric"
                    value={r.maxCredits}
                    onChange={(e) => setRow(i, "maxCredits")(e.target.value)}
                    className="w-24 tabular-nums"
                  />
                </td>
                <td className={`${cellCls} text-right`}>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Hapus tingkat IPS ${r.minIps || i + 1}`}
                    disabled={rows.length <= 1}
                    onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}
                  >
                    <RiDeleteBinLine aria-hidden />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Button
        type="button"
        variant="outline"
        className="mt-3"
        disabled={rows.length >= 10}
        onClick={() => setRows((rs) => [...rs, { minIps: "", maxCredits: "" }])}
      >
        <RiAddLine aria-hidden />
        Tambah tingkat
      </Button>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5 text-[13px] font-medium">
          <label htmlFor="rule-default-credits" className="block">
            Maks. SKS mahasiswa baru
          </label>
          <Input
            id="rule-default-credits"
            inputMode="numeric"
            value={general.defaultMaxCredits}
            onChange={setG("defaultMaxCredits")}
            className="tabular-nums"
          />
        </div>
        <div className="space-y-1.5 text-[13px] font-medium">
          <label htmlFor="rule-exam-attendance" className="block">
            Minimal kehadiran UAS (%)
          </label>
          <Input
            id="rule-exam-attendance"
            inputMode="numeric"
            value={general.examMinAttendance}
            onChange={setG("examMinAttendance")}
            className="tabular-nums"
          />
        </div>
        <div className="space-y-1.5 text-[13px] font-medium">
          <label htmlFor="rule-edom-min" className="block">
            Min. responden EDOM
          </label>
          <Input
            id="rule-edom-min"
            inputMode="numeric"
            value={general.edomMinResponses}
            onChange={setG("edomMinResponses")}
            className="tabular-nums"
          />
        </div>
      </div>

      {problem && (
        <p role="alert" className="mt-4 rounded-xl bg-danger-soft px-4 py-3 text-[13px] text-destructive">
          {problem}
        </p>
      )}
      <div className="mt-5 flex justify-end">
        <Button
          loading={pending}
          disabled={Boolean(problem)}
          onClick={() =>
            startTransition(async () => {
              const r = await saveAcademicRulesAction({ ...g, creditRows: parsed });
              if (!r.ok) {
                const first = Object.values(r.fieldErrors ?? {})[0]?.[0];
                return void toast.error(first ?? r.error);
              }
              toast.success("Aturan batas SKS & syarat disimpan");
            })
          }
        >
          Simpan aturan
        </Button>
      </div>
      <p className="mt-3 text-[12px] text-muted-foreground">
        Batas SKS baru berlaku untuk KRS yang dibuat setelah disimpan. Hasil EDOM baru ditampilkan ke dosen
        bila jumlah responden mencapai ambang (menjaga anonimitas).
      </p>
    </SectionCard>
  );
}
