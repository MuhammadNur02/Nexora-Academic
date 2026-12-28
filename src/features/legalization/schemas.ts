import { z } from "zod";

import { LEGALIZATION_STATUSES } from "./constants";

export const transcriptRequestSchema = z.object({
  copies: z.coerce.number().int().min(1, "Minimal 1 lembar").max(10, "Maksimal 10 lembar"),
  purpose: z.string().trim().min(3, "Tuliskan keperluan (min. 3 karakter)").max(200, "Maksimal 200 karakter"),
});

export const processRequestSchema = z.object({
  id: z.uuid(),
  status: z.enum(LEGALIZATION_STATUSES),
  adminNote: z.string().trim().max(500, "Maksimal 500 karakter"),
});
