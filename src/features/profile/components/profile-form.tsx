"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { RiContactsBook3Line, RiLockLine, RiUser3Line, type RemixiconComponentType } from "@remixicon/react";
import { useTransition, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { updateProfileAction } from "../actions";
import { NICKNAME_MAX, profileSchema, type ProfileInput } from "../schemas";

export type LockedField = { label: string; value: string };

type Props = {
  nickname: string | null;
  phone: string | null;
  /** Placeholder nama panggilan (kata pertama nama lengkap). */
  firstName: string;
  personal: LockedField[];
  contact: LockedField[];
};

/** Data pribadi & kontak: field terkunci (diubah BAAK) + nama panggilan & telepon yang bisa diubah sendiri. */
export function ProfileForm({ nickname, phone, firstName, personal, contact }: Props) {
  const [pending, startTransition] = useTransition();
  const form = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: { nickname: nickname ?? "", phone: phone ?? "" },
  });
  const { errors, isDirty } = form.formState;

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      const res = await updateProfileAction(values);
      if (!res.ok) {
        const nick = res.fieldErrors?.nickname?.[0];
        const tel = res.fieldErrors?.phone?.[0];
        if (nick) form.setError("nickname", { message: nick });
        if (tel) form.setError("phone", { message: tel });
        if (!nick && !tel) toast.error(res.error);
        return;
      }
      form.reset(values);
      toast.success("Perubahan profil disimpan");
    });
  });

  const [fullName, ...personalRest] = personal;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <Card title="Data Pribadi" icon={RiUser3Line}>
        <div className="grid gap-4 sm:grid-cols-2">
          {fullName && <Locked field={fullName} />}
          <Field data-invalid={Boolean(errors.nickname) || undefined}>
            <FieldLabel htmlFor="nickname" className="text-[12px] font-semibold text-muted-foreground">
              Nama panggilan
            </FieldLabel>
            <Input
              id="nickname"
              autoComplete="nickname"
              maxLength={NICKNAME_MAX}
              placeholder={firstName}
              className="h-11 rounded-xl"
              aria-invalid={Boolean(errors.nickname) || undefined}
              {...form.register("nickname")}
            />
            <FieldDescription>
              Dipakai untuk sapaan di dashboard. Kosongkan untuk memakai nama depan.
            </FieldDescription>
            <FieldError errors={[errors.nickname]} />
          </Field>
          {personalRest.map((f) => (
            <Locked key={f.label} field={f} />
          ))}
        </div>
        <p className="mt-4 flex items-start gap-1.5 text-[12px] text-muted-foreground">
          <RiLockLine size={13} aria-hidden className="mt-px shrink-0" />
          Data bertanda gembok hanya dapat diubah oleh BAAK.
        </p>
      </Card>

      <Card title="Kontak" icon={RiContactsBook3Line}>
        <div className="grid gap-4 sm:grid-cols-2">
          {contact.map((f) => (
            <Locked key={f.label} field={f} />
          ))}
          <Field data-invalid={Boolean(errors.phone) || undefined}>
            <FieldLabel htmlFor="phone" className="text-[12px] font-semibold text-muted-foreground">
              Nomor telepon / WhatsApp
            </FieldLabel>
            <Input
              id="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="Contoh: +62 812-3456-7890"
              className="h-11 rounded-xl"
              aria-invalid={Boolean(errors.phone) || undefined}
              {...form.register("phone")}
            />
            <FieldDescription>
              Dipakai BAAK & dosen wali untuk menghubungi Anda. Kosongkan untuk menghapus.
            </FieldDescription>
            <FieldError errors={[errors.phone]} />
          </Field>
        </div>
        <div className="mt-5 flex justify-end">
          <Button type="submit" loading={pending} disabled={!isDirty} className="rounded-full">
            Simpan perubahan
          </Button>
        </div>
      </Card>
    </form>
  );
}

function Card({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: RemixiconComponentType;
  children: ReactNode;
}) {
  return (
    <section aria-label={title} className="rounded-3xl border border-border bg-card p-6 shadow-card">
      <h2 className="mb-4 flex items-center gap-2.5 font-display text-[16px] font-semibold">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
          <Icon size={16} aria-hidden />
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function Locked({ field }: { field: LockedField }) {
  return (
    <div className="min-w-0 space-y-1.5">
      <p className="text-[12px] font-semibold text-muted-foreground">{field.label}</p>
      <p className="flex h-11 items-center gap-2 rounded-xl border border-border bg-foreground/[0.03] px-3.5 text-[14px]">
        <span className="min-w-0 flex-1 truncate" title={field.value}>
          {field.value}
        </span>
        <RiLockLine size={14} aria-label="Dikunci" className="shrink-0 text-subtle-foreground" />
      </p>
    </div>
  );
}
