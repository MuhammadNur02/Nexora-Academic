"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { updatePasswordAction } from "../actions";
import { resetPasswordSchema, type ResetPasswordInput } from "../schemas";

export function ResetPasswordForm() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirm: "" },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    startTransition(async () => {
      const res = await updatePasswordAction(values);
      if (!res.ok) {
        setFormError(res.error);
        return;
      }
      toast.success("Kata sandi berhasil diperbarui");
      router.replace(res.data.redirectTo);
      router.refresh();
    });
  });

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="space-y-6">
      <FieldGroup className="gap-4">
        <Field data-invalid={Boolean(errors.password) || undefined}>
          <FieldLabel htmlFor="password">Kata sandi baru</FieldLabel>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            aria-invalid={Boolean(errors.password) || undefined}
            {...form.register("password")}
          />
          <FieldDescription>Minimal 8 karakter, berisi huruf dan angka.</FieldDescription>
          <FieldError errors={[errors.password]} />
        </Field>
        <Field data-invalid={Boolean(errors.confirm) || undefined}>
          <FieldLabel htmlFor="confirm">Ulangi kata sandi baru</FieldLabel>
          <Input
            id="confirm"
            type="password"
            autoComplete="new-password"
            aria-invalid={Boolean(errors.confirm) || undefined}
            {...form.register("confirm")}
          />
          <FieldError errors={[errors.confirm]} />
        </Field>
      </FieldGroup>
      {formError && (
        <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-[13px] text-destructive">
          {formError}
        </p>
      )}
      <Button type="submit" size="lg" className="w-full" loading={pending}>
        Simpan kata sandi
      </Button>
    </form>
  );
}
