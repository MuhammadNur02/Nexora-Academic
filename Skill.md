# Skill.md — Design System Ivet Academic
**Design tokens, tipografi, animasi, ikonografi & standar UI/UX**

> Dokumen ini adalah *single source of truth* visual. Setiap komponen, halaman, dan file desain di **Pen.dev / Penpot** wajib memakai token dan pola di sini. Lihat juga [PRD.md](PRD.md) · [Agent.md](Agent.md) · [Task.md](Task.md).

---

## 1. Prinsip Desain

| # | Prinsip | Artinya dalam praktik |
|---|---|---|
| 1 | **Clarity first (Apple)** | Satu fokus per layar, hierarki tipografi tegas, whitespace lega (min. `gap-6` antar kartu). |
| 2 | **Maroon dengan rasa hormat** | Maroon untuk aksi utama & identitas, bukan untuk latar luas. Rasio warna ≈ 70% netral · 25% maroon · 5% gold. |
| 3 | **Gold itu langka** | Gold `#F5C518` hanya untuk: badge penting, titik notifikasi unread, highlight IPK/cumlaude, badge DEMO. Maks. 1–2 elemen gold per viewport. |
| 4 | **Motion bermakna** | Animasi menjelaskan perubahan state (masuk, keluar, berhasil, error) — bukan dekorasi. Durasi singkat, berbasis spring. |
| 5 | **Glass secukupnya** | Glassmorphism untuk lapisan melayang (header, dock, popover, dialog), bukan untuk kartu konten. |
| 6 | **Aksesibel dari awal** | Kontras AA, fokus terlihat, `prefers-reduced-motion` dihormati, target sentuh ≥ 44×44 px. |

---

## 2. Warna

### 2.1 Palet Brand (dari logo resmi Unisvet)

| Token | Hex | Penggunaan |
|---|---|---|
| `maroon-50` | `#FDF2F3` | Latar tint (badge soft, row hover terang) |
| `maroon-100` | `#FBE4E6` | Latar alert info brand |
| `maroon-200` | `#F5C6CB` | Border tint |
| `maroon-300` | `#EC9AA2` | Ilustrasi, chart sekunder |
| `maroon-400` | `#DE5F6B` | **Teks/ikon maroon di mode gelap** |
| `maroon-500` | `#C42B3A` | Chart utama mode gelap, focus ring gelap |
| `maroon-600` | `#A3101F` | Gradient stop |
| **`maroon-700`** | **`#8B0000`** | **PRIMARY — tombol utama, link, ikon aktif, logo** |
| **`maroon-800`** | **`#6B0F1A`** | **PRIMARY HOVER / ACTIVE / pressed** |
| `maroon-900` | `#4A0A12` | Teks di atas tint maroon |
| `maroon-950` | `#2A050A` | Glow gelap, latar hero gelap |
| `gold-50` | `#FFFBEA` | Latar highlight gold |
| `gold-100` | `#FEF3C3` | Badge gold soft |
| `gold-300` | `#FADB5F` | Hover gold |
| **`gold-400`** | **`#F5C518`** | **ACCENT — badge penting, dot notifikasi** |
| `gold-600` | `#B98A06` | Teks gold di atas latar terang (kontras AA) |
| `gold-900` | `#5C4303` | Teks di atas `gold-100` |

> ⚠️ **Aturan kontras gold:** `#F5C518` di atas putih kontras ±1,7:1 (gagal). Gold **selalu** dipakai sebagai *latar* dengan teks gelap `#1D1D1F` (kontras ±11:1), atau sebagai dot/ikon dekoratif. Teks gold di latar terang wajib `gold-600`.
>
> ⚠️ **Maroon di mode gelap:** `#8B0000` di atas `#0A0A0C` kontras ±2,4:1 (gagal untuk teks). Di dark mode, teks/ikon maroon memakai `maroon-400` `#DE5F6B`; tombol primary tetap `#8B0000` dengan teks putih (kontras ±11:1).

### 2.2 Netral

| Token | Light (Apple) | Dark (Obsidian) |
|---|---|---|
| `background` | `#FFFFFF` | `#0A0A0C` |
| `surface` (kartu) | `#FFFFFF` + border | `#141417` |
| `surface-muted` (latar sekunder, sidebar) | `#F5F5F7` | `#101013` |
| `surface-elevated` (popover, dialog) | `#FFFFFF` | `#1C1C21` |
| `foreground` (teks utama) | `#1D1D1F` | `#F5F5F7` |
| `muted-foreground` (teks sekunder) | `#6E6E73` | `#A1A1A6` |
| `subtle-foreground` (placeholder, caption) | `#86868B` | `#6E6E73` |
| `border` | `rgba(0,0,0,0.08)` | `rgba(255,255,255,0.08)` |
| `border-strong` | `rgba(0,0,0,0.14)` | `rgba(255,255,255,0.14)` |
| `glass` | `rgba(255,255,255,0.72)` | `rgba(20,20,23,0.65)` |

### 2.3 Warna Semantik & Status

| Status | Light (bg / text) | Dark (bg / text) | Dipakai untuk |
|---|---|---|---|
| Success | `#E8F7EE` / `#1A7F45` | `rgba(48,209,88,0.14)` / `#30D158` | Hadir, Graded, KRS Disetujui |
| Warning | `#FFF6E0` / `#9A6200` | `rgba(255,159,10,0.14)` / `#FF9F0A` | Late, Izin, Menunggu |
| Danger | `#FDECEC` / `#C0262D` | `rgba(255,69,58,0.14)` / `#FF453A` | Alpha, Ditolak, error, bentrok |
| Info | `#EAF3FF` / `#0A63C9` | `rgba(10,132,255,0.14)` / `#0A84FF` | Sakit, Submitted, informasi |
| Neutral | `#F5F5F7` / `#6E6E73` | `rgba(255,255,255,0.06)` / `#A1A1A6` | Draft, Belum dikumpulkan |
| Brand | `maroon-50` / `maroon-700` | `rgba(139,0,0,0.22)` / `maroon-400` | Badge aktif, filter terpilih |
| Highlight | `gold-400` / `#1D1D1F` | `gold-400` / `#1D1D1F` | "Baru", Cumlaude, DEMO, unread dot |

**Pemetaan status domain (wajib konsisten di seluruh aplikasi):**

| Domain | Nilai | Varian `<StatusBadge>` | Ikon Remix |
|---|---|---|---|
| Submission | `submitted` | info | `RiCheckLine` |
| | `late` | warning | `RiTimerFlashLine` |
| | `graded` | success | `RiMedalLine` |
| | (belum) | neutral | `RiTimeLine` |
| Absensi | `hadir` | success | `RiCheckboxCircleLine` |
| | `izin` | warning | `RiMailSendLine` |
| | `sakit` | info | `RiFirstAidKitLine` |
| | `alpha` | danger | `RiCloseCircleLine` |
| KRS | `draft` | neutral | `RiDraftLine` |
| | `submitted` | warning | `RiSendPlaneLine` |
| | `approved` | success | `RiShieldCheckLine` |
| | `rejected` | danger | `RiArrowGoBackLine` |

### 2.4 Implementasi Token (Tailwind CSS v4 + shadcn/ui)

`src/app/globals.css`:
```css
@import "tailwindcss";
@import "tw-animate-css";

@custom-variant dark (&:where(.dark, .dark *));

:root {
  --radius: 1rem;

  --background: #FFFFFF;
  --foreground: #1D1D1F;
  --surface: #FFFFFF;
  --surface-muted: #F5F5F7;
  --surface-elevated: #FFFFFF;
  --muted: #F5F5F7;
  --muted-foreground: #6E6E73;
  --border: rgba(0, 0, 0, 0.08);
  --border-strong: rgba(0, 0, 0, 0.14);
  --input: rgba(0, 0, 0, 0.10);
  --ring: #8B0000;

  --primary: #8B0000;
  --primary-hover: #6B0F1A;
  --primary-foreground: #FFFFFF;
  --brand-text: #8B0000;          /* teks/ikon bernuansa brand */
  --brand-soft: #FDF2F3;

  --accent-gold: #F5C518;
  --accent-gold-foreground: #1D1D1F;

  --secondary: #F5F5F7;
  --secondary-foreground: #1D1D1F;
  --accent: #F5F5F7;              /* shadcn "accent" = hover netral */
  --accent-foreground: #1D1D1F;
  --destructive: #C0262D;
  --success: #1A7F45;  --success-soft: #E8F7EE;
  --warning: #9A6200;  --warning-soft: #FFF6E0;
  --info: #0A63C9;     --info-soft: #EAF3FF;
  --danger-soft: #FDECEC;

  --card: var(--surface);
  --card-foreground: var(--foreground);
  --popover: var(--surface-elevated);
  --popover-foreground: var(--foreground);

  --glass: rgba(255, 255, 255, 0.72);
  --glow-maroon: 0 0 0 rgba(0,0,0,0);

  --chart-1: #8B0000; --chart-2: #C42B3A; --chart-3: #EC9AA2;
  --chart-4: #F5C518; --chart-5: #6E6E73;

  --shadow-card: 0 1px 2px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.04);
  --shadow-elevated: 0 8px 32px rgba(0,0,0,0.10), 0 2px 6px rgba(0,0,0,0.04);
}

.dark {
  --background: #0A0A0C;
  --foreground: #F5F5F7;
  --surface: #141417;
  --surface-muted: #101013;
  --surface-elevated: #1C1C21;
  --muted: #1C1C21;
  --muted-foreground: #A1A1A6;
  --border: rgba(255, 255, 255, 0.08);
  --border-strong: rgba(255, 255, 255, 0.14);
  --input: rgba(255, 255, 255, 0.10);
  --ring: #DE5F6B;

  --primary: #8B0000;
  --primary-hover: #A3101F;        /* di gelap, hover sedikit lebih terang */
  --primary-foreground: #FFFFFF;
  --brand-text: #DE5F6B;
  --brand-soft: rgba(139, 0, 0, 0.22);

  --secondary: #1C1C21;
  --secondary-foreground: #F5F5F7;
  --accent: rgba(255, 255, 255, 0.06);
  --accent-foreground: #F5F5F7;
  --destructive: #FF453A;
  --success: #30D158;  --success-soft: rgba(48, 209, 88, 0.14);
  --warning: #FF9F0A;  --warning-soft: rgba(255, 159, 10, 0.14);
  --info: #0A84FF;     --info-soft: rgba(10, 132, 255, 0.14);
  --danger-soft: rgba(255, 69, 58, 0.14);

  --glass: rgba(20, 20, 23, 0.65);
  --glow-maroon: 0 0 40px -8px rgba(196, 43, 58, 0.45);

  --chart-1: #DE5F6B; --chart-2: #C42B3A; --chart-3: #EC9AA2;
  --chart-4: #F5C518; --chart-5: #A1A1A6;

  --shadow-card: 0 0 0 1px rgba(255,255,255,0.06);
  --shadow-elevated: 0 16px 48px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.08);
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-surface: var(--surface);
  --color-surface-muted: var(--surface-muted);
  --color-surface-elevated: var(--surface-elevated);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-hover: var(--primary-hover);
  --color-primary-foreground: var(--primary-foreground);
  --color-brand: var(--brand-text);
  --color-brand-soft: var(--brand-soft);
  --color-gold: var(--accent-gold);
  --color-gold-foreground: var(--accent-gold-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-success: var(--success);   --color-success-soft: var(--success-soft);
  --color-warning: var(--warning);   --color-warning-soft: var(--warning-soft);
  --color-info: var(--info);         --color-info-soft: var(--info-soft);
  --color-danger-soft: var(--danger-soft);
  --color-border: var(--border);
  --color-border-strong: var(--border-strong);
  --color-input: var(--input);
  --color-ring: var(--ring);
  --color-glass: var(--glass);
  --color-chart-1: var(--chart-1); --color-chart-2: var(--chart-2);
  --color-chart-3: var(--chart-3); --color-chart-4: var(--chart-4); --color-chart-5: var(--chart-5);

  /* Palet mentah (untuk ilustrasi/kasus khusus) */
  --color-maroon-50: #FDF2F3;  --color-maroon-100: #FBE4E6; --color-maroon-200: #F5C6CB;
  --color-maroon-300: #EC9AA2; --color-maroon-400: #DE5F6B; --color-maroon-500: #C42B3A;
  --color-maroon-600: #A3101F; --color-maroon-700: #8B0000; --color-maroon-800: #6B0F1A;
  --color-maroon-900: #4A0A12; --color-maroon-950: #2A050A;
  --color-gold-50: #FFFBEA; --color-gold-100: #FEF3C3; --color-gold-300: #FADB5F;
  --color-gold-400: #F5C518; --color-gold-600: #B98A06; --color-gold-900: #5C4303;

  --font-sans: var(--font-inter), ui-sans-serif, system-ui, sans-serif;
  --font-display: var(--font-jakarta), var(--font-inter), ui-sans-serif, sans-serif;
  --font-mono: var(--font-geist-mono), ui-monospace, monospace;

  --radius-sm: calc(var(--radius) - 8px);   /* 8px  — chip kecil, checkbox */
  --radius-md: calc(var(--radius) - 4px);   /* 12px — input, tombol kecil */
  --radius-lg: var(--radius);               /* 16px — dropdown, popover */
  --radius-xl: calc(var(--radius) + 4px);   /* 20px */
  --radius-2xl: calc(var(--radius) + 8px);  /* 24px — kartu standar */
  --radius-3xl: calc(var(--radius) + 16px); /* 32px — kartu hero / dialog besar */

  --shadow-card: var(--shadow-card);
  --shadow-elevated: var(--shadow-elevated);
  --shadow-glow: var(--glow-maroon);

  --ease-apple: cubic-bezier(0.25, 0.1, 0.25, 1);
  --ease-out-expo: cubic-bezier(0.16, 1, 0.3, 1);
}

@layer base {
  * { @apply border-border outline-ring/50; }
  html { -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility; }
  body { @apply bg-background text-foreground font-sans; font-feature-settings: "cv11", "ss01"; }
  ::selection { background: color-mix(in srgb, var(--primary) 20%, transparent); }
  :focus-visible { @apply outline-2 outline-offset-2 outline-ring; }
}

@layer utilities {
  .glass { @apply bg-glass backdrop-blur-xl backdrop-saturate-150 border border-border; }
  .text-balance { text-wrap: balance; }
  .tabular { font-variant-numeric: tabular-nums; }
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
}
```

**Kelas yang dilarang:** hex literal di JSX (`bg-[#8B0000]`), `text-red-*`/`bg-yellow-*` untuk brand. Selalu pakai token: `bg-primary`, `hover:bg-primary-hover`, `text-brand`, `bg-brand-soft`, `bg-gold text-gold-foreground`.

---

## 3. Tipografi

### 3.1 Font
```ts
// src/app/fonts.ts
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
export const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
export const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"], weight: ["500", "600", "700", "800"], variable: "--font-jakarta", display: "swap",
});
```
- **Plus Jakarta Sans** (`font-display`) — heading, angka besar (IPK), judul kartu, hero. Karakter lokal (Jakarta) & geometris.
- **Inter** (`font-sans`) — body, tabel, form, UI kecil. Gunakan `tabular` untuk angka di tabel/nilai.

### 3.2 Skala

| Token | Ukuran / line-height | Weight | Tracking | Kelas Tailwind | Penggunaan |
|---|---|---|---|---|---|
| Display | 56/60 (mobile 40/44) | 800 | -0.03em | `font-display text-4xl md:text-[56px] font-extrabold tracking-[-0.03em]` | Hero landing |
| H1 | 36/40 | 700 | -0.02em | `font-display text-3xl md:text-4xl font-bold tracking-tight` | Judul halaman |
| H2 | 28/34 | 700 | -0.02em | `font-display text-2xl md:text-[28px] font-bold tracking-tight` | Section |
| H3 | 20/28 | 600 | -0.01em | `font-display text-xl font-semibold` | Judul kartu |
| Stat | 48/52 | 700 | -0.03em | `font-display text-5xl font-bold tabular` | IPK, angka KPI |
| Body-L | 17/26 | 400 | 0 | `text-[17px] leading-relaxed` | Paragraf utama (ukuran Apple) |
| Body | 15/22 | 400 | 0 | `text-[15px]` | Teks UI default |
| Small | 13/18 | 500 | 0 | `text-[13px] font-medium` | Label, meta, badge |
| Caption | 12/16 | 500 | 0.01em | `text-xs font-medium text-muted-foreground` | Timestamp, helper |
| Overline | 11/16 | 600 | 0.08em | `text-[11px] font-semibold uppercase tracking-[0.08em]` | Label kategori |

Aturan: maks. 2 weight per kartu; panjang baris 60–75 karakter; heading memakai `text-balance`.

---

## 4. Spacing, Radius, Elevasi & Glass

### 4.1 Spacing (basis 4 px)
| Konteks | Nilai |
|---|---|
| Padding kartu | `p-5` (mobile) · `p-6` (desktop) · kartu hero `p-8` |
| Gap Bento Grid | `gap-4` (mobile) · `gap-5` (desktop) |
| Jarak antar section | `space-y-10` / `py-12` |
| Padding halaman | `px-4 md:px-8 lg:px-10`, max-width konten `max-w-[1400px]` |
| Tinggi kontrol | input/tombol `h-10` (default), `h-11` (lg), `h-8` (sm) |

### 4.2 Radius (Apple geometry)
| Elemen | Kelas |
|---|---|
| Kartu konten, Bento tile | `rounded-2xl` (24px) |
| Kartu hero, dialog besar, sheet | `rounded-3xl` (32px) |
| Input, select, textarea | `rounded-xl` |
| Tombol, navbar, dock, tab pill, badge, search | `rounded-full` |
| Popover, dropdown menu | `rounded-2xl` dengan item `rounded-xl` |
| Avatar | `rounded-full`; thumbnail file `rounded-xl` |

Nested radius: radius dalam = radius luar − padding (mis. kartu `rounded-3xl p-2` → isi `rounded-2xl`).

### 4.3 Elevasi
| Level | Light | Dark | Pakai |
|---|---|---|---|
| 0 | border saja | border saja | Tabel, list |
| 1 | `shadow-card` | border `white/8` | Kartu |
| 2 | `shadow-elevated` | `shadow-elevated` | Popover, dropdown, dialog |
| Glow | — | `shadow-glow` | Kartu aktif/terpilih, tombol primary hover di gelap |

### 4.4 Glassmorphism
```tsx
<header className="glass fixed top-3 inset-x-3 md:inset-x-6 z-50 h-14 rounded-full px-3 shadow-elevated" />
```
- Hanya untuk: Floating Header, Dock, Command palette, Dialog overlay, Toast, Sticky KRS summary di mobile.
- Selalu sertakan fallback: `supports-[backdrop-filter]:bg-glass bg-surface-elevated`.

---

## 5. Motion System (Framer Motion)

Gunakan paket **`motion`** (penerus Framer Motion) — `import { motion, AnimatePresence } from "motion/react"`. Semua preset terpusat di `src/lib/motion.ts`.

```ts
// src/lib/motion.ts
import type { Transition, Variants } from "motion/react";

export const spring = {
  snappy: { type: "spring", stiffness: 500, damping: 30, mass: 0.6 },   // ikon, tombol, toggle
  smooth: { type: "spring", stiffness: 260, damping: 28 },              // kartu, panel, layout
  gentle: { type: "spring", stiffness: 140, damping: 22 },              // halaman, hero
  bouncy: { type: "spring", stiffness: 420, damping: 14 },              // sukses (check-in ✓)
} satisfies Record<string, Transition>;

export const duration = { fast: 0.15, base: 0.25, slow: 0.4, page: 0.5 } as const;
export const ease = { apple: [0.25, 0.1, 0.25, 1], outExpo: [0.16, 1, 0.3, 1] } as const;

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 12, filter: "blur(6px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: duration.slow, ease: ease.outExpo } },
};

export const stagger = (step = 0.06, delay = 0): Variants => ({
  hidden: {}, show: { transition: { staggerChildren: step, delayChildren: delay } },
});

export const pageTransition: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: duration.page, ease: ease.outExpo } },
  exit: { opacity: 0, y: -4, transition: { duration: duration.fast } },
};

export const press = { whileTap: { scale: 0.97 }, transition: spring.snappy } as const;
```

### 5.1 Aturan Motion
| Interaksi | Spesifikasi |
|---|---|
| Hover kartu | `y: -2`, shadow naik 1 level, `spring.smooth`. Tidak scale > 1.02. |
| Tekan tombol | `scale: 0.97`, `spring.snappy`. |
| Masuk halaman | `fadeUp` + stagger 60 ms untuk tile Bento (maks. 8 elemen di-stagger). |
| List berubah (tambah/hapus kelas KRS, notifikasi) | `AnimatePresence` + `layout` + `spring.smooth`. |
| Angka (IPK, SKS, counter absensi) | CountUp 0.8 s, `ease.outExpo`. |
| Sukses kritis (check-in, KRS diajukan) | Ikon check `pathLength 0→1` + `spring.bouncy` + haptic (`navigator.vibrate(30)` bila didukung). |
| Error | Shake horizontal `x: [0,-6,6,-4,4,0]` 0.35 s pada input. |
| Skeleton | Shimmer gradient 1.6 s linear infinite. |
| Reduced motion | `useReducedMotion()` → ganti transform dengan opacity saja; matikan Spotlight, Shiny, Blur. |

---

## 6. Ikonografi — Remix Icon

### 6.1 Aturan
- Library **wajib**: `@remixicon/react` (komponen tree-shakable, mis. `RiHome5Line`). Jangan campur dengan Lucide/Heroicons (termasuk default shadcn — ganti ikon bawaan shadcn ke Remix).
- **Gaya:** `Line` sebagai default; `Fill` untuk state **aktif/terpilih** (nav aktif, toggle on, favorit).
- **Ukuran:** 16 (inline teks kecil), **20 (default UI)**, 24 (nav, header), 28–32 (tile Bento), 48+ (empty state).
- **Warna:** `currentColor`; ikon aktif `text-brand`; ikon sekunder `text-muted-foreground`.
- Ikon-only button **wajib** `aria-label`; ikon dekoratif `aria-hidden`.

### 6.2 Komponen Standar `<AnimatedRemixIcon />`
Semua ikon **interaktif** (di tombol, nav, dock, toggle, kartu klik) wajib dibungkus komponen ini. Ikon statis di dalam teks boleh langsung memakai `Ri*`.

```tsx
// src/components/icons/animated-remix-icon.tsx
"use client";

import * as React from "react";
import type { RemixiconComponentType } from "@remixicon/react";
import { AnimatePresence, motion, useReducedMotion, type TargetAndTransition } from "motion/react";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type IconAnimation =
  | "scale"    // hover spring scale 1.12 (default)
  | "rotate"   // subtle rotate (pengaturan, refresh)
  | "wiggle"   // goyang (notifikasi/lonceng)
  | "bounce"   // lompat kecil (upload, download)
  | "nudge"    // geser kanan (panah, "lihat semua")
  | "morph"    // crossfade Line → Fill (nav aktif, toggle)
  | "none";

type Props = {
  icon: RemixiconComponentType;
  /** Varian Fill untuk animasi "morph" & state aktif */
  activeIcon?: RemixiconComponentType;
  animation?: IconAnimation;
  /** Paksa state aktif (mis. nav aktif) */
  active?: boolean;
  /** Animasi dipicu oleh hover elemen parent ber-class `group` */
  triggerOnGroupHover?: boolean;
  size?: number;
  className?: string;
  /** Wajib bila ikon berdiri sendiri tanpa teks */
  label?: string;
};

const hoverMap: Record<Exclude<IconAnimation, "morph" | "none">, TargetAndTransition> = {
  scale:  { scale: 1.12, transition: spring.snappy },
  rotate: { rotate: 90, transition: spring.smooth },
  wiggle: { rotate: [0, -14, 12, -8, 6, 0], transition: { duration: 0.5 } },
  bounce: { y: [0, -4, 0], transition: { duration: 0.45, ease: "easeOut" } },
  nudge:  { x: 3, transition: spring.snappy },
};

export function AnimatedRemixIcon({
  icon: Icon, activeIcon: ActiveIcon, animation = "scale", active = false,
  triggerOnGroupHover = false, size = 20, className, label,
}: Props) {
  const reduce = useReducedMotion();
  const [hovered, setHovered] = React.useState(false);
  const showActive = active || (animation === "morph" && hovered);
  const Current = showActive && ActiveIcon ? ActiveIcon : Icon;
  const hoverAnim = !reduce && animation !== "morph" && animation !== "none" ? hoverMap[animation] : undefined;

  return (
    <motion.span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center transition-colors duration-200",
        active ? "text-brand" : "text-current",
        triggerOnGroupHover && "group-hover:text-brand",
        className,
      )}
      style={{ width: size, height: size }}
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      whileHover={triggerOnGroupHover ? undefined : hoverAnim}
      whileTap={reduce ? undefined : { scale: 0.88, transition: spring.snappy }}
      variants={triggerOnGroupHover && hoverAnim ? { hover: hoverAnim } : undefined}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={showActive && ActiveIcon ? "active" : "idle"}
          className="absolute inset-0 inline-flex items-center justify-center"
          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6, filter: "blur(2px)" }}
          animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6, filter: "blur(2px)" }}
          transition={spring.snappy}
        >
          <Current size={size} />
        </motion.span>
      </AnimatePresence>
    </motion.span>
  );
}
```

**Pemakaian:**
```tsx
// Nav item: Line → Fill saat aktif/hover
<AnimatedRemixIcon icon={RiBookOpenLine} activeIcon={RiBookOpenFill} animation="morph" active={isActive} size={22} />

// Dipicu hover tombol parent
<motion.button whileHover="hover" className="group ...">
  <AnimatedRemixIcon icon={RiUploadCloud2Line} animation="bounce" triggerOnGroupHover /> Unggah Tugas
</motion.button>

// Ikon-only
<Button variant="ghost" size="icon" aria-label="Notifikasi">
  <AnimatedRemixIcon icon={RiNotification3Line} animation="wiggle" />
</Button>
```

### 6.3 Peta Ikon Navigasi

| Menu | Line / Fill | Animasi |
|---|---|---|
| Dashboard | `RiDashboardLine` / `RiDashboardFill` | morph |
| KRS | `RiFileList3Line` / `RiFileList3Fill` | morph |
| KHS & Nilai | `RiBarChartBoxLine` / `RiBarChartBoxFill` | morph |
| Transkrip | `RiFileTextLine` / `RiFileTextFill` | morph |
| Perkuliahan | `RiBookOpenLine` / `RiBookOpenFill` | morph |
| Tugas | `RiTaskLine` / `RiTaskFill` | morph |
| Absensi | `RiQrScan2Line` / `RiQrScan2Fill` | morph |
| Kelas (dosen) | `RiPresentationLine` / `RiPresentationFill` | morph |
| Gradebook | `RiTableLine` / `RiTableFill` | morph |
| Perwalian | `RiUserStarLine` / `RiUserStarFill` | morph |
| Pengumuman | `RiMegaphoneLine` / `RiMegaphoneFill` | wiggle |
| Notifikasi | `RiNotification3Line` / `RiNotification3Fill` | wiggle |
| Pengaturan | `RiSettings4Line` / `RiSettings4Fill` | rotate |
| Role Switcher | `RiUserSharedLine` | rotate |
| Tema | `RiSunLine` ↔ `RiMoonClearLine` | morph (rotate 180°) |
| Cari | `RiSearchLine` | scale |
| Upload | `RiUploadCloud2Line` | bounce |
| Download/Cetak | `RiDownload2Line` / `RiPrinterLine` | bounce |
| Lihat semua | `RiArrowRightLine` | nudge |
| Logout | `RiLogoutBoxRLine` | nudge |
| File PDF/DOC/ZIP/Video | `RiFilePdf2Line` / `RiFileWord2Line` / `RiFileZipLine` / `RiPlayCircleLine` | none (statis) |

---

## 7. Pola Komponen (React Bits × ui8.net)

Komponen React Bits disalin (copy-in, bukan dependency) ke `src/components/reactbits/`, dikonversi ke TypeScript, diganti warnanya ke token, dan wajib mendukung `prefers-reduced-motion`.

| Komponen | Sumber | Tempat dipakai | Kustomisasi wajib |
|---|---|---|---|
| **Spotlight Card** | React Bits | Kartu kelas (perkuliahan), tile Bento dashboard, kartu fitur landing | `spotlightColor` = `rgba(139,0,0,0.12)` light / `rgba(222,95,107,0.18)` dark; `rounded-2xl`; nonaktif di touch device |
| **Animated List** | React Bits | Deadline terdekat, notifikasi, pengumuman, feed submission masuk | Stagger 60 ms, maks. 6 item terlihat + fade gradient bawah |
| **Shiny Text** | React Bits | Badge "Sedang berlangsung", label "Baru", CTA hero | Kilau putih 20% di atas maroon; kecepatan 3 s; maks. 1 per layar |
| **Blur Text** | React Bits | Sapaan dashboard ("Selamat pagi, Rina"), heading hero landing | Animate by words, delay 80 ms, sekali saat mount |
| **Dock** | React Bits | Navigasi mobile (< 768 px) & quick actions dosen di desktop | `glass rounded-full`, magnification 1.4 (desktop saja), ikon `AnimatedRemixIcon` |
| **Count Up** | React Bits | IPK, IPS, SKS, jumlah tugas, counter hadir realtime | `tabular`, 2 desimal untuk IPK, separator `id-ID` |
| **Bento Grid** | ui8.net (pola) | Dashboard Mahasiswa & Dosen, landing "fitur" | Lihat §8 |
| **Segmented Control** | ui8.net / Apple | Filter status tugas, toggle semester, tab kelas | Pill `rounded-full`, indikator `layoutId` bergeser `spring.smooth` |
| **Stat Tile** | ui8.net | KPI kecil (SKS, kehadiran, tugas belum dinilai) | Ikon 28 di chip `bg-brand-soft rounded-xl`, angka `Stat`, delta chip |

### 7.1 Kustomisasi shadcn/ui

| Komponen | Override |
|---|---|
| `Button` | Varian: `default` (`bg-primary text-primary-foreground hover:bg-primary-hover rounded-full shadow-sm dark:hover:shadow-glow`), `secondary` (`bg-secondary`), `outline` (`border-border-strong bg-transparent`), `ghost`, `destructive`, `gold` (`bg-gold text-gold-foreground` — hanya CTA spesial), `link` (`text-brand`). Semua `rounded-full`, tinggi `h-10 px-5`, `font-medium`, wrap dengan `motion` `press`. Prop `loading` → spinner `RiLoader4Line animate-spin` + disabled. |
| `Card` | `rounded-2xl border bg-card shadow-card p-6`; `CardTitle` = H3. |
| `Input` / `Textarea` / `Select` | `rounded-xl h-10 bg-surface-muted border-transparent focus:bg-surface focus:border-ring/40 focus:ring-4 focus:ring-ring/10`. |
| `Badge` | `rounded-full px-2.5 h-6 text-[12px] font-medium`; varian sesuai §2.3. |
| `Table` | Header `text-[12px] uppercase tracking-wide text-muted-foreground bg-surface-muted`; row `h-12 hover:bg-accent`; sticky header; angka `tabular text-right`. |
| `Dialog` / `Sheet` | `rounded-3xl`, overlay `bg-black/40 backdrop-blur-sm`, masuk dengan `scale 0.96→1 + fade`. Sheet di mobile = bottom sheet `rounded-t-3xl` dengan handle. |
| `Tabs` | Pill segmented (lihat Segmented Control). |
| `Toast` | **Sonner**, posisi `top-center` (mobile) / `bottom-right` (desktop), `glass rounded-2xl`, ikon status Remix. |
| `Tooltip` | `rounded-lg bg-foreground text-background text-xs px-2 py-1`, delay 300 ms. |
| `Skeleton` | `rounded-xl bg-muted` + shimmer. |
| `Command` (⌘K) | `glass rounded-3xl`, grup: Navigasi, Mata Kuliah, Tugas, Aksi. |

### 7.2 Komponen Domain (wajib dibuat sekali, dipakai ulang)
`<StatusBadge status kind />`, `<StatTile />`, `<BentoGrid />`/`<BentoTile />`, `<CourseCard />`, `<ScheduleTimeline />` (KRS & jadwal), `<FileDropzone />`, `<FilePreview />`, `<GradeCell />` (inline edit), `<CountdownTimer />`, `<TokenDisplay />` (+ QR), `<EmptyState />`, `<PageHeader />`, `<RoleSwitcher />`, `<ThemeToggle />`, `<UserAvatar />`.

---

## 8. Layout & Wireframe

### 8.1 App Shell
```
Desktop (≥1024)                                        Mobile (<768)
┌──────────┬──────────────────────────────────────┐    ┌─────────────────────┐
│ Sidebar  │ ╭─ Floating Glass Header (pill) ───╮ │    │ ╭ Header (glass) ─╮ │
│ 264px    │ │ ⌘K Cari… · 🔔 · ☀ · [Role▾] · 👤 │ │    │ │ Logo   🔔  👤   │ │
│ (72px    │ ╰──────────────────────────────────╯ │    │ ╰─────────────────╯ │
│ collapsed│                                      │    │                     │
│ surface- │   PageHeader (H1 + aksi utama)       │    │  Konten (1 kolom)   │
│ muted)   │   Konten (max-w 1400, Bento/tabel)   │    │                     │
│          │                                      │    │ ╭─ Dock (glass) ──╮ │
│ Logo     │                                      │    │ │ ⌂  📄  📚  ✓  ⋯ │ │
│ Nav      │                                      │    │ ╰─────────────────╯ │
└──────────┴──────────────────────────────────────┘    └─────────────────────┘
```
Breakpoints: `sm 640 · md 768 · lg 1024 · xl 1280 · 2xl 1536`.

### 8.2 Dashboard Mahasiswa (Bento Grid, 12 kolom @lg)
```
┌───────────────────────────────┬───────────────┬───────────────┐
│ Sapaan (Blur Text) + tanggal  │  IPK  3,67 ▲  │  SKS 98/144   │
│ "Selamat pagi, Rina"          │  (Count Up)   │  (ring)       │
│ col-span-6                    │  col-span-3   │  col-span-3   │
├───────────────────────────────┴───────┬───────┴───────────────┤
│ Jadwal Hari Ini (timeline)            │ Deadline Terdekat     │
│ 08.00 Basis Data · R.301 ● Berlangsung│ (Animated List)       │
│        [Check-in]  (Shiny badge)      │                       │
│ col-span-8, row-span-2                │ col-span-4 row-span-2 │
├───────────────┬───────────────────────┼───────────────────────┤
│ Status KRS    │ Tren IPS (sparkline)  │ Pengumuman            │
│ col-span-3    │ col-span-5            │ col-span-4            │
└───────────────┴───────────────────────┴───────────────────────┘
mobile: 1 kolom; urutan: Sapaan → Jadwal → Deadline → IPK/SKS (2 kolom) → KRS → Pengumuman
```
```tsx
<BentoGrid className="grid grid-cols-1 md:grid-cols-6 lg:grid-cols-12 gap-4 lg:gap-5 auto-rows-[minmax(140px,auto)]">
  <BentoTile className="md:col-span-6 lg:col-span-6" /> ...
</BentoGrid>
```

### 8.3 Dashboard Dosen
Baris 1: Sapaan (6) · Kelas hari ini (3) · Belum dinilai (3, badge gold bila > 0). Baris 2: Jadwal mengajar + tombol "Buka Absensi" (8) · KRS menunggu (4, Animated List). Baris 3: Submission terbaru (6) · Rata-rata kehadiran per kelas (6, bar chart).

### 8.4 Layar Khusus
- **KRS:** split view — kiri daftar kelas (filter + tabel/kartu), kanan **sticky summary** (`lg:sticky top-24`, total SKS ring, `<ScheduleTimeline />` mingguan dengan blok bentrok `bg-destructive/15 border-destructive`). Mobile: summary jadi bottom bar glass yang bisa ditarik.
- **Gradebook:** tabel full-width, kolom nama sticky kiri, header sticky, sel aktif `ring-2 ring-ring`, sel tersimpan kilat `bg-success/10` 600 ms.
- **Presentasi Absensi:** latar `maroon-950` → `#0A0A0C` radial, token `font-mono text-[120px] tracking-[0.2em]`, QR 320 px dalam kartu putih `rounded-3xl`, countdown ring, counter hadir Count Up.
- **Check-in:** satu kolom, input OTP 6 kotak (`rounded-xl`, auto-advance, paste-friendly), tombol "Scan QR", animasi sukses check ✓ besar + konfeti halus maroon/gold (maks. 1 s).

---

## 9. State UI Wajib

| State | Standar |
|---|---|
| Loading | Skeleton dengan bentuk konten nyata (bukan spinner layar penuh). `loading.tsx` per route. |
| Empty | `<EmptyState>`: ikon Remix 48 px dalam lingkaran `bg-brand-soft`, judul, deskripsi 1 kalimat, CTA (bila ada aksi). Contoh: "Belum ada tugas. Santai dulu ☕". |
| Error | `error.tsx` per segmen: pesan manusiawi + tombol "Coba lagi" (`reset()`); error form inline di bawah field (`text-destructive text-[13px]`). |
| Success | Toast Sonner + update optimistik; aksi kritis pakai animasi sukses. |
| Disabled | `opacity-50 cursor-not-allowed` + tooltip alasan (mis. "Masa KRS ditutup"). |
| Offline | Banner glass atas "Anda sedang offline" (event `online/offline`). |

---

## 10. Aksesibilitas

- Kontras teks ≥ 4,5:1 (teks besar ≥ 3:1). Cek tiap pasangan token baru.
- Focus ring: `outline-2 outline-offset-2 outline-ring` — tidak boleh dihapus.
- Semua aksi dapat dijalankan dengan keyboard; gradebook mendukung panah/Tab/Enter/Esc.
- Status tidak hanya dengan warna — selalu ada label/ikon.
- Form: `<Label>` terhubung, `aria-invalid`, `aria-describedby` ke pesan error.
- Live region (`aria-live="polite"`) untuk counter absensi, toast, hasil validasi KRS.
- Gerakan: hormati `prefers-reduced-motion`; tidak ada animasi berkedip > 3×/detik.
- Bahasa: `<html lang="id">`.

---

## 11. Handoff Pen.dev / Penpot

| Aspek | Konvensi |
|---|---|
| Token | Nama token di file desain **identik** dengan CSS variable (`primary`, `primary-hover`, `surface-muted`, `maroon-700`, `gold-400`, …). Buat dua theme set: `Light (Apple)` & `Dark (Obsidian)`. |
| Tipografi | Text styles: `Display`, `H1`, `H2`, `H3`, `Stat`, `Body-L`, `Body`, `Small`, `Caption`, `Overline`. |
| Frame | Desktop 1440×1024, Laptop 1280×800, Tablet 768×1024, Mobile 390×844. Grid 12 kolom (gutter 20, margin 40) / 4 kolom mobile (gutter 16, margin 16). |
| Komponen | Nama komponen desain = nama komponen React (`Button/Primary/Default`, `StatusBadge/Late`, `BentoTile/Stat`). Varian = props. |
| Ikon | Gunakan set Remix Icon di file desain dengan nama sama (`ri-book-open-line`). |
| Halaman desain | `00 Cover` · `01 Tokens` · `02 Components` · `03 Mahasiswa` · `04 Dosen` · `05 Admin` · `06 Motion Notes` · `07 Prototype Flows` (KRS, Tugas, Absensi). |
| Motion notes | Tulis preset (`spring.smooth`, `fadeUp`) pada anotasi prototipe agar developer memetakan 1:1. |

---

## 12. Do & Don't

| ✅ Do | ❌ Don't |
|---|---|
| Tombol primary maroon, satu per area | Tiga tombol maroon berdampingan |
| Gold untuk dot unread & badge DEMO | Gold untuk latar section / teks paragraf |
| `rounded-2xl` kartu, `rounded-full` tombol | Sudut tajam `rounded-none`/`rounded-sm` di kartu |
| Glass di header/dock | Glass di setiap kartu konten |
| Ikon Remix + `AnimatedRemixIcon` untuk interaktif | Campur Lucide/emoji sebagai ikon UI |
| Animasi spring singkat | Animasi > 600 ms untuk interaksi UI |
| Token CSS (`bg-primary`) | Hex literal di className |
| Skeleton sesuai bentuk konten | Spinner layar penuh |
