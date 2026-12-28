import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { MfaVerifyForm } from "@/features/auth";
import { safeNextPath } from "@/features/auth/schemas";
import { getUserResilient } from "@/lib/supabase/get-user";
import { isMfaPending } from "@/lib/supabase/mfa";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Verifikasi Dua Langkah" };

export default function MfaVerifyPage({ searchParams }: PageProps<"/verifikasi-2fa">) {
  // Data request (cookies) → wajib di dalam Suspense (cacheComponents)
  return (
    <Suspense fallback={<p className="text-[14px] text-muted-foreground">Memuat…</p>}>
      <MfaVerify searchParams={searchParams} />
    </Suspense>
  );
}

async function MfaVerify({ searchParams }: Pick<PageProps<"/verifikasi-2fa">, "searchParams">) {
  const supabase = await createClient();
  const user = await getUserResilient(supabase);
  if (!user) redirect("/login");
  const { next } = await searchParams;
  const target = safeNextPath(typeof next === "string" ? next : null) ?? "/dashboard";
  if (!(await isMfaPending(supabase, user))) redirect(target);
  return <MfaVerifyForm next={target} />;
}
