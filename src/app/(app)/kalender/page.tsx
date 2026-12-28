import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { CalendarView, EventForm } from "@/features/calendar";
import { getCalendar } from "@/features/calendar/queries";
import { monthKey } from "@/features/calendar/rules";
import { requireProfile } from "@/lib/auth";

export const metadata: Metadata = { title: "Kalender Akademik" };

export default async function CalendarPage({ searchParams }: PageProps<"/kalender">) {
  const profile = await requireProfile();
  const { bulan } = await searchParams;
  const { ym, weeks, items, today } = await getCalendar(profile, bulan);
  const isAdmin = profile.role === "admin";
  const inMonth = today.startsWith(monthKey(ym));

  return (
    <div className="space-y-6">
      <PageHeader
        image="kampus-malam"
        title="Kalender akademik"
        description={
          isAdmin
            ? "Atur agenda akademik, ujian, dan libur kampus."
            : "Agenda kampus beserta tenggat tugas dan kuis Anda."
        }
      />
      <CalendarView ym={ym} weeks={weeks} items={items} today={today} canManage={isAdmin} />
      {isAdmin && (
        <div className="max-w-md">
          <EventForm defaultDate={inMonth ? today : `${monthKey(ym)}-01`} />
        </div>
      )}
    </div>
  );
}
