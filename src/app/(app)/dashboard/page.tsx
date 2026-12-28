import { redirect } from "next/navigation";

import { roleHome } from "@/config/nav";
import { requireProfile } from "@/lib/auth";

/** Titik masuk netral: arahkan ke dashboard sesuai peran sesi saat ini. */
export default async function DashboardRedirect() {
  const profile = await requireProfile();
  redirect(roleHome[profile.role]);
}
