"use client";

import { RiShieldCheckLine, RiShieldKeyholeLine } from "@remixicon/react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";

import { ConfirmAction } from "@/components/shared/confirm-action";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";

type Factor = { id: string; createdAt: string };
type Enrollment = { factorId: string; qr: string; secret: string };

const disabledMsg = (m: string) =>
  /disabled/i.test(m) ? "2FA belum diaktifkan di server autentikasi. Hubungi admin sistem." : m;

/** Verifikasi dua langkah (TOTP) via Supabase Auth MFA: aktifkan (QR + kode), lalu login meminta kode. */
export function TwoFactorCard() {
  const router = useRouter();
  const [factor, setFactor] = useState<Factor | null | undefined>(undefined);
  const [enroll, setEnroll] = useState<Enrollment | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    let alive = true;
    void createClient()
      .auth.mfa.listFactors()
      .then(({ data }) => {
        if (!alive) return;
        const f = data?.totp.find((x) => x.status === "verified");
        setFactor(f ? { id: f.id, createdAt: f.created_at } : null);
      });
    return () => {
      alive = false;
    };
  }, []);

  function start() {
    setError(null);
    startTransition(async () => {
      const mfa = createClient().auth.mfa;
      // Bersihkan pendaftaran lama yang tak pernah diverifikasi
      const { data: list } = await mfa.listFactors();
      for (const f of list?.all ?? []) {
        if (f.status === "unverified") await mfa.unenroll({ factorId: f.id });
      }
      const { data, error: e } = await mfa.enroll({ factorType: "totp", friendlyName: "Nexora Academic" });
      if (e || !data) {
        setError(disabledMsg(e?.message ?? "Gagal memulai pendaftaran"));
        return;
      }
      setEnroll({ factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
    });
  }

  function verify(value: string) {
    if (!enroll || value.length !== 6) return;
    setError(null);
    startTransition(async () => {
      const { error: e } = await createClient().auth.mfa.challengeAndVerify({
        factorId: enroll.factorId,
        code: value,
      });
      if (e) {
        setCode("");
        setError(
          e.code === "mfa_verification_failed"
            ? "Kode salah atau kedaluwarsa. Coba kode terbaru."
            : e.message,
        );
        return;
      }
      setFactor({ id: enroll.factorId, createdAt: new Date().toISOString() });
      setEnroll(null);
      setCode("");
      toast.success("Verifikasi dua langkah aktif");
      router.refresh();
    });
  }

  if (factor === undefined) {
    return <p className="text-[13px] text-muted-foreground">Memeriksa status verifikasi dua langkah…</p>;
  }

  if (factor) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <span
            aria-hidden
            className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-success-soft text-success"
          >
            <RiShieldCheckLine size={18} />
          </span>
          <div>
            <p className="text-[14px] font-semibold">Aktif · aplikasi autentikator</p>
            <p className="text-[12px] text-muted-foreground">
              Sejak {formatDate(factor.createdAt)}. Setiap login meminta kode 6 digit.
            </p>
          </div>
        </div>
        <ConfirmAction
          trigger={
            <Button variant="outline" size="sm">
              Nonaktifkan
            </Button>
          }
          title="Nonaktifkan verifikasi dua langkah?"
          description="Akun hanya dilindungi kata sandi. Anda bisa mengaktifkannya lagi kapan saja."
          confirmLabel="Nonaktifkan"
          successMessage="Verifikasi dua langkah dinonaktifkan"
          onConfirm={async () => {
            const { error: e } = await createClient().auth.mfa.unenroll({ factorId: factor.id });
            if (e) return { ok: false, error: e.message };
            setFactor(null);
            router.refresh();
            return { ok: true };
          }}
        />
      </div>
    );
  }

  if (enroll) {
    return (
      <div className="space-y-4">
        <ol className="list-decimal space-y-1 pl-5 text-[13px] text-muted-foreground">
          <li>Pindai kode QR dengan aplikasi autentikator (Google/Microsoft Authenticator, 2FAS, dsb.).</li>
          <li>Masukkan 6 digit kode yang muncul untuk menyelesaikan aktivasi.</li>
        </ol>
        <div className="flex flex-wrap items-start gap-5">
          {/* QR dari Supabase berupa data URL SVG — next/image tidak diperlukan */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={enroll.qr}
            alt="Kode QR untuk aplikasi autentikator"
            width={168}
            height={168}
            className="rounded-xl border border-border bg-white p-2"
          />
          <div className="min-w-0 flex-1 space-y-3">
            <div>
              <p className="text-[12px] font-medium text-muted-foreground">
                Tidak bisa memindai? Masukkan kunci ini:
              </p>
              <code className="mt-1 block rounded-lg bg-surface-muted px-3 py-2 font-mono text-[13px] break-all select-all">
                {enroll.secret}
              </code>
            </div>
            <form
              noValidate
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                verify(code);
              }}
            >
              <label htmlFor="totp-code" className="text-[13px] font-medium">
                Kode dari aplikasi
              </label>
              <InputOTP
                id="totp-code"
                maxLength={6}
                inputMode="numeric"
                pattern="^[0-9]*$"
                value={code}
                onChange={setCode}
                onComplete={verify}
                disabled={pending}
              >
                <InputOTPGroup>
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <InputOTPSlot key={i} index={i} />
                  ))}
                </InputOTPGroup>
              </InputOTP>
              {error && (
                <p role="alert" className="text-[13px] text-destructive">
                  {error}
                </p>
              )}
              <div className="flex gap-2">
                <Button type="submit" size="sm" loading={pending} disabled={code.length !== 6}>
                  Aktifkan
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={pending}
                  onClick={() => {
                    void createClient().auth.mfa.unenroll({ factorId: enroll.factorId });
                    setEnroll(null);
                    setCode("");
                    setError(null);
                  }}
                >
                  Batal
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <span
            aria-hidden
            className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground"
          >
            <RiShieldKeyholeLine size={18} />
          </span>
          <div>
            <p className="text-[14px] font-semibold">Belum aktif</p>
            <p className="text-[12px] text-muted-foreground">
              Tambahkan kode dari aplikasi autentikator saat login agar akun tetap aman walau kata sandi
              bocor.
            </p>
          </div>
        </div>
        <Button size="sm" onClick={start} loading={pending}>
          Aktifkan 2FA
        </Button>
      </div>
      {error && (
        <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-[13px] text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
