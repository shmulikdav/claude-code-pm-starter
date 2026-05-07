import { z } from "zod";

export const templateLineSchema = z.object({
  description: z.string().min(1).max(500),
  quantity: z.number().positive(),
  unitPriceCents: z.number().int().nonnegative(),
});

export const createTemplateSchema = z.object({
  name: z.string().min(1).max(100),
  notes: z.string().max(2000).nullable().optional(),
  lines: z.array(templateLineSchema).min(1),
});

export const renameTemplateSchema = z.object({
  name: z.string().min(1).max(100),
});

export type CreateTemplateInput = z.infer<typeof createTemplateSchema>;
export type RenameTemplateInput = z.infer<typeof renameTemplateSchema>;
