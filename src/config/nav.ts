import {
  RiBarChartBoxFill,
  RiBarChartBoxLine,
  RiBookOpenFill,
  RiBookOpenLine,
  RiBuilding2Fill,
  RiBuilding2Line,
  RiCalendarEventFill,
  RiCalendarEventLine,
  RiCalendarScheduleFill,
  RiCalendarScheduleLine,
  RiDashboardFill,
  RiDashboardLine,
  RiFileList3Fill,
  RiFileList3Line,
  RiFileShield2Fill,
  RiFileShield2Line,
  RiGroupFill,
  RiGroupLine,
  RiHistoryFill,
  RiHistoryLine,
  RiMegaphoneFill,
  RiMegaphoneLine,
  RiPresentationFill,
  RiPresentationLine,
  RiQrScan2Fill,
  RiQrScan2Line,
  RiScales3Fill,
  RiScales3Line,
  RiStackFill,
  RiStackLine,
  RiSurveyFill,
  RiSurveyLine,
  RiTaskFill,
  RiTaskLine,
  RiTimerFill,
  RiTimerLine,
  RiUserStarFill,
  RiUserStarLine,
  type RemixiconComponentType,
} from "@remixicon/react";

export type UserRole = "mahasiswa" | "dosen" | "admin";

export type NavItem = {
  label: string;
  href: string;
  icon: RemixiconComponentType;
  activeIcon: RemixiconComponentType;
  /** Tampil di Dock mobile (maks. 5 per peran). */
  dock?: boolean;
  /** Halaman sudah dibangun end-to-end. Item tanpa `ready` disembunyikan (aturan no-dead-link). */
  ready?: boolean;
  /** Cocokkan aktif hanya bila path persis sama (untuk dashboard). */
  exact?: boolean;
};

export const roleHome: Record<UserRole, string> = {
  mahasiswa: "/mahasiswa",
  dosen: "/dosen",
  admin: "/admin",
};

export const roleLabel: Record<UserRole, string> = {
  mahasiswa: "Mahasiswa",
  dosen: "Dosen",
  admin: "Admin Akademik",
};

export const navByRole: Record<UserRole, NavItem[]> = {
  mahasiswa: [
    {
      label: "Dashboard",
      href: "/mahasiswa",
      icon: RiDashboardLine,
      activeIcon: RiDashboardFill,
      dock: true,
      exact: true,
      ready: true,
    },
    {
      label: "KRS",
      href: "/mahasiswa/krs",
      icon: RiFileList3Line,
      activeIcon: RiFileList3Fill,
      dock: true,
      ready: true,
    },
    {
      label: "KHS & Nilai",
      href: "/mahasiswa/khs",
      icon: RiBarChartBoxLine,
      activeIcon: RiBarChartBoxFill,
      ready: true,
    },
    {
      label: "Perkuliahan",
      href: "/mahasiswa/perkuliahan",
      icon: RiBookOpenLine,
      activeIcon: RiBookOpenFill,
      dock: true,
      ready: true,
    },
    {
      label: "Tugas",
      href: "/mahasiswa/tugas",
      icon: RiTaskLine,
      activeIcon: RiTaskFill,
      dock: true,
      ready: true,
    },
    {
      label: "Kuis & Ujian",
      href: "/mahasiswa/kuis",
      icon: RiTimerLine,
      activeIcon: RiTimerFill,
      ready: true,
    },
    {
      label: "Absensi",
      href: "/mahasiswa/absensi",
      icon: RiQrScan2Line,
      activeIcon: RiQrScan2Fill,
      dock: true,
      ready: true,
    },
    {
      label: "EDOM",
      href: "/mahasiswa/edom",
      icon: RiSurveyLine,
      activeIcon: RiSurveyFill,
      ready: true,
    },
    {
      label: "Pengumuman",
      href: "/pengumuman",
      icon: RiMegaphoneLine,
      activeIcon: RiMegaphoneFill,
      ready: true,
    },
    {
      label: "Kalender",
      href: "/kalender",
      icon: RiCalendarEventLine,
      activeIcon: RiCalendarEventFill,
      ready: true,
    },
  ],
  dosen: [
    {
      label: "Dashboard",
      href: "/dosen",
      icon: RiDashboardLine,
      activeIcon: RiDashboardFill,
      dock: true,
      exact: true,
      ready: true,
    },
    {
      label: "Kelas Saya",
      href: "/dosen/kelas",
      icon: RiPresentationLine,
      activeIcon: RiPresentationFill,
      dock: true,
      ready: true,
    },
    {
      label: "Perwalian",
      href: "/dosen/perwalian",
      icon: RiUserStarLine,
      activeIcon: RiUserStarFill,
      dock: true,
      ready: true,
    },
    {
      label: "Pengumuman",
      href: "/pengumuman",
      icon: RiMegaphoneLine,
      activeIcon: RiMegaphoneFill,
      dock: true,
      ready: true,
    },
    {
      label: "Kalender",
      href: "/kalender",
      icon: RiCalendarEventLine,
      activeIcon: RiCalendarEventFill,
      ready: true,
    },
  ],
  admin: [
    {
      label: "Dashboard",
      href: "/admin",
      icon: RiDashboardLine,
      activeIcon: RiDashboardFill,
      dock: true,
      exact: true,
      ready: true,
    },
    {
      label: "Periode",
      href: "/admin/periode",
      icon: RiCalendarScheduleLine,
      activeIcon: RiCalendarScheduleFill,
      dock: true,
      ready: true,
    },
    { label: "Prodi", href: "/admin/prodi", icon: RiBuilding2Line, activeIcon: RiBuilding2Fill, ready: true },
    {
      label: "Mata Kuliah",
      href: "/admin/mata-kuliah",
      icon: RiStackLine,
      activeIcon: RiStackFill,
      dock: true,
      ready: true,
    },
    {
      label: "Kelas",
      href: "/admin/kelas",
      icon: RiPresentationLine,
      activeIcon: RiPresentationFill,
      ready: true,
    },
    {
      label: "Pengguna",
      href: "/admin/pengguna",
      icon: RiGroupLine,
      activeIcon: RiGroupFill,
      dock: true,
      ready: true,
    },
    {
      label: "KRS",
      href: "/admin/krs",
      icon: RiFileList3Line,
      activeIcon: RiFileList3Fill,
      ready: true,
    },
    {
      label: "Legalisir",
      href: "/admin/legalisir",
      icon: RiFileShield2Line,
      activeIcon: RiFileShield2Fill,
      ready: true,
    },
    {
      label: "EDOM",
      href: "/admin/edom",
      icon: RiSurveyLine,
      activeIcon: RiSurveyFill,
      ready: true,
    },
    {
      label: "Aturan Akademik",
      href: "/admin/aturan",
      icon: RiScales3Line,
      activeIcon: RiScales3Fill,
      ready: true,
    },
    {
      label: "Log Aktivitas",
      href: "/admin/log",
      icon: RiHistoryLine,
      activeIcon: RiHistoryFill,
      ready: true,
    },
    {
      label: "Pengumuman",
      href: "/admin/pengumuman",
      icon: RiMegaphoneLine,
      activeIcon: RiMegaphoneFill,
      dock: true,
      ready: true,
    },
    {
      label: "Kalender",
      href: "/kalender",
      icon: RiCalendarEventLine,
      activeIcon: RiCalendarEventFill,
      ready: true,
    },
  ],
};

export function isNavActive(pathname: string, item: NavItem): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

/** Menu yang boleh dirender untuk sebuah peran — hanya halaman yang sudah siap. */
export function visibleNav(role: UserRole): NavItem[] {
  return navByRole[role].filter((item) => item.ready);
}

/** Apakah path internal menuju halaman yang sudah siap (dipakai untuk link notifikasi dsb.). */
export function isReadyPath(path: string): boolean {
  const clean = path.split(/[?#]/)[0] ?? path;
  return Object.values(navByRole).some((items) =>
    items.some((i) => i.ready && (clean === i.href || (!i.exact && clean.startsWith(`${i.href}/`)))),
  );
}
