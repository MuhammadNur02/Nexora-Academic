import "server-only";

import nodemailer, { type Transporter } from "nodemailer";

import { env } from "@/config/env";

import { deliveryConfig } from "./config";

let transporter: Transporter | null = null;

function getTransporter() {
  const smtp = deliveryConfig().smtp;
  if (!smtp) return null;
  transporter ??= nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    auth: smtp.user ? { user: smtp.user, pass: smtp.pass } : undefined,
  });
  return { transporter, from: smtp.from };
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function absoluteUrl(link: string | null | undefined) {
  if (!link) return env.NEXT_PUBLIC_APP_URL;
  if (/^https?:\/\//.test(link)) return link;
  return new URL(link.startsWith("/") ? link : `/${link}`, env.NEXT_PUBLIC_APP_URL).toString();
}

/** Email HTML sederhana (tabel + gaya inline agar konsisten di klien email). */
export function renderNotificationEmail({
  name,
  title,
  body,
  link,
}: {
  name: string | null;
  title: string;
  body: string | null;
  link: string | null;
}) {
  const app = env.NEXT_PUBLIC_APP_NAME;
  const url = absoluteUrl(link);
  const html = `<!doctype html><html lang="id"><body style="margin:0;background:rgb(245,242,236);font-family:Segoe UI,Arial,sans-serif;color:rgb(20,20,22)">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:rgb(255,255,255);border-radius:16px;overflow:hidden">
<tr><td style="background:rgb(12,13,16);padding:18px 24px;color:rgb(255,255,255);font-weight:700;font-size:16px">${esc(app)}<span style="color:rgb(255,122,26)"> ●</span></td></tr>
<tr><td style="padding:24px">
<p style="margin:0 0 6px;font-size:13px;color:rgb(110,110,118)">Halo${name ? ` ${esc(name)}` : ""},</p>
<h1 style="margin:0 0 10px;font-size:20px;line-height:1.3">${esc(title)}</h1>
${body ? `<p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:rgb(60,60,66)">${esc(body)}</p>` : ""}
<a href="${esc(url)}" style="display:inline-block;background:rgb(21,128,61);color:rgb(255,255,255);text-decoration:none;font-weight:600;font-size:14px;padding:11px 20px;border-radius:999px">Buka di ${esc(app)}</a>
</td></tr>
<tr><td style="padding:16px 24px;border-top:1px solid rgb(236,234,229);font-size:12px;color:rgb(130,130,138)">Anda menerima email ini karena notifikasi email aktif. Matikan di Profil → Preferensi notifikasi.</td></tr>
</table></td></tr></table></body></html>`;
  const text = `${title}\n\n${body ?? ""}\n\nBuka: ${url}\n\n— ${app}`;
  return { html, text };
}

/** Kirim email notifikasi. Mengembalikan false bila SMTP belum dikonfigurasi. */
export async function sendNotificationEmail(input: {
  to: string;
  name: string | null;
  title: string;
  body: string | null;
  link: string | null;
}) {
  const t = getTransporter();
  if (!t) return false;
  const { html, text } = renderNotificationEmail(input);
  await t.transporter.sendMail({
    from: t.from,
    to: input.name ? { name: input.name, address: input.to } : input.to,
    subject: input.title,
    html,
    text,
  });
  return true;
}
