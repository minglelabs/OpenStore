import { z } from "zod";

import { eventTypes } from "@/server/transparency/log";

export const commandSchema = z.object({
  type: z.enum(eventTypes),
  caseId: z.string().trim().min(1).optional(),
  appSlug: z.string().trim().min(1).optional(),
  appVersion: z.string().trim().min(1).max(40).optional(),
  ruleIds: z.array(z.string()).optional(),
  statement: z.string().trim().max(4_000).default(""),
  emergency: z.boolean().optional(),
});
