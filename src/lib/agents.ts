import { BookOpenText, Code2, ListChecks, MessageCircle, Search, type LucideIcon } from 'lucide-react'
import type { AgentName } from '../api/contracts/chat'

export interface AgentInfo {
  id: AgentName
  name: string
  description: string
  /** For icons and lines only. Text uses the theme colours, so it stays readable. */
  color: string
  Icon: LucideIcon
}

export const AGENTS: AgentInfo[] = [
  { id: 'general', name: 'General', description: 'Questions, writing and everyday help', color: '#E8604C', Icon: MessageCircle },
  { id: 'knowledge', name: 'Knowledge', description: 'Answers from your documents, with page numbers', color: '#1FA577', Icon: BookOpenText },
  { id: 'planning', name: 'Planning', description: 'Turns a goal into clear steps', color: '#8B66F5', Icon: ListChecks },
  { id: 'coding', name: 'Coding', description: 'Writes, explains and fixes code', color: '#3685F5', Icon: Code2 },
  { id: 'research', name: 'Research', description: 'Searches the web and names its sources', color: '#D18A14', Icon: Search },
]

export const agentInfo = (id: AgentName): AgentInfo => AGENTS.find((a) => a.id === id) ?? AGENTS[0]
