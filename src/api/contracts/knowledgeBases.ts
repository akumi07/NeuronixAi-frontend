import { z } from 'zod'

export const knowledgeBase = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string().nullish(),
  documentCount: z.number().nullish().transform((n) => n ?? 0),
  readyDocumentCount: z.number().nullish().transform((n) => n ?? 0),
})
export type KnowledgeBase = z.infer<typeof knowledgeBase>
export const knowledgeBaseList = z.array(knowledgeBase)
