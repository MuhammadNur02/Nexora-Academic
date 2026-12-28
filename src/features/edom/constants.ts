/** Skala Likert EDOM (1–5) — label ditampilkan bersama angka (bukan warna saja). */
export const LIKERT = [
  { value: 1, label: "Sangat tidak setuju" },
  { value: 2, label: "Tidak setuju" },
  { value: 3, label: "Netral" },
  { value: 4, label: "Setuju" },
  { value: 5, label: "Sangat setuju" },
] as const;

/** Predikat rata-rata EDOM (skala 1–5). */
export function edomPredicate(avg: number): string {
  if (avg >= 4.5) return "Sangat baik";
  if (avg >= 3.5) return "Baik";
  if (avg >= 2.5) return "Cukup";
  if (avg >= 1.5) return "Kurang";
  return "Sangat kurang";
}
