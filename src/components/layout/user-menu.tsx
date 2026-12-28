"use client";

import { RiArrowDownSLine, RiLogoutBoxRLine, RiNotification3Line, RiUser3Line } from "@remixicon/react";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useTransition } from "react";

import { UserAvatar } from "@/components/shared/user-avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { roleLabel, type UserRole } from "@/config/nav";
import { logoutAction } from "@/features/auth/actions";

export type ShellUser = {
  id: string;
  fullName: string;
  email: string;
  avatarUrl: string | null;
  role: UserRole;
  /** NIM / NIDN + prodi */
  subtitle: string | null;
};

export function UserMenu({ user }: { user: ShellUser }) {
  const queryClient = useQueryClient();
  const [pending, startTransition] = useTransition();

  function logout() {
    startTransition(async () => {
      // FR-AUTH-07: buang cache data user sebelum sesi dihapus
      queryClient.clear();
      await logoutAction();
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-1.5 rounded-full transition-colors outline-none focus-visible:ring-4 focus-visible:ring-ring/30 md:p-0.5 md:pr-1.5 md:hover:bg-white/10">
        <span aria-hidden className="contents">
          <UserAvatar
            name={user.fullName}
            src={user.avatarUrl}
            className="size-10 shadow-[0_2px_6px_rgba(12,13,16,0.15)] ring-2 ring-surface md:size-9 md:shadow-none md:ring-0"
            fallbackClassName="bg-inverse text-[13px] font-bold text-inverse-foreground md:bg-gold md:text-[12px] md:text-ink"
          />
        </span>
        <span className="sr-only">Menu akun {user.fullName}</span>
        <RiArrowDownSLine size={14} aria-hidden className="hidden text-white/55 md:block" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={10} className="w-64 rounded-2xl p-1.5">
        <DropdownMenuLabel className="flex items-center gap-3 p-2 font-normal">
          <UserAvatar name={user.fullName} src={user.avatarUrl} className="size-10" />
          <span className="min-w-0">
            <span className="block truncate text-[15px] font-semibold text-foreground">{user.fullName}</span>
            <span className="block truncate text-[12px] text-muted-foreground">{user.email}</span>
          </span>
        </DropdownMenuLabel>
        <div className="px-2 pb-2 text-[12px] text-muted-foreground">
          <span className="font-medium text-brand">{roleLabel[user.role]}</span>
          {user.subtitle && <> · {user.subtitle}</>}
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="h-10 rounded-xl px-2.5 text-[14px]">
          <Link href="/profil">
            <RiUser3Line aria-hidden />
            Profil & preferensi
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="h-10 rounded-xl px-2.5 text-[14px]">
          <Link href="/notifikasi">
            <RiNotification3Line aria-hidden />
            Notifikasi
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          disabled={pending}
          onSelect={(e) => {
            e.preventDefault();
            logout();
          }}
          className="h-10 rounded-xl px-2.5 text-[14px]"
        >
          <RiLogoutBoxRLine aria-hidden />
          {pending ? "Keluar…" : "Keluar"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
