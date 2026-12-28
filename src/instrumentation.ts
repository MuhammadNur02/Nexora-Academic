import type { Instrumentation } from "next";

/** Error server (render, route handler, server action, proxy) dicatat ke app_errors. */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { logAppError } = await import("@/lib/delivery/log-error");
  const error = err instanceof Error ? err : new Error(String(err));
  const digest =
    typeof err === "object" && err !== null && "digest" in err
      ? String((err as { digest: unknown }).digest)
      : null;
  await logAppError({
    kind: "server",
    message: `${error.message} [${context.routeType} ${context.routePath}]`,
    digest,
    path: request.path,
    method: request.method,
    stack: error.stack ?? null,
  });
};
