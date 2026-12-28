import { beforeEach, describe, expect, it, vi } from "vitest";

/** T6.2.5 — Role Switcher mati total saat NEXT_PUBLIC_DEMO_MODE=false (guard di server, bukan hanya UI). */
const createClient = vi.fn();
const serverEnv = vi.fn();

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient }));
vi.mock("@/config/env.server", () => ({ serverEnv }));
vi.mock("@/config/env", () => ({ env: { NEXT_PUBLIC_DEMO_MODE: false } }));

describe("switchRoleAction saat mode demo nonaktif", () => {
  beforeEach(() => {
    createClient.mockReset();
    serverEnv.mockReset();
  });

  it("menolak sebelum menyentuh Supabase atau rahasia server", async () => {
    const { switchRoleAction } = await import("./actions");
    for (const role of ["mahasiswa", "dosen", "admin"]) {
      expect(await switchRoleAction({ role })).toEqual({ ok: false, error: "Mode demo tidak aktif" });
    }
    expect(createClient).not.toHaveBeenCalled();
    expect(serverEnv).not.toHaveBeenCalled();
  });
});
