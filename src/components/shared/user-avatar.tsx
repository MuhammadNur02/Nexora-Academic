import { cn } from "cn";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export function initials(name: string): string {
  const parts = name
    .replace(/,.*$/, "") // buang gelar di belakang koma
    .replace(/^(Dr|Dra|Drs|Prof|Ir)\.?\s+/i, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : "";
  return (first + last).toUpperCase() || "?";
}

export function UserAvatar({
  name,
  src,
  className,
  fallbackClassName,
}: {
  name: string;
  src?: string | null;
  className?: string;
  /** Ukuran teks inisial untuk avatar besar (default 13px). */
  fallbackClassName?: string;
}) {
  return (
    <Avatar className={cn("size-9", className)}>
      {src && <AvatarImage src={src} alt="" />}
      <AvatarFallback className={cn("bg-brand-soft text-[13px] font-semibold text-brand", fallbackClassName)}>
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  );
}
