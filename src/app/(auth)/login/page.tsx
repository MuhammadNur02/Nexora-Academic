import type { Metadata } from "next";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { env } from "@/config/env";
import { siteConfig } from "@/config/site";
import { LoginForm } from "@/features/auth";

export const metadata: Metadata = { title: "Masuk" };

export default function LoginPage() {
  return (
    <div className="w-full space-y-5">
      <div className="animate-fade-up space-y-2 pb-1">
        <h1 className="text-[32px] leading-tight font-medium tracking-[-0.015em] lg:text-[36px]">
          Selamat datang kembali
        </h1>
        <p className="text-[15px] text-muted-foreground">Silakan masuk menggunakan email kampus Anda.</p>
      </div>
      <div className="animate-fade-up [animation-delay:60ms]">
        {/* useSearchParams (?next=) adalah data request → wajib di dalam Suspense */}
        <Suspense fallback={<LoginFormSkeleton />}>
          <LoginForm />
        </Suspense>
      </div>
      <p className="animate-fade-up rounded-2xl border border-gold/25 bg-gold/6 p-4 text-[13px] leading-normal text-foreground [animation-delay:120ms]">
        Belum memiliki akun atau lupa email kampus? Silakan hubungi BAAK {siteConfig.university}.
      </p>

      {env.NEXT_PUBLIC_DEMO_MODE && (
        <div className="animate-fade-up rounded-2xl border border-border bg-card p-4 text-[13px] text-muted-foreground [animation-delay:180ms]">
          <p className="mb-2 flex items-center gap-2 font-semibold text-foreground">
            <span className="inline-flex h-5 items-center rounded-full bg-gold px-2 text-[11px] font-bold tracking-[0.08em] text-ink uppercase">
              Demo
            </span>
            Akun uji coba
          </p>
          <p className="font-mono text-[12px] leading-relaxed">
            mahasiswa.demo@{siteConfig.emailDomain} · dosen.demo@{siteConfig.emailDomain}. Kata sandi
            diberikan oleh pengelola demo.
          </p>
        </div>
      )}
    </div>
  );
}

function LoginFormSkeleton() {
  return (
    <div className="space-y-4" aria-hidden>
      <Skeleton className="h-16 rounded-xl" />
      <Skeleton className="h-16 rounded-xl" />
      <Skeleton className="mt-2 h-11 rounded-full" />
    </div>
  );
}
