import type { ReactNode } from "react";

import { requireProfile } from "@/lib/auth";
import { semesterWeek } from "@/lib/schedule";
import { createClient } from "@/lib/supabase/server";

import { AppSidebar, type SidebarPeriod } from "./app-sidebar";
import { FloatingHeader } from "./floating-header";
import { MobileDock } from "./mobile-dock";
import type { ShellUser } from "./user-menu";

/**
 * Kerangka aplikasi terautentikasi. Membaca sesi (cookies) → wajib dirender di dalam <Suspense>
 * (Cache Components). Guard peran dilakukan per segmen oleh <RoleGate>.
 */
export async function AppShell({ children }: { children: ReactNode }) {
  const profile = await requireProfile();
  const supabase = await createClient();
  const { data: period } = await supabase
    .from("academic_periods")
    .select("name, start_date")
    .eq("is_active", true)
    .maybeSingle();

  const idNumber =
    profile.role === "mahasiswa" ? profile.nim : profile.role === "dosen" ? profile.nidn : null;
  const user: ShellUser = {
    id: profile.id,
    fullName: profile.full_name,
    email: profile.email,
    avatarUrl: profile.avatar_url,
    role: profile.role,
    subtitle: [idNumber, profile.study_program_name].filter(Boolean).join(" · ") || null,
  };

  const sidebarPeriod: SidebarPeriod | null = period
    ? { name: period.name, week: currentWeek(period.start_date), totalWeeks: 16 }
    : null;

  return (
    <div className="flex min-h-dvh bg-background">
      <AppSidebar role={profile.role} period={sidebarPeriod} />
      <div className="relative isolate flex min-w-0 flex-1 flex-col">
        <FloatingHeader user={user} periodName={period?.name ?? null} />
        <main id="konten" className="w-full max-w-[1400px] flex-1 px-4 pt-5 pb-32 md:px-8 md:pt-8 md:pb-12">
          {children}
        </main>
      </div>
      <MobileDock role={profile.role} />
    </div>
  );
}

/** Dipisah dari komponen: waktu sekarang dibaca saat request, bukan saat render murni. */
function currentWeek(startDate: string) {
  return semesterWeek(startDate, Date.now());
}
