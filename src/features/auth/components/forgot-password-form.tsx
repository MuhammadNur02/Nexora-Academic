"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { RiArrowLeftLine, RiArrowRightLine, RiMailCheckLine, RiMailLine } from "@remixicon/react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { formatTime } from "@/lib/format";
import { spring } from "@/lib/motion";

import { requestPasswordResetAction } from "../actions";
import { forgotPasswordSchema, type ForgotPasswordInput } from "../schemas";

export function ForgotPasswordForm() {
  const [pending, startTransition] = useTransition();
  const [sent, setSent] = useState<{ email: string; at: string } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    startTransition(async () => {
      const res = await requestPasswordResetAction(values);
      if (!res.ok) {
        setFormError(res.error);
        return;
      }
      setSent({ email: values.email, at: formatTime(new Date()) });
    });
  });

  return (
    <div className="space-y-5">
      <AnimatePresence mode="wait" initial={false}>
        {sent ? (
          <motion.div
            key="sent"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={spring.smooth}
            className="space-y-5"
          >
            <div className="space-y-2">
              <h1 className="font-display text-[30px] leading-tight font-medium sm:text-[36px]">
                Cek email Anda
              </h1>
              <p className="text-[15px] text-muted-foreground">
                Jika <strong className="font-semibold text-foreground">{sent.email}</strong> terdaftar, tautan
                atur ulang sudah kami kirim ke alamat tersebut.
              </p>
            </div>
            <div role="status" className="space-y-3 rounded-2xl bg-success-soft p-5">
              <p className="flex items-center gap-2.5 text-[14px] font-semibold text-success">
                <span className="flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <RiMailCheckLine size={18} aria-hidden />
                </span>
                Permintaan dikirim pukul {sent.at}
              </p>
              <p className="text-[13px] text-foreground">
                Buka tautan dari perangkat ini atau perangkat lain. Setelah kata sandi baru disimpan, masuk
                kembali dengan email kampus Anda.
              </p>
            </div>
            <Button asChild size="lg" className="w-full rounded-full">
              <Link href="/login">
                Kembali ke halaman masuk
                <RiArrowRightLine aria-hidden />
              </Link>
            </Button>
            <p className="rounded-2xl border border-gold/25 bg-gold/[0.06] p-4 text-[13px]">
              Tidak ada di kotak masuk? Periksa folder Spam atau Promosi.{" "}
              <button
                type="button"
                onClick={() => setSent(null)}
                className="font-semibold text-brand underline-offset-2 hover:underline"
              >
                Kirim ulang
              </button>
            </p>
          </motion.div>
        ) : (
          <motion.div key="form" exit={{ opacity: 0 }} className="space-y-6">
            <div className="space-y-2">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand hover:underline"
              >
                <RiArrowLeftLine size={14} aria-hidden />
                Kembali ke halaman masuk
              </Link>
              <h1 className="font-display text-[30px] leading-tight font-medium sm:text-[36px]">
                Atur ulang kata sandi
              </h1>
              <p className="text-[15px] text-muted-foreground">
                Masukkan email kampus Anda. Kami kirim tautan untuk membuat kata sandi baru.
              </p>
            </div>
            <form method="post" onSubmit={onSubmit} noValidate className="space-y-5">
              <Field data-invalid={Boolean(errors.email) || undefined}>
                <FieldLabel htmlFor="email">Email kampus</FieldLabel>
                <div className="relative">
                  <RiMailLine
                    size={18}
                    aria-hidden
                    className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground"
                  />
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    placeholder="nama@nexora.ac.id"
                    className="h-12 pl-10"
                    aria-invalid={Boolean(errors.email) || undefined}
                    {...form.register("email")}
                  />
                </div>
                <FieldError errors={[errors.email]} />
              </Field>
              {formError && (
                <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-[13px] text-destructive">
                  {formError}
                </p>
              )}
              <Button type="submit" size="lg" className="w-full rounded-full" loading={pending}>
                Kirim tautan atur ulang
                <RiArrowRightLine aria-hidden />
              </Button>
            </form>
            <p className="rounded-2xl border border-gold/25 bg-gold/[0.06] p-4 text-[13px]">
              Tidak bisa membuka email kampus? Hubungi BAAK untuk verifikasi identitas dan pemulihan akun.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
