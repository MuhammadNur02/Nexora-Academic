"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { RiArrowRightLine, RiEyeLine, RiEyeOffLine, RiLockLine, RiMailLine } from "@remixicon/react";
import { motion } from "motion/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useSyncExternalStore, useTransition } from "react";
import { useForm } from "react-hook-form";

import { AnimatedRemixIcon } from "@/components/icons/animated-remix-icon";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { shake } from "@/lib/motion";

import { loginAction } from "../actions";
import { loginSchema, type LoginInput } from "../schemas";

const noopSubscribe = () => () => {};

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  // true hanya setelah hydrate — dipakai E2E agar tidak submit sebelum JS siap (submit native)
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const [formError, setFormError] = useState<string | null>(() =>
    searchParams.get("galat") === "tautan-kedaluwarsa"
      ? "Tautan sudah kedaluwarsa atau tidak valid. Minta tautan reset baru."
      : null,
  );
  const [showPassword, setShowPassword] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);

  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", next: searchParams.get("next") ?? undefined },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    startTransition(async () => {
      const res = await loginAction(values);
      if (!res.ok) {
        setFormError(res.error);
        setShakeKey((k) => k + 1);
        for (const [field, messages] of Object.entries(res.fieldErrors ?? {})) {
          if (field === "email" || field === "password") form.setError(field, { message: messages[0] });
        }
        return;
      }
      router.replace(res.data.redirectTo);
      router.refresh();
    });
  });

  return (
    <motion.form
      key={shakeKey}
      animate={shakeKey ? shake : undefined}
      method="post"
      data-hydrated={hydrated || undefined}
      onSubmit={onSubmit}
      noValidate
      className="space-y-5"
    >
      <FieldGroup className="gap-5">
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
              autoComplete="username"
              inputMode="email"
              placeholder="nama@nexora.ac.id"
              className="h-12 rounded-xl pl-10"
              aria-invalid={Boolean(errors.email) || undefined}
              aria-describedby={errors.email ? "email-error" : undefined}
              {...form.register("email")}
            />
          </div>
          <FieldError id="email-error" errors={[errors.email]} />
        </Field>

        <Field data-invalid={Boolean(errors.password) || undefined}>
          <div className="flex items-center justify-between">
            <FieldLabel htmlFor="password">Kata sandi</FieldLabel>
            <Link href="/lupa-password" className="text-[13px] font-semibold text-brand hover:underline">
              Lupa kata sandi?
            </Link>
          </div>
          <div className="relative">
            <RiLockLine
              size={18}
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="••••••••"
              className="h-12 rounded-xl pr-11 pl-10"
              aria-invalid={Boolean(errors.password) || undefined}
              aria-describedby={errors.password ? "password-error" : undefined}
              {...form.register("password")}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="absolute top-1/2 right-1 -translate-y-1/2"
              aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((v) => !v)}
            >
              {showPassword ? <RiEyeOffLine aria-hidden /> : <RiEyeLine aria-hidden />}
            </Button>
          </div>
          <FieldError id="password-error" errors={[errors.password]} />
        </Field>
      </FieldGroup>

      {formError && (
        <p
          role="alert"
          aria-live="polite"
          className="rounded-xl bg-danger-soft px-4 py-3 text-[13px] text-destructive"
        >
          {formError}
        </p>
      )}

      <motion.div whileHover="hover">
        <Button type="submit" size="lg" className="group h-[50px] w-full" loading={pending}>
          Masuk
          {!pending && (
            <AnimatedRemixIcon icon={RiArrowRightLine} animation="nudge" triggerOnGroupHover size={18} />
          )}
        </Button>
      </motion.div>
    </motion.form>
  );
}
