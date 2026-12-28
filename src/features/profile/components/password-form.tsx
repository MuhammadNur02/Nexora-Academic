"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { changePasswordAction } from "../actions";
import { changePasswordSchema, type ChangePasswordInput } from "../schemas";

const EMPTY: ChangePasswordInput = { current: "", password: "", confirm: "" };

export function PasswordForm() {
  const [pending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: EMPTY,
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    startTransition(async () => {
      const res = await changePasswordAction(values);
      if (!res.ok) {
        setFormError(res.error);
        return;
      }
      form.reset(EMPTY);
      toast.success("Kata sandi berhasil diganti");
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <FieldGroup className="gap-4">
        <Field data-invalid={Boolean(errors.current) || undefined}>
          <FieldLabel htmlFor="current-password">Kata sandi saat ini</FieldLabel>
          <Input
            id="current-password"
            type="password"
            autoComplete="current-password"
            aria-invalid={Boolean(errors.current) || undefined}
            {...form.register("current")}
          />
          <FieldError errors={[errors.current]} />
        </Field>
        <div className="grid gap-4">
          <Field data-invalid={Boolean(errors.password) || undefined}>
            <FieldLabel htmlFor="new-password">Kata sandi baru</FieldLabel>
            <Input
              id="new-password"
              type="password"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.password) || undefined}
              {...form.register("password")}
            />
            <FieldDescription>Minimal 8 karakter, berisi huruf dan angka.</FieldDescription>
            <FieldError errors={[errors.password]} />
          </Field>
          <Field data-invalid={Boolean(errors.confirm) || undefined}>
            <FieldLabel htmlFor="confirm-password">Ulangi kata sandi baru</FieldLabel>
            <Input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.confirm) || undefined}
              {...form.register("confirm")}
            />
            <FieldError errors={[errors.confirm]} />
          </Field>
        </div>
      </FieldGroup>
      {formError && (
        <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-[13px] text-destructive">
          {formError}
        </p>
      )}
      <Button type="submit" loading={pending} className="rounded-full">
        Ganti kata sandi
      </Button>
    </form>
  );
}
