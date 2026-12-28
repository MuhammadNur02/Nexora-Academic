import { NextResponse, type NextRequest } from "next/server";

import { updateSession } from "@/lib/supabase/proxy";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/mahasiswa",
  "/dosen",
  "/admin",
  "/pengumuman",
  "/notifikasi",
  "/profil",
  "/kalender",
];
const AUTH_PAGES = ["/login", "/lupa-password"];

/**
 * Proxy (pengganti middleware di Next 16): segarkan sesi + redirect ringan.
 * BUKAN satu-satunya otorisasi — peran dicek di <RoleGate>, Server Action, dan RLS (Agent.md §4.10).
 */
export async function proxy(request: NextRequest) {
  const { response, userId } = await updateSession(request);
  const { pathname, search } = request.nextUrl;

  const isProtected = PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (isProtected && !userId) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(url);
  }

  // 2FA ditegakkan di getCurrentProfile/createAction (butuh daftar faktor dari getUser); di sini hanya sesi kosong
  if (pathname === "/verifikasi-2fa" && !userId) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }

  // Halaman reset hanya bermakna dengan sesi pemulihan dari /auth/callback
  if (!userId && pathname === "/reset-password") {
    const url = request.nextUrl.clone();
    url.pathname = "/lupa-password";
    url.search = "";
    return NextResponse.redirect(url);
  }

  // Sudah masuk: halaman login & landing publik langsung ke dashboard
  if (userId && (AUTH_PAGES.includes(pathname) || pathname === "/")) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    // Semua path kecuali aset statis, optimasi gambar, favicon, dan file publik berekstensi
    "/((?!_next/static|_next/image|favicon.ico|brand/|icons/|sw\\.js|offline\\.html|manifest\\.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)",
  ],
};
