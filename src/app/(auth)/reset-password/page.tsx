import type { Metadata } from "next";

import { ResetPasswordForm } from "@/features/auth";

export const metadata: Metadata = { title: "Buat Kata Sandi Baru" };

export default function ResetPasswordPage() {
  return (
    <div className="w-full animate-fade-up">
      <div className="mb-8 space-y-2">
        <h1 className="font-display text-[30px] leading-tight font-medium sm:text-[36px]">
          Buat kata sandi baru
        </h1>
        <p className="text-[15px] text-muted-foreground">
          Setelah disimpan, Anda langsung masuk ke dashboard.
        </p>
      </div>
      <ResetPasswordForm />
    </div>
  );
}
