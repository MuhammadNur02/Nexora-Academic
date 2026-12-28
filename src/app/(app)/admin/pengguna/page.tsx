import type { Metadata } from "next";
import Form from "next/form";
import { z } from "zod";

import { SegmentedLinks } from "@/components/shared/segmented-links";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AdminPageHeader, UserManager } from "@/features/admin";
import { getLecturerOptions, getProgramOptions, getUsers } from "@/features/admin/queries";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Pengguna" };

const roleSchema = z.enum(["semua", "mahasiswa", "dosen", "admin"]).catch("semua");
const LABEL = { semua: "Semua", mahasiswa: "Mahasiswa", dosen: "Dosen", admin: "Admin" } as const;

export default async function AdminUsersPage({ searchParams }: PageProps<"/admin/pengguna">) {
  await requireRole("admin");
  const sp = await searchParams;
  const role = roleSchema.parse(Array.isArray(sp.peran) ? sp.peran[0] : sp.peran);
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q)?.slice(0, 80) ?? "";
  const [users, programs, lecturers] = await Promise.all([
    getUsers({ role, q }),
    getProgramOptions(),
    getLecturerOptions(),
  ]);
  const qs = (r: string) => {
    const p = new URLSearchParams();
    if (r !== "semua") p.set("peran", r);
    if (q) p.set("q", q);
    const s = p.toString();
    return s ? `/admin/pengguna?${s}` : "/admin/pengguna";
  };
  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Pengguna"
        description="Akun mahasiswa, dosen, dan admin; plotting dosen wali."
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedLinks
          label="Filter peran"
          items={(Object.keys(LABEL) as (keyof typeof LABEL)[]).map((r) => ({
            label: LABEL[r],
            href: qs(r),
            active: r === role,
          }))}
        />
        <Form action="/admin/pengguna" className="flex gap-2">
          {role !== "semua" && <input type="hidden" name="peran" value={role} />}
          <Input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Nama, email, NIM, NIDN"
            aria-label="Cari pengguna"
            className="w-64"
          />
          <Button type="submit" variant="secondary">
            Cari
          </Button>
        </Form>
      </div>
      <UserManager users={users} programs={programs} lecturers={lecturers} />
    </div>
  );
}
