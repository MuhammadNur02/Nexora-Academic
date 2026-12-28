import "server-only";

import { sendNotification, setVapidDetails, WebPushError } from "web-push";

import { deliveryConfig } from "./config";

export type PushTarget = { endpoint: string; p256dh: string; auth: string };
export type PushPayload = { title: string; body: string | null; link: string | null; tag: string };

let configuredKey: string | null = null;

/**
 * Kirim Web Push ke semua perangkat. Mengembalikan endpoint yang sudah tidak berlaku
 * (404/410) agar langganannya dihapus.
 */
export async function sendPush(targets: PushTarget[], payload: PushPayload) {
  const vapid = deliveryConfig().vapid;
  if (!vapid || targets.length === 0) return { sent: 0, gone: [] as string[] };
  if (configuredKey !== vapid.publicKey) {
    setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey);
    configuredKey = vapid.publicKey;
  }
  const data = JSON.stringify(payload);
  const results = await Promise.allSettled(
    targets.map((t) =>
      sendNotification({ endpoint: t.endpoint, keys: { p256dh: t.p256dh, auth: t.auth } }, data, {
        TTL: 60 * 60 * 24,
        urgency: "normal",
        topic: payload.tag.slice(0, 32).replace(/[^A-Za-z0-9_-]/g, "") || undefined,
      }),
    ),
  );
  const gone: string[] = [];
  let sent = 0;
  targets.forEach((t, i) => {
    const r = results[i];
    if (!r) return;
    if (r.status === "fulfilled") sent++;
    else if (r.reason instanceof WebPushError && (r.reason.statusCode === 404 || r.reason.statusCode === 410))
      gone.push(t.endpoint);
  });
  return { sent, gone };
}
