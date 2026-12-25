import type { Notification } from '../../api/contracts/notifications'

export function describeNotification({ type, subjectName }: Pick<Notification, 'type' | 'subjectName'>): { text: string; to: string } {
  switch (type) {
    case 'DOCUMENT_READY': return { text: `“${subjectName}” is ready. You can ask questions about it.`, to: '/app/knowledge' }
    case 'DOCUMENT_FAILED': return { text: `“${subjectName}” couldn’t be processed.`, to: '/app/knowledge' }
    case 'TASK_DONE': return { text: `“${subjectName}” is finished.`, to: '/app/tasks' }
    default: return { text: subjectName, to: '/app' }
  }
}
