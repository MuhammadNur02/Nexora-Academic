export const siteConfig = {
  name: process.env.NEXT_PUBLIC_APP_NAME || "Nexora Academic",
  shortName: "Nexora Academic",
  university: "Nexora Institute of Technology",
  universityShort: "Nexora",
  description:
    "Portal Akademik & Learning Management System Nexora Institute of Technology — KRS, KHS, perkuliahan, tugas, dan absensi dalam satu tempat.",
  locale: "id-ID",
  timeZone: "Asia/Jakarta",
  /** Domain email kampus (akun demo & contoh isian). */
  emailDomain: "nexora.ac.id",
  logo: {
    /** Logo phoenix Nexora (desain Pen.dev 27 Des 2026). Dipakai apa adanya — jangan digambar ulang. */
    full: "/brand/logo-nexora.png",
    mark: "/brand/logo-nexora.png",
    hasOfficialLogo: true,
    /** Rasio lebar ÷ tinggi berkas 674×892 */
    markRatio: 674 / 892,
  },
} as const;

export const pageTitle = (page: string) => `${page} · ${siteConfig.name}`;
