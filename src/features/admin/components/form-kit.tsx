"use client";

import { RiDeleteBinLine, RiPencilLine } from "@remixicon/react";
import { cn } from "cn";
import { useState, useTransition, type ComponentProps, type ReactNode } from "react";
import { toast } from "sonner";

import { ConfirmAction } from "@/components/shared/confirm-action";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { ActionResult } from "@/lib/action";

type Errors = Record<string, string[] | undefined>;

/** State form admin: galat per field (dari zod server) + galat umum + pending. */
export function useAdminForm() {
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  function submit<T>(run: () => Promise<ActionResult<T>>, onOk: (data: T) => void) {
    setFormError(null);
    startTransition(async () => {
      const r = await run();
      if (!r.ok) {
        setErrors(r.fieldErrors ?? {});
        if (!r.fieldErrors) setFormError(r.error);
        return;
      }
      setErrors({});
      onOk(r.data);
    });
  }
  return { errors, formError, pending, submit, reset: () => (setErrors({}), setFormError(null)) };
}

export function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  onSubmit,
  pending,
  formError,
  submitLabel = "Simpan",
  wide,
  children,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description?: string;
  onSubmit: () => void;
  pending: boolean;
  formError: string | null;
  submitLabel?: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !pending && onOpenChange(o)}>
      <DialogContent className={cn("max-h-[90vh] overflow-y-auto", wide ? "sm:max-w-2xl" : "sm:max-w-lg")}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <form
          noValidate
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
        >
          {children}
          {formError && (
            <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-[13px] text-destructive">
              {formError}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={pending}>
              Batal
            </Button>
            <Button type="submit" loading={pending}>
              {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function TextField({
  id,
  label,
  error,
  className,
  ...props
}: { id: string; label: string; error?: string[] } & ComponentProps<typeof Input>) {
  return (
    <Field data-invalid={Boolean(error) || undefined} className={className}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input id={id} aria-invalid={Boolean(error) || undefined} {...props} />
      <FieldError errors={error?.map((message) => ({ message }))} />
    </Field>
  );
}

/** Radix Select tidak menerima nilai "" → opsi kosong (placeholder) memakai penanda ini. */
const EMPTY = "__kosong__";

/**
 * Dropdown kustom (lihat `@/components/ui/select`). API tetap seperti select native:
 * `value` string ("" = kosong) dan `onChange({ target: { value } })`, jadi pemanggil tidak berubah.
 * Bila `placeholder` diisi, opsi kosong ikut ditampilkan agar pilihan bisa dikosongkan lagi.
 */
export function SelectField({
  id,
  label,
  error,
  options,
  placeholder,
  className,
  value,
  onChange,
  name,
  disabled,
  required,
}: {
  id: string;
  label: string;
  error?: string[];
  options: { value: string; label: string }[];
  placeholder?: string;
  className?: string;
  value: string;
  onChange: (e: { target: { value: string } }) => void;
  name?: string;
  disabled?: boolean;
  required?: boolean;
}) {
  const hasEmpty = placeholder !== undefined;
  return (
    <Field data-invalid={Boolean(error) || undefined} className={className}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select
        value={value === "" ? (hasEmpty ? EMPTY : "") : value}
        onValueChange={(v) => onChange({ target: { value: v === EMPTY ? "" : v } })}
        name={name}
        disabled={disabled}
        required={required}
      >
        <SelectTrigger id={id} aria-invalid={Boolean(error) || undefined} className="w-full">
          <SelectValue placeholder={placeholder ?? "Pilih"} />
        </SelectTrigger>
        <SelectContent>
          {hasEmpty && (
            <SelectItem value={EMPTY} className="text-muted-foreground">
              {placeholder}
            </SelectItem>
          )}
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FieldError errors={error?.map((message) => ({ message }))} />
    </Field>
  );
}

/** Tombol ubah + hapus (konfirmasi) untuk baris tabel admin. */
export function RowActions({
  name,
  onEdit,
  onDelete,
  deleteDescription,
}: {
  name: string;
  onEdit?: () => void;
  onDelete?: () => Promise<ActionResult<unknown>>;
  deleteDescription?: string;
}) {
  return (
    <div className="flex justify-end gap-1">
      {onEdit && (
        <Button variant="ghost" size="icon-sm" aria-label={`Ubah ${name}`} onClick={onEdit}>
          <RiPencilLine aria-hidden />
        </Button>
      )}
      {onDelete && (
        <ConfirmAction
          trigger={
            <Button variant="ghost" size="icon-sm" aria-label={`Hapus ${name}`}>
              <RiDeleteBinLine aria-hidden />
            </Button>
          }
          title={`Hapus ${name}?`}
          description={deleteDescription ?? "Data yang masih dipakai tidak dapat dihapus."}
          confirmLabel="Hapus"
          successMessage={`${name} dihapus`}
          onConfirm={async () => {
            const r = await onDelete();
            return r.ok ? { ok: true } : { ok: false, error: r.error };
          }}
        />
      )}
    </div>
  );
}

export const tableCls = {
  wrap: "overflow-x-auto rounded-2xl border border-border bg-card shadow-card",
  table: "w-full text-left text-[14px]",
  head: "border-b border-border bg-foreground/[0.02] text-[12px] text-muted-foreground",
  th: "px-4 py-3 font-semibold first:pl-6 last:pr-6",
  row: "border-b border-border transition-colors last:border-0 hover:bg-surface-muted/40",
  td: "px-4 py-3.5 first:pl-6 last:pr-6",
};

export function saved(msg: string) {
  toast.success(msg);
}
