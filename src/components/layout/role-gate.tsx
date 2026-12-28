import type { ReactNode } from "react";

import type { UserRole } from "@/config/nav";
import { requireRole } from "@/lib/auth";

/**
 * Guard peran untuk satu segmen route (pengganti cek peran di middleware — Next 16 proxy hanya cek sesi).
 * Lapis pertahanan UI; otorisasi sesungguhnya tetap di RLS & server action.
 */
export async function RoleGate({ allow, children }: { allow: UserRole | UserRole[]; children: ReactNode }) {
  await requireRole(allow);
  return children;
}
