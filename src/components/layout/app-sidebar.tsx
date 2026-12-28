"use client";

import { RiSideBarFill, RiSideBarLine } from "@remixicon/react";
import { cn } from "cn";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type CSSProperties, useEffect } from "react";

import { AnimatedRemixIcon } from "@/components/icons/animated-remix-icon";
import { CountUp } from "@/components/reactbits/count-up";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { isNavActive, roleLabel, visibleNav, type UserRole } from "@/config/nav";
import { spring } from "@/lib/motion";
import { useUiStore } from "@/stores/ui-store";

import { BrandLogo } from "./brand-logo";
import { SidebarScrollArea } from "./sidebar-scroll-area";

export type SidebarPeriod = { name: string; week: number | null; totalWeeks: number };

/**
 * Sidebar hitam penuh-tinggi (desktop ≥ md). Menu aktif = pil putih dengan ikon & titik oranye;
 * kartu semester kaca berisi lencana pekan dan 16 segmen minggu.
 */
export function AppSidebar({ role, period }: { role: UserRole; period: SidebarPeriod | null }) {
  const pathname = usePathname();
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggle = useUiStore((s) => s.toggleSidebar);
  const items = visibleNav(role);

  useEffect(() => {
    void useUiStore.persist.rehydrate();
  }, []);

  return (
    <aside
      aria-label="Sidebar"
      data-collapsed={collapsed || undefined}
      className={cn(
        "sticky top-0 hidden h-dvh shrink-0 flex-col gap-6 overflow-hidden border-r border-sidebar-border bg-gradient-to-b from-sidebar-top to-sidebar px-4 pt-7 pb-5 text-sidebar-foreground transition-[width] duration-300 ease-apple md:flex",
        collapsed ? "w-[84px]" : "w-66",
      )}
    >
      <div className={cn("flex items-center px-2", collapsed && "justify-center px-0")}>
        <Link
          href="/dashboard"
          className="rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-sidebar-ring/40"
          title="Ke dashboard"
        >
          <BrandLogo compact={collapsed} tone="inverse" subtitle={roleLabel[role]} />
        </Link>
      </div>

      <SidebarScrollArea label="Menu utama" className="-mx-1">
        {!collapsed && (
          <p className="px-3.5 pb-2 text-[11px] font-semibold tracking-[0.14em] text-white/50 uppercase">
            Menu
          </p>
        )}
        <ul className="flex flex-col gap-0.5">
          {items.map((item) => {
            const active = isNavActive(pathname, item);
            const link = (
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group relative flex h-[46px] items-center gap-3 rounded-xl px-3.5 text-[14px] outline-none",
                  "transition-colors focus-visible:ring-4 focus-visible:ring-sidebar-ring/40",
                  active
                    ? "font-semibold text-ink"
                    : "font-medium text-white/65 hover:bg-sidebar-accent hover:text-white",
                  collapsed && "justify-center px-0",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-active"
                    transition={spring.smooth}
                    className="absolute inset-0 -z-10 rounded-xl bg-white shadow-[0_6px_16px_rgba(0,0,0,0.25)]"
                  />
                )}
                <AnimatedRemixIcon
                  icon={item.icon}
                  activeIcon={item.activeIcon}
                  active={active}
                  animation="morph"
                  triggerOnGroupHover
                  size={19}
                  className={active ? "text-gold" : "text-white/50 group-hover:text-white"}
                />
                {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                {active && !collapsed && (
                  <span
                    aria-hidden
                    className="size-1.5 rounded-full bg-gold shadow-[0_0_8px_rgba(255,122,26,0.6)]"
                  />
                )}
              </Link>
            );
            return (
              <li key={item.href}>
                {collapsed ? (
                  <Tooltip>
                    <TooltipTrigger asChild>{link}</TooltipTrigger>
                    <TooltipContent side="right">{item.label}</TooltipContent>
                  </Tooltip>
                ) : (
                  link
                )}
              </li>
            );
          })}
        </ul>
      </SidebarScrollArea>

      <div className={cn("space-y-3", collapsed && "flex flex-col items-center")}>
        {period && !collapsed && <SemesterCard period={period} />}
        <button
          type="button"
          onClick={toggle}
          aria-label={collapsed ? "Bentangkan sidebar" : "Ciutkan sidebar"}
          aria-expanded={!collapsed}
          className={cn(
            "flex h-10 items-center gap-2 rounded-xl px-3 text-[13px] font-medium text-white/45 transition-colors outline-none hover:bg-sidebar-accent hover:text-white focus-visible:ring-4 focus-visible:ring-sidebar-ring/40",
            collapsed ? "w-10 justify-center px-0" : "w-full",
          )}
        >
          {collapsed ? <RiSideBarFill size={18} aria-hidden /> : <RiSideBarLine size={18} aria-hidden />}
          {!collapsed && "Ciutkan"}
        </button>
      </div>
    </aside>
  );
}

function SemesterCard({ period }: { period: SidebarPeriod }) {
  const { week, totalWeeks } = period;
  const short = period.name.replace(/^Semester\s+/i, "");
  const toUas = week === null ? null : totalWeeks - week;
  return (
    <div className="space-y-3.5 rounded-2xl border border-white/[0.09] bg-gradient-to-b from-white/[0.07] to-white/[0.02] p-4 shadow-[0_10px_24px_rgba(0,0,0,0.35)] backdrop-blur-xl">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-[3px]">
          <p className="text-[11px] font-medium text-white/45">Semester aktif</p>
          <p className="truncate text-[14px] font-semibold text-white">{short}</p>
        </div>
        {week !== null && (
          <span className="flex size-11 shrink-0 flex-col items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] leading-none">
            <CountUp value={week} duration={1} className="text-[16px] font-bold text-gold" />
            <span className="text-[11px] font-medium text-white/45">/{totalWeeks}</span>
          </span>
        )}
      </div>
      {week !== null && (
        <>
          <div
            role="progressbar"
            aria-label="Progres semester"
            aria-valuemin={0}
            aria-valuemax={totalWeeks}
            aria-valuenow={week}
            aria-valuetext={`Minggu ke-${week} dari ${totalWeeks}`}
            className="flex gap-[3px]"
          >
            {Array.from({ length: totalWeeks }, (_, i) => (
              <span
                key={i}
                // Titik menyala berurutan saat dimuat; minggu berjalan lalu berdenyut pelan.
                style={{ "--i": i, "--d": `${i * 45 + 600}ms` } as CSSProperties}
                className={cn(
                  "h-1.5 flex-1 rounded-full",
                  i + 1 <= week && "anim-dot-on",
                  i + 1 < week ? "bg-white/85" : i + 1 === week ? "anim-ping bg-gold" : "bg-white/[0.18]",
                )}
              />
            ))}
          </div>
          <div className="flex justify-between gap-2 text-[11px] font-medium text-white/55">
            <span>Minggu ke-{week}</span>
            {toUas !== null && toUas >= 0 && (
              <span>{toUas === 0 ? "UAS pekan ini" : `UAS ${toUas} minggu lagi`}</span>
            )}
          </div>
        </>
      )}
    </div>
  );
}
