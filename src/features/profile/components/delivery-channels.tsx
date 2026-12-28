"use client";

import { RiMailLine, RiSmartphoneLine } from "@remixicon/react";
import { useEffect, useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";

import { Switch } from "@/components/ui/switch";
import { env } from "@/config/env";

import { registerPushAction, setEmailNotificationsAction, unregisterPushAction } from "../actions";

type PushState = "checking" | "unsupported" | "denied" | "off" | "on";

function base64UrlToBytes(value: string) {
  const pad = "=".repeat((4 - (value.length % 4)) % 4);
  const raw = atob((value + pad).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function getRegistration() {
  return (await navigator.serviceWorker.getRegistration("/")) ?? navigator.serviceWorker.register("/sw.js");
}

/** Salinan notifikasi ke email & ke perangkat ini (Web Push). */
export function DeliveryChannels({ email, emailEnabled }: { email: string; emailEnabled: boolean }) {
  const [, startTransition] = useTransition();
  const [emailOn, setEmailOn] = useOptimistic(emailEnabled);
  const [push, setPush] = useState<PushState>("checking");
  const [pushBusy, setPushBusy] = useState(false);
  const vapidKey = env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const supported =
        !!vapidKey && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
      if (!supported) return "unsupported" as const;
      if (Notification.permission === "denied") return "denied" as const;
      const reg = await navigator.serviceWorker.getRegistration("/");
      const sub = await reg?.pushManager.getSubscription();
      return sub ? ("on" as const) : ("off" as const);
    })().then(
      (s) => !cancelled && setPush(s),
      () => !cancelled && setPush("unsupported"),
    );
    return () => {
      cancelled = true;
    };
  }, [vapidKey]);

  function toggleEmail(on: boolean) {
    startTransition(async () => {
      setEmailOn(on);
      const r = await setEmailNotificationsAction({ enabled: on });
      if (!r.ok) toast.error(r.error);
      else toast.success(on ? "Notifikasi email dinyalakan" : "Notifikasi email dimatikan");
    });
  }

  async function togglePush(on: boolean) {
    if (!vapidKey) return;
    setPushBusy(true);
    try {
      const reg = await getRegistration();
      await navigator.serviceWorker.ready;
      if (on) {
        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
          setPush(permission === "denied" ? "denied" : "off");
          toast.error("Izin notifikasi tidak diberikan browser");
          return;
        }
        const sub =
          (await reg.pushManager.getSubscription()) ??
          (await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: base64UrlToBytes(vapidKey),
          }));
        const json = sub.toJSON();
        const r = await registerPushAction({ endpoint: json.endpoint, keys: json.keys });
        if (!r.ok) {
          await sub.unsubscribe();
          toast.error(r.error);
          return;
        }
        setPush("on");
        toast.success("Notifikasi di perangkat ini aktif");
      } else {
        const sub = await reg.pushManager.getSubscription();
        if (sub) {
          await unregisterPushAction({ endpoint: sub.endpoint });
          await sub.unsubscribe();
        }
        setPush("off");
        toast.success("Notifikasi di perangkat ini dimatikan");
      }
    } catch {
      toast.error("Browser menolak pendaftaran notifikasi. Coba lagi atau gunakan browser lain.");
    } finally {
      setPushBusy(false);
    }
  }

  const pushHint =
    push === "unsupported"
      ? "Browser ini belum mendukung notifikasi push. Di iPhone, tambahkan aplikasi ke Layar Utama terlebih dahulu."
      : push === "denied"
        ? "Izin notifikasi diblokir. Izinkan lewat pengaturan situs di browser, lalu muat ulang halaman."
        : "Muncul walau tab Nexora sedang ditutup.";

  return (
    <ul className="divide-y divide-border">
      <li className="flex items-center justify-between gap-4 py-3 first:pt-0">
        <label htmlFor="channel-email" className="flex min-w-0 cursor-pointer items-start gap-3">
          <RiMailLine size={18} className="mt-0.5 shrink-0 text-muted-foreground" aria-hidden />
          <span className="min-w-0">
            <span className="block text-[14px] font-medium">Salinan ke email</span>
            <span className="block truncate text-[12px] text-muted-foreground">{email}</span>
          </span>
        </label>
        <Switch id="channel-email" checked={emailOn} onCheckedChange={toggleEmail} />
      </li>
      <li className="flex items-center justify-between gap-4 py-3 last:pb-0">
        <label htmlFor="channel-push" className="flex min-w-0 cursor-pointer items-start gap-3">
          <RiSmartphoneLine size={18} className="mt-0.5 shrink-0 text-muted-foreground" aria-hidden />
          <span className="min-w-0">
            <span className="block text-[14px] font-medium">Notifikasi di perangkat ini</span>
            <span className="block text-[12px] text-muted-foreground">{pushHint}</span>
          </span>
        </label>
        <Switch
          id="channel-push"
          checked={push === "on"}
          disabled={pushBusy || push === "checking" || push === "unsupported" || push === "denied"}
          aria-busy={pushBusy || push === "checking" || undefined}
          onCheckedChange={(v) => void togglePush(v)}
        />
      </li>
    </ul>
  );
}
