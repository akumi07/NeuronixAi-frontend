import type { Notification } from '../../api/contracts/notifications'

export function describeNotification({ type, subjectId, subjectName }: Pick<Notification, 'type' | 'subjectId' | 'subjectName'>): { text: string; to: string } {
  switch (type) {
    case 'DOCUMENT_READY': return { text: `“${subjectName}” is ready. You can ask questions about it.`, to: '/app/knowledge' }
    case 'DOCUMENT_FAILED': return { text: `“${subjectName}” couldn’t be processed.`, to: '/app/knowledge' }
    case 'TASK_DONE': return { text: `“${subjectName}” is finished.`, to: subjectId ? `/app/chat/${subjectId}` : '/app/chat' }
    default: return { text: subjectName, to: '/app' }
  }
}
