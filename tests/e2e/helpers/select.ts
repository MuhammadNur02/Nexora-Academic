import type { Locator, Page } from "@playwright/test";

/**
 * Memilih opsi pada dropdown kustom (Radix Select, `@/components/ui/select`): klik pemicu
 * berdasarkan label, lalu klik opsi (role="option") di panel yang di-portal ke <body>.
 */
export async function pickOption(scope: Page | Locator, label: string | RegExp, option: string | RegExp) {
  const page = "page" in scope && typeof scope.page === "function" ? scope.page() : (scope as Page);
  await scope.getByLabel(label).click();
  await page.getByRole("option", { name: option, exact: typeof option === "string" }).click();
}
