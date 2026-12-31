import { z } from 'zod'

const orEmpty = <T extends z.ZodType>(item: T) => z.array(item).nullish().transform((v) => v ?? [])

export const agentName = z.enum(['general', 'knowledge', 'planning', 'coding', 'research'])
export type AgentName = z.infer<typeof agentName>

export const citation = z.object({ number: z.number(), documentId: z.number(), documentName: z.string(), page: z.number(), snippet: z.string() })
export type Citation = z.infer<typeof citation>

export const source = z.object({ number: z.number(), title: z.string(), url: z.string() })
export type Source = z.infer<typeof source>

/** What one agent did in a task of several agents. */
export const step = z.object({ agent: agentName, status: z.string(), startedAt: z.string(), finishedAt: z.string() })
export type Step = z.infer<typeof step>

export const chatMessage = z.object({
  id: z.number(),
  role: z.string(),
  content: z.string().nullish().transform((c) => c ?? ''),
  createdAt: z.string(),
  status: z.enum(['RUNNING', 'COMPLETED', 'INTERRUPTED']).catch('COMPLETED'),
  agent: agentName.nullish().catch(null),
  routeReason: z.string().nullish(),
  citations: orEmpty(citation),
  sources: orEmpty(source),
  stages: orEmpty(agentName),
  team: orEmpty(agentName),
  steps: orEmpty(step),
})
export type ChatMessage = z.infer<typeof chatMessage>
export const messageList = z.array(chatMessage)

export const conversation = z.object({ id: z.number(), title: z.string().nullish().transform((t) => t?.trim() || 'Untitled chat'), createdAt: z.string(), updatedAt: z.string() })
export type Conversation = z.infer<typeof conversation>
export const conversationList = z.array(conversation)

export const attachments = z.object({ knowledgeBaseIds: z.array(z.number()), documentIds: z.array(z.number()) })
export type Attachments = z.infer<typeof attachments>
export const NO_ATTACHMENTS: Attachments = { knowledgeBaseIds: [], documentIds: [] }

/** The events of POST /chat/stream and /chat/{id}/continue. Unknown ones are ignored, so the backend can add more. */
export const turnEvents = {
  start: z.object({ conversationId: z.number(), questionId: z.number(), answerId: z.number() }),
  route: z.object({ agent: agentName, routeReason: z.string().nullish(), team: orEmpty(agentName) }),
  /** An answer goes on: how much of its old text stays. */
  resume: z.object({ keep: z.number(), restarted: z.boolean() }),
  stage: z.object({ agent: agentName, status: z.string(), result: step.nullish() }),
  tool: z.object({ name: z.string(), status: z.string() }),
  token: z.object({ text: z.string() }),
  done: z.object({ conversationId: z.number(), message: chatMessage }),
  error: z.object({ status: z.number(), error: z.string() }),
}
