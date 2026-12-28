import { AuthApiError, AuthRetryableFetchError, AuthSessionMissingError } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";

import { AuthUnavailableError, getUserResilient } from "./get-user";

type Result = { data: { user: { id: string } | null }; error: Error | null };

function client(...results: Result[]) {
  const getUser = vi.fn();
  for (const r of results) getUser.mockResolvedValueOnce(r);
  return { client: { auth: { getUser } } as unknown as Parameters<typeof getUserResilient>[0], getUser };
}

const none = (error: Error | null): Result => ({ data: { user: null }, error });

describe("getUserResilient", () => {
  it("mengembalikan user bila ada", async () => {
    const { client: c } = client({ data: { user: { id: "u1" } }, error: null });
    await expect(getUserResilient(c)).resolves.toEqual({ id: "u1" });
  });

  it("null bila tidak ada sesi (bukan gangguan)", async () => {
    const { client: c, getUser } = client(none(new AuthSessionMissingError()));
    await expect(getUserResilient(c)).resolves.toBeNull();
    expect(getUser).toHaveBeenCalledTimes(1);
  });

  it("null bila token ditolak (4xx) tanpa mencoba ulang", async () => {
    const { client: c, getUser } = client(none(new AuthApiError("bad jwt", 403, "bad_jwt")));
    await expect(getUserResilient(c)).resolves.toBeNull();
    expect(getUser).toHaveBeenCalledTimes(1);
  });

  it("mencoba ulang sekali saat Auth timeout lalu berhasil", async () => {
    const { client: c, getUser } = client(none(new AuthRetryableFetchError("timeout", 0)), {
      data: { user: { id: "u2" } },
      error: null,
    });
    await expect(getUserResilient(c)).resolves.toEqual({ id: "u2" });
    expect(getUser).toHaveBeenCalledTimes(2);
  });

  it("melempar AuthUnavailableError bila Auth tetap gagal (5xx)", async () => {
    const err = () => none(new AuthApiError("down", 503, "unexpected_failure"));
    const { client: c } = client(err(), err());
    await expect(getUserResilient(c)).rejects.toBeInstanceOf(AuthUnavailableError);
  });
});
