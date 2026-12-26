import type { LucideIcon } from 'lucide-react'
import type { AgentName } from '../../../api/contracts/chat'
import { AGENTS as AGENT_INFO } from '../../../lib/agents'

/** Routes the landing page links to. */
export const ROUTES = {
  login: '/login',
  register: '/register',
} as const

export const NAV_LINKS = [
  { label: 'Product', href: '#product' },
  { label: 'Agents', href: '#agents' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Capabilities', href: '#capabilities' },
] as const

export type AgentId = AgentName

export interface Agent {
  id: AgentId
  name: string
  short: string
  description: string
  color: string
  icon: LucideIcon
}

const DETAILS: Record<AgentId, { short: string; description: string }> = {
  general: { short: 'Answers & writes', description: 'Answers questions, writes and improves texts, and remembers what you said earlier in the chat.' },
  knowledge: { short: 'Reads your PDFs', description: 'Answers from your own documents and shows the page. If the answer isn’t there, it says so.' },
  planning: { short: 'Makes the plan', description: 'Turns a goal into clear steps you can start with today.' },
  coding: { short: 'Builds & fixes', description: 'Writes, explains and fixes code, with highlighting and one-click copy.' },
  research: { short: 'Searches the web', description: 'Searches the web, reads the best pages and names its sources.' },
}

export const AGENTS: Agent[] = AGENT_INFO.map(({ id, name, color, Icon }) => ({ id, name: `${name} Agent`, color, icon: Icon, ...DETAILS[id] }))

export const AGENT_BY_ID = Object.fromEntries(AGENTS.map((a) => [a.id, a])) as Record<AgentId, Agent>

export interface WorkflowExample {
  id: string
  label: string
  request: string
  steps: AgentId[]
  outcome: string
  color: string
}

export const WORKFLOW_EXAMPLES: WorkflowExample[] = [
  { id: 'build', label: 'PDF to code', request: 'Here’s my requirements PDF, build it.', steps: ['knowledge', 'planning', 'coding'], outcome: 'Working code', color: '#7047EB' },
  { id: 'knowledge', label: 'Documents', request: 'How many vacation days do I get?', steps: ['knowledge'], outcome: 'Answer with page number', color: '#178A62' },
  { id: 'coding', label: 'Coding', request: 'Help me fix this Java exception.', steps: ['coding'], outcome: 'Explained fix', color: '#2A72D8' },
]

export const HOW_IT_WORKS = [
  { title: 'Say what you need', body: 'Write a message, or speak. Attach PDFs if the answer is in your documents.' },
  { title: 'The right agent answers', body: 'NeuronixAI chooses an agent and tells you why. You can also pick one yourself.' },
  { title: 'Watch it work', body: 'The answer appears while it is written. Stop it, continue it later, or leave: you get a message when it’s done.' },
] as const

export const CAPABILITIES = [
  { title: 'Automatic choice of agent', body: 'You see who answers, and why.', color: '#7047EB' },
  { title: 'From a PDF to code', body: 'Three agents work together: requirements, plan, code.', color: '#5145CD' },
  { title: 'Answers you can check', body: 'Every fact from a document links to its page.', color: '#1FA577' },
  { title: 'Knowledge bases', body: 'Group your PDFs and use them in any chat.', color: '#3685F5' },
  { title: 'Stop and continue', body: 'A stopped task goes on where it ended.', color: '#E8604C' },
  { title: 'Web research', body: 'Answers with links to the pages they come from.', color: '#D18A14' },
  { title: 'Voice input', body: 'Speak instead of typing.', color: '#20C9D7' },
  { title: 'Your data is yours', body: 'Only you can see it, and you can delete all of it.', color: '#7047EB' },
] as const

export const FOOTER_LINKS = {
  Product: [
    { label: 'Product', href: '#product' },
    { label: 'Agents', href: '#agents' },
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'Capabilities', href: '#capabilities' },
  ],
} as const
