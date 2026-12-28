"use client";

import { RiShieldKeyholeLine } from "@remixicon/react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { createClient } from "@/lib/supabase/client";

import { logoutAction } from "../actions";

/** Langkah kedua login: kode 6 digit dari aplikasi autentikator (Supabase MFA TOTP → sesi AAL2). */
export function MfaVerifyForm({ next }: { next: string }) {
  const router = useRouter();
  const [factorId, setFactorId] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    let alive = true;
    void createClient()
      .auth.mfa.listFactors()
      .then(({ data, error: e }) => {
        if (!alive) return;
        const totp = data?.totp.find((f) => f.status === "verified");
        if (e || !totp) setError("Faktor autentikator tidak ditemukan. Masuk ulang atau hubungi BAAK.");
        else setFactorId(totp.id);
      });
    return () => {
      alive = false;
    };
  }, []);

  function verify(value: string) {
    if (!factorId || value.length !== 6) return;
    setError(null);
    startTransition(async () => {
      const { error: e } = await createClient().auth.mfa.challengeAndVerify({ factorId, code: value });
      if (e) {
        setCode("");
        setError(e.code === "mfa_verification_failed" ? "Kode salah atau sudah kedaluwarsa." : e.message);
        return;
      }
      router.replace(next);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <span aria-hidden className="flex size-12 items-center justify-center rounded-2xl bg-ink text-gold">
          <RiShieldKeyholeLine size={22} />
        </span>
        <h1 className="text-[32px] leading-tight font-medium tracking-[-0.015em]">Verifikasi dua langkah</h1>
        <p className="text-[15px] text-muted-foreground">
          Buka aplikasi autentikator (Google Authenticator, Microsoft Authenticator, dsb.) lalu masukkan 6
          digit kode untuk Nexora Academic.
        </p>
      </div>
      <form
        noValidate
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          verify(code);
        }}
      >
        <label htmlFor="mfa-code" className="text-[13px] font-medium">
          Kode verifikasi
        </label>
        <InputOTP
          id="mfa-code"
          maxLength={6}
          inputMode="numeric"
          pattern="^[0-9]*$"
          autoFocus
          value={code}
          onChange={setCode}
          onComplete={verify}
          disabled={pending || !factorId}
          aria-invalid={Boolean(error) || undefined}
        >
          <InputOTPGroup>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <InputOTPSlot key={i} index={i} className="size-12 text-[18px]" />
            ))}
          </InputOTPGroup>
        </InputOTP>
        {error && (
          <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-[13px] text-destructive">
            {error}
          </p>
        )}
        <Button
          type="submit"
          className="h-12 w-full rounded-full"
          loading={pending}
          disabled={code.length !== 6}
        >
          Verifikasi & masuk
        </Button>
      </form>
      <form action={logoutAction}>
        <Button type="submit" variant="ghost" className="w-full">
          Masuk dengan akun lain
        </Button>
      </form>
    </div>
  );
}
