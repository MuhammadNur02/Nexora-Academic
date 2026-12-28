"use client";

import { RiCameraOffLine, RiErrorWarningLine, RiKeyboardBoxLine, RiQrScan2Line } from "@remixicon/react";
import { cn } from "cn";
import { AnimatePresence, motion } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { shake } from "@/lib/motion";

import { checkInAction, type CheckInResult } from "../actions";
import { CheckInSuccess } from "./check-in-success";
import { parseTokenFromScan, TOKEN_PATTERN } from "../schemas";

type Mode = "token" | "qr";

export function CheckInPanel() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<Mode>("token");
  const [code, setCode] = useState("");
  const [result, setResult] = useState<CheckInResult | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [pending, startTransition] = useTransition();
  const autoSubmitted = useRef(false);

  function submit(token: string, method: Mode) {
    if (pending) return;
    startTransition(async () => {
      const res = await checkInAction({ token, method });
      if (!res.ok) {
        setResult({ ok: false, code: "UNKNOWN", message: res.error });
        setShakeKey((k) => k + 1);
        return;
      }
      setResult(res.data);
      if (!res.data.ok) {
        setShakeKey((k) => k + 1);
        setCode("");
      }
    });
  }

  // QR berisi URL …/check-in?token=XXXXXX → langsung kirim sekali
  useEffect(() => {
    const t = parseTokenFromScan(searchParams.get("token") ?? "");
    if (t && !autoSubmitted.current) {
      autoSubmitted.current = true;
      router.replace("/mahasiswa/absensi/check-in"); // buang token dari URL/riwayat
      submit(t, "qr");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- hanya saat mount
  }, []);

  if (result?.ok) return <CheckInSuccess meeting={result.meeting ?? null} />;

  return (
    <div className="space-y-6">
      <div
        role="radiogroup"
        aria-label="Metode check-in"
        className="flex w-fit gap-1 rounded-full bg-surface-muted p-1"
      >
        {(
          [
            { m: "token", label: "Kode", icon: RiKeyboardBoxLine },
            { m: "qr", label: "Pindai QR", icon: RiQrScan2Line },
          ] as const
        ).map(({ m, label, icon: Icon }) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={mode === m}
            onClick={() => setMode(m)}
            className={cn(
              "flex h-9 items-center gap-1.5 rounded-full px-4 text-[14px] font-medium transition-colors outline-none focus-visible:ring-4 focus-visible:ring-ring/20",
              mode === m
                ? "bg-surface text-foreground shadow-card"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon size={16} aria-hidden />
            {label}
          </button>
        ))}
      </div>

      {mode === "token" ? (
        <form
          method="post"
          onSubmit={(e) => {
            e.preventDefault();
            if (code.length === 6) submit(code, "token");
          }}
          className="flex flex-col items-center gap-5"
        >
          <motion.div key={shakeKey} animate={shakeKey ? shake : undefined}>
            <label htmlFor="token" className="sr-only">
              Kode absensi 6 karakter
            </label>
            <InputOTP
              id="token"
              maxLength={6}
              pattern={TOKEN_PATTERN}
              value={code}
              onChange={(v) => {
                setResult(null);
                setCode(v.toUpperCase());
              }}
              onComplete={(v: string) => submit(v.toUpperCase(), "token")}
              inputMode="text"
              autoCapitalize="characters"
              autoComplete="one-time-code"
              disabled={pending}
              autoFocus
            >
              <InputOTPGroup className="gap-2">
                {Array.from({ length: 6 }, (_, i) => (
                  <InputOTPSlot
                    key={i}
                    index={i}
                    className="size-12 rounded-xl border-0 bg-surface-muted font-mono text-xl font-semibold first:rounded-xl last:rounded-xl sm:size-14"
                  />
                ))}
              </InputOTPGroup>
            </InputOTP>
          </motion.div>
          <p className="text-[13px] text-muted-foreground">
            Masukkan kode yang ditampilkan dosen. Huruf besar dan kecil tidak dibedakan.
          </p>
          <Button
            type="submit"
            size="lg"
            className="w-full max-w-xs"
            loading={pending}
            disabled={code.length !== 6}
          >
            Check-in
          </Button>
        </form>
      ) : (
        <QrScanner paused={pending} onToken={(t) => submit(t, "qr")} onFallback={() => setMode("token")} />
      )}

      <AnimatePresence>
        {result && !result.ok && (
          <motion.p
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            role="alert"
            className={cn(
              "flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-center text-[14px]",
              result.code === "ALREADY" ? "bg-info-soft text-info" : "bg-danger-soft text-destructive",
            )}
          >
            <RiErrorWarningLine size={18} aria-hidden className="shrink-0" />
            {result.message}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

function QrScanner({
  onToken,
  onFallback,
  paused,
}: {
  onToken: (token: string) => void;
  onFallback: () => void;
  paused: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  // Hanya dirender di client (setelah user memilih tab Scan) → aman membaca navigator di initializer
  const [status, setStatus] = useState<"starting" | "scanning" | "denied" | "unsupported">(() =>
    "mediaDevices" in navigator ? "starting" : "unsupported",
  );
  const [hint, setHint] = useState<string | null>(null);
  const pausedRef = useRef(paused);
  const onTokenRef = useRef(onToken);
  useEffect(() => {
    pausedRef.current = paused;
    onTokenRef.current = onToken;
  });
  const lastRef = useRef<string | null>(null);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let cancelled = false;
    if (!("mediaDevices" in navigator)) return;
    // Lazy import: library QR hanya dimuat saat tab Scan dibuka
    void import("@zxing/browser")
      .then(async ({ BrowserQRCodeReader }) => {
        const reader = new BrowserQRCodeReader(undefined, { delayBetweenScanAttempts: 250 });
        const controls = await reader.decodeFromConstraints(
          { video: { facingMode: "environment" } },
          videoRef.current ?? undefined,
          (res) => {
            if (!res || pausedRef.current) return;
            const text = res.getText();
            if (text === lastRef.current) return;
            lastRef.current = text;
            const token = parseTokenFromScan(text);
            if (token) onTokenRef.current(token);
            else setHint("QR bukan kode absensi Nexora Academic");
          },
        );
        if (cancelled) controls.stop();
        else {
          stop = () => controls.stop();
          setStatus("scanning");
        }
      })
      .catch(() => !cancelled && setStatus("denied"));
    return () => {
      cancelled = true;
      stop?.();
    };
  }, []);

  if (status === "denied" || status === "unsupported") {
    return (
      <div className="flex flex-col items-center gap-3 rounded-3xl bg-surface-muted p-8 text-center">
        <RiCameraOffLine size={36} aria-hidden className="text-muted-foreground" />
        <p className="font-semibold">
          {status === "denied" ? "Akses kamera ditolak" : "Kamera tidak didukung di perangkat ini"}
        </p>
        <p className="text-[13px] text-muted-foreground">
          Izinkan kamera di pengaturan browser, atau masukkan kode secara manual.
        </p>
        <Button variant="outline" onClick={onFallback}>
          <RiKeyboardBoxLine aria-hidden />
          Masukkan kode
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-3xl bg-black">
        <video ref={videoRef} className="size-full object-cover" muted playsInline />
        <div aria-hidden className="pointer-events-none absolute inset-10">
          {[
            "top-0 left-0 border-t-4 border-l-4 rounded-tl-2xl",
            "top-0 right-0 border-t-4 border-r-4 rounded-tr-2xl",
            "bottom-0 left-0 border-b-4 border-l-4 rounded-bl-2xl",
            "right-0 bottom-0 border-r-4 border-b-4 rounded-br-2xl",
          ].map((c) => (
            <span key={c} className={cn("absolute size-10 border-gold", c)} />
          ))}
          {status === "scanning" && (
            <span className="absolute inset-x-3 h-0.5 animate-scanline rounded-full bg-gold shadow-[0_0_16px_2px_var(--accent-gold)]" />
          )}
        </div>
        {status === "starting" && (
          <p className="absolute inset-0 flex items-center justify-center text-[14px] text-white/80">
            Menyalakan kamera…
          </p>
        )}
      </div>
      <p className="text-center text-[13px] text-muted-foreground" aria-live="polite">
        {hint ?? "Arahkan kamera ke kode QR di layar dosen."}
      </p>
    </div>
  );
}
