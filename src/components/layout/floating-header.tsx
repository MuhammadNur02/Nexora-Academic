import { RiCalendar2Line } from "@remixicon/react";
import Link from "next/link";

import { env } from "@/config/env";
import { isEnabled } from "@/config/features";
import { RoleSwitcher } from "@/features/auth";
import { NotificationBell } from "@/features/notifications";
import { CommandPalette } from "@/features/search";

import { LogoTile } from "./brand-logo";
import { headerIconButton } from "./header-styles";
import { ThemeToggle } from "./theme-toggle";
import { UserMenu, type ShellUser } from "./user-menu";

/**
 * Topbar (desain Nexora). Mobile: bar kaca terang menempel di atas + tombol bulat.
 * Desktop: pil hitam mengambang (selalu gelap di kedua tema) di dalam jarak 16/32px.
 */
export function FloatingHeader({ user, periodName }: { user: ShellUser; periodName: string | null }) {
  return (
    <div className="sticky top-0 z-40 md:px-8 md:pt-4">
      <header className="flex h-[68px] items-center gap-3 border-b border-ink/10 bg-gradient-to-b from-surface/95 to-surface/80 px-4 shadow-[0_8px_24px_rgba(12,13,16,0.08)] backdrop-blur-xl md:h-[72px] md:rounded-full md:border-white/[0.08] md:bg-topbar md:bg-none md:px-8 md:shadow-[0_10px_30px_rgba(12,13,16,0.2)] dark:border-white/10">
        <Link href="/dashboard" className="rounded-xl md:hidden" aria-label="Ke dashboard">
          <LogoTile size={42} />
        </Link>

        {periodName && (
          <p className="hidden min-w-0 items-center gap-2 text-[14px] font-medium text-white md:flex">
            <RiCalendar2Line size={16} aria-hidden className="shrink-0 text-gold" />
            <span className="truncate">{periodName}</span>
          </p>
        )}

        <div className="ml-auto flex items-center gap-1.5 md:gap-3">
          {isEnabled("commandPalette") && <CommandPalette role={user.role} />}
          {env.NEXT_PUBLIC_DEMO_MODE && <RoleSwitcher currentRole={user.role} />}
          <NotificationBell userId={user.id} className={headerIconButton} />
          <ThemeToggle className={headerIconButton} />
          <UserMenu user={user} />
        </div>
      </header>
    </div>
  );
}
