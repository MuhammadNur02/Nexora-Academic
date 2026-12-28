"use client";

import { RiComputerLine, RiShieldCheckLine, RiSmartphoneLine } from "@remixicon/react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format";
import { describeUserAgent } from "@/lib/user-agent";

import { revokeSessionAction, signOutOthersAction } from "../actions";

export type SessionItem = {
  id: string;
  createdAt: string;
  lastActiveAt: string;
  userAgent: string | null;
  ip: string | null;
  aal: string | null;
  isCurrent: boolean;
};

/** Perangkat yang sedang masuk ke akun ini (auth.sessions via RPC my_sessions). */
const PREVIEW = 4;

export function SessionList({ sessions }: { sessions: SessionItem[] }) {
  const [pending, startTransition] = useTransition();
  const others = sessions.filter((s) => !s.isCurrent);
  const [showAll, setShowAll] = useState(false);
  // Sesi saat ini selalu di atas; sisanya diringkas agar kartu tidak memanjang
  const ordered = [...sessions].sort((a, b) => Number(b.isCurrent) - Number(a.isCurrent));
  const visible = showAll ? ordered : ordered.slice(0, PREVIEW);

  function run(fn: () => Promise<{ ok: boolean; error?: string }>, success: string) {
    startTransition(async () => {
      const r = await fn();
      if (!r.ok) toast.error(r.error ?? "Gagal");
      else toast.success(success);
    });
  }

  return (
    <div className="space-y-3">
      <ul className="divide-y divide-border">
        {visible.map((s) => {
          const d = describeUserAgent(s.userAgent);
          const Icon = d.mobile ? RiSmartphoneLine : RiComputerLine;
          return (
            <li key={s.id} className="flex items-center gap-3 py-3 first:pt-0">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-muted-foreground">
                <Icon size={18} aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-[14px] font-medium">
                  {d.browser} · {d.os}
                  {s.isCurrent && (
                    <span className="rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-semibold text-success">
                      Perangkat ini
                    </span>
                  )}
                  {s.aal === "aal2" && (
                    <RiShieldCheckLine
                      size={14}
                      className="text-success"
                      aria-label="Terverifikasi dua langkah"
                    />
                  )}
                </p>
                <p className="text-[12px] text-muted-foreground">
                  {s.ip ? `${s.ip} · ` : ""}aktif {formatDateTime(s.lastActiveAt)}
                </p>
              </div>
              {!s.isCurrent && (
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full"
                  disabled={pending}
                  onClick={() => run(() => revokeSessionAction({ sessionId: s.id }), "Sesi dikeluarkan")}
                >
                  Keluarkan
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      {ordered.length > PREVIEW && (
        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          aria-expanded={showAll}
          className="text-[13px] font-semibold text-primary hover:underline"
        >
          {showAll ? "Ringkas daftar" : `Tampilkan semua (${ordered.length} sesi)`}
        </button>
      )}
      {others.length > 0 && (
        <Button
          variant="outline"
          className="w-full rounded-full"
          loading={pending}
          onClick={() => run(() => signOutOthersAction({}), "Semua perangkat lain sudah dikeluarkan")}
        >
          Keluar dari semua perangkat lain
        </Button>
      )}
      <p className="text-[12px] text-muted-foreground">
        Perangkat yang dikeluarkan harus masuk ulang setelah token aksesnya habis (maksimal 1 jam).
      </p>
    </div>
  );
}
