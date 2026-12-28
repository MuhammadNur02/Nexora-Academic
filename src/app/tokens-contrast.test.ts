import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * T3.1.5 — kontras WCAG 2.1 semua pasangan token teks/latar di light & dark.
 * Teks normal ≥ 4,5:1; komponen UI/ikon & teks besar ≥ 3:1. Warna rgba dikomposit di atas latarnya.
 */
const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");

function block(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  const body = css.slice(start, css.indexOf("\n}", start));
  return Object.fromEntries(
    [...body.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1] ?? "", (m[2] ?? "").trim()]),
  );
}

type Rgba = [number, number, number, number];
function parse(v: string): Rgba {
  const h = /^#([0-9a-f]{6})$/i.exec(v);
  if (h?.[1]) return [0, 2, 4].map((i) => parseInt(h[1]?.slice(i, i + 2) ?? "0", 16)).concat(1) as Rgba;
  const r = /^rgba?\(([^)]+)\)$/.exec(v);
  if (r?.[1]) {
    const [a = 0, b = 0, c = 0, d = 1] = r[1].split(",").map((x) => Number(x.trim()));
    return [a, b, c, d];
  }
  throw new Error(`warna tidak didukung: ${v}`);
}
const over = (fg: Rgba, bg: Rgba): Rgba =>
  [0, 1, 2].map((i) => (fg[i] ?? 0) * fg[3] + (bg[i] ?? 0) * (1 - fg[3])).concat(1) as Rgba;
const lum = (c: Rgba) =>
  [0, 1, 2]
    .map((i) => (c[i] ?? 0) / 255)
    .map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
    .reduce((s, x, i) => s + x * ([0.2126, 0.7152, 0.0722][i] ?? 0), 0);
function ratio(fg: Rgba, bg: Rgba): number {
  const [a, b] = [lum(over(fg, bg)), lum(bg)];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** [teks, latar, minimum]. Latar "soft" (rgba) dikomposit di atas `surface`. */
const PAIRS: [string, string, number][] = [
  ...["background", "surface", "surface-muted", "surface-elevated"].flatMap(
    (bg): [string, string, number][] => [
      ["foreground", bg, 4.5],
      ["muted-foreground", bg, 4.5],
      ["subtle-foreground", bg, 4.5],
      ["brand-text", bg, 4.5],
    ],
  ),
  ["primary-foreground", "primary", 4.5],
  ["primary-foreground", "primary-hover", 4.5],
  ["accent-gold-foreground", "accent-gold", 4.5],
  ["secondary-foreground", "secondary", 4.5],
  ["brand-text", "brand-soft", 4.5],
  ["destructive", "danger-soft", 4.5],
  ["success", "success-soft", 4.5],
  ["warning", "warning-soft", 4.5],
  ["info", "info-soft", 4.5],
  ["ring", "background", 3],
  ["chart-ips", "surface", 3],
  ["chart-ipk", "surface", 3],
  ["gold-text", "gold-soft", 4.5],
  ["gold-text", "surface", 4.5],
  ["navy", "navy-soft", 4.5],
  ["navy", "surface", 4.5],
  ["sidebar-foreground", "sidebar", 4.5],
  ["sidebar-muted", "sidebar", 4.5],
  ["sidebar-primary", "sidebar", 3],
  ["sidebar-accent-foreground", "sidebar", 4.5],
  ["inverse-foreground", "inverse", 4.5],
  ["inverse-muted", "inverse", 4.5],
];

describe.each([
  ["light", ":root"],
  ["dark", ".dark"],
])("kontras token %s", (_mode, selector) => {
  const t = { ...block(":root"), ...block(selector) };
  const solid = (name: string, base: Rgba): Rgba => over(parse(t[name] ?? ""), base);

  it.each(PAIRS)("%s di atas %s ≥ %d:1", (fg, bg, min) => {
    const surface = parse(t.surface ?? "");
    const back = solid(bg, surface);
    expect(ratio(parse(t[fg] ?? ""), back)).toBeGreaterThanOrEqual(min);
  });
});
