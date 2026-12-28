/**
 * Feature flags. Fitur yang belum berfungsi end-to-end TIDAK boleh dirender —
 * set ke `false` sampai selesai (Agent.md §0 aturan 3).
 */
export const features = {
  krsHistory: true,
  transcriptPdf: true,
  bulkKrsApproval: true,
  gradebookExport: true,
  submissionZipDownload: true,
  attendanceMatrix: true,
  commandPalette: true,
  landingPage: true,
} as const satisfies Record<string, boolean>;

export type FeatureKey = keyof typeof features;

export const isEnabled = (key: FeatureKey): boolean => features[key];
