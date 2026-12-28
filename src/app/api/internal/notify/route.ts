import { z } from "zod";

import { createAnonRpcClient, deliveryConfig, secretMatches } from "@/lib/delivery/config";
import { sendNotificationEmail } from "@/lib/delivery/email";
import { sendPush } from "@/lib/delivery/push";

/**
 * Webhook dari trigger `dispatch_notification` (pg_net) — dipanggil database, bukan browser.
 * Dijaga header x-internal-secret; mengirim email & Web Push untuk satu notifikasi.
 */
const bodySchema = z.object({
  id: z.uuid(),
  type: z.string().max(60),
  category: z.string().max(30).nullable().optional(),
  title: z.string().min(1).max(300),
  body: z.string().max(2000).nullable(),
  link: z.string().max(500).nullable(),
  recipient: z.object({ name: z.string().max(200).nullable(), email: z.email().nullable() }),
  push: z
    .array(z.object({ endpoint: z.url().max(1000), p256dh: z.string().max(200), auth: z.string().max(100) }))
    .max(20),
});

export async function POST(request: Request) {
  const cfg = deliveryConfig();
  if (!secretMatches(request.headers.get("x-internal-secret"), cfg.secret)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "invalid body" }, { status: 400 });
  const n = parsed.data;
  const link = n.link && n.link.startsWith("/") ? n.link : null;

  const [email, push] = await Promise.allSettled([
    n.recipient.email
      ? sendNotificationEmail({
          to: n.recipient.email,
          name: n.recipient.name,
          title: n.title,
          body: n.body,
          link,
        })
      : Promise.resolve(false),
    sendPush(n.push, { title: n.title, body: n.body, link, tag: n.type }),
  ]);

  const secret = cfg.secret;
  if (push.status === "fulfilled" && push.value.gone.length && secret) {
    const supabase = createAnonRpcClient();
    await Promise.all(
      push.value.gone.map((endpoint) =>
        supabase.rpc("prune_push_subscription", { p_secret: secret, p_endpoint: endpoint }),
      ),
    );
  }
  if (email.status === "rejected") console.error("[notify] email gagal:", email.reason);
  if (push.status === "rejected") console.error("[notify] push gagal:", push.reason);

  return Response.json({
    email: email.status === "fulfilled" ? email.value : "error",
    push: push.status === "fulfilled" ? { sent: push.value.sent, pruned: push.value.gone.length } : "error",
  });
}
