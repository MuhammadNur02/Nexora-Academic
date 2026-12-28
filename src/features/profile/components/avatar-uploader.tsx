"use client";

import { RiCameraLine, RiDeleteBinLine } from "@remixicon/react";
import { cn } from "cn";
import { useRef, useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";

import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

import { removeAvatarAction, setAvatarAction } from "../actions";
import { avatarPath, isAvatarMime, validateAvatarFile } from "../schemas";

type Props = {
  userId: string;
  name: string;
  avatarUrl: string | null;
  /** "inverse" = di atas kartu tinta gelap (kartu profil). */
  tone?: "default" | "inverse";
  /** Konten di antara foto & tombol (mis. nama dan info akun). */
  children?: ReactNode;
};

/** Foto profil: unggah langsung ke bucket publik `avatars/{uid}/`, lalu server memverifikasi & menyimpan URL. */
export function AvatarUploader({ userId, name, avatarUrl, tone = "default", children }: Props) {
  const inverse = tone === "inverse";
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function onFile(file: File | undefined) {
    if (!file) return;
    const problem = validateAvatarFile(file);
    if (problem || !isAvatarMime(file.type)) {
      setError(problem ?? "Gunakan gambar PNG, JPG, atau WebP");
      return;
    }
    setError(null);
    const path = avatarPath(userId, file.type);
    startTransition(async () => {
      const { error: upErr } = await createClient()
        .storage.from("avatars")
        .upload(path, file, { contentType: file.type, upsert: false, cacheControl: "3600" });
      if (upErr) {
        setError("Gagal mengunggah foto. Coba lagi.");
        return;
      }
      const res = await setAvatarAction({ path });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      toast.success("Foto profil diperbarui");
    });
  }

  function remove() {
    setError(null);
    startTransition(async () => {
      const res = await removeAvatarAction({});
      if (!res.ok) setError(res.error);
      else toast.success("Foto profil dihapus");
    });
  }

  return (
    <div
      className={cn(
        "flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left",
        inverse && "gap-6 lg:items-center",
      )}
    >
      <UserAvatar
        name={name}
        src={avatarUrl}
        className="size-24 shrink-0"
        fallbackClassName={cn(
          "text-2xl",
          inverse && "bg-gold font-display text-[36px] font-semibold text-ink",
        )}
      />
      {children}
      <div className={cn("space-y-2", inverse && "sm:ml-auto sm:text-right")}>
        <div
          className={cn("flex flex-wrap justify-center gap-2 sm:justify-start", inverse && "sm:justify-end")}
        >
          <Button
            variant="secondary"
            onClick={() => inputRef.current?.click()}
            loading={pending}
            className={cn(inverse && "rounded-full bg-white/10 text-white hover:bg-white/16")}
          >
            {!pending && <RiCameraLine aria-hidden />}
            {avatarUrl ? "Ganti foto" : "Unggah foto"}
          </Button>
          {avatarUrl && (
            <Button
              variant="ghost"
              onClick={remove}
              disabled={pending}
              className={cn(inverse && "rounded-full text-white hover:bg-white/10 hover:text-white")}
            >
              <RiDeleteBinLine aria-hidden />
              Hapus
            </Button>
          )}
        </div>
        <p className={cn("text-[12px]", inverse ? "text-white/60" : "text-muted-foreground")}>
          PNG, JPG, atau WebP · maksimal 2 MB
        </p>
        {error && (
          <p role="alert" className={cn("text-[13px]", inverse ? "text-gold" : "text-destructive")}>
            {error}
          </p>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          tabIndex={-1}
          aria-label="Pilih foto profil"
          onChange={(e) => {
            onFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
    </div>
  );
}
