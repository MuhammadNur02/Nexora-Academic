import { connection } from "next/server";

import { createAnonRpcClient } from "@/lib/delivery/config";

/** Health check untuk uptime monitor: aplikasi hidup + database menjawab. */
export async function GET() {
  await connection();
  const started = performance.now();
  const { data, error } = await createAnonRpcClient().rpc("health_check");
  const latencyMs = Math.round(performance.now() - started);
  const ok = !error && typeof data === "object" && data !== null && "db" in data && data.db === "ok";
  return Response.json(
    { ok, app: "up", database: ok ? "up" : "down", latencyMs, time: new Date().toISOString() },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
