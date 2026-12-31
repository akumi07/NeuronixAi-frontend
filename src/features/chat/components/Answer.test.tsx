// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { chatMessage } from '../../../api/contracts/chat'
import { Answer } from './Answer'
import { Markdown } from './Markdown'

afterEach(cleanup)
const answer = (extra: object) => chatMessage.parse({ id: 2, role: 'ASSISTANT', content: 'Text', createdAt: '', ...extra })

describe('Markdown', () => {
  it('never uses HTML, scripts or pictures from an answer', () => {
    const { container } = render(<Markdown text={'<img src=x onerror=alert(1)> <script>alert(1)</script>\n\n![secret](https://evil.example/?q=secret)\n\n[click](javascript:alert(1))'} />)
    expect(container.querySelector('img, script, a')).toBeNull()
  })
  it('opens links in a new tab without telling where the user came from', () => {
    render(<Markdown text="[docs](https://example.com)" />)
    expect(screen.getByRole('link', { name: 'docs' }).getAttribute('rel')).toContain('noreferrer')
  })
  it('shows tables, and code with its language', () => {
    render(<Markdown text={'| a | b |\n|---|---|\n| 1 | 2 |\n\n```java\nint x = arr[1];\n```'} />)
    expect(screen.getByRole('table')).toBeTruthy()
    expect(screen.getByText('java')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Copy' })).toBeTruthy()
  })
})

describe('Answer', () => {
  it('opens the source of a citation', async () => {
    render(<Answer live={null} message={answer({ agent: 'knowledge', routeReason: 'About your files', content: 'You get 25 days [1], not [7]. `arr[1]`', citations: [{ number: 1, documentId: 5, documentName: 'handbook.pdf', page: 2, snippet: 'Twenty five days' }] })} />)
    expect(screen.getByText('About your files')).toBeTruthy()
    expect(screen.getAllByRole('button', { name: /handbook\.pdf/ })).toHaveLength(2) // in the text and below it
    expect(screen.getByText(/not \[7\]/)).toBeTruthy()

    await userEvent.click(screen.getByRole('button', { name: 'Source 1: handbook.pdf, page 2' }))
    const dialog = screen.getByRole('dialog', { name: 'handbook.pdf' })
    expect(within(dialog).getByText('Twenty five days')).toBeTruthy()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
  })
  it('ignores web sources with a dangerous address', () => {
    render(<Answer live={null} message={answer({ content: 'x [1]', sources: [{ number: 1, title: 'Bad', url: 'javascript:alert(1)' }] })} />)
    expect(screen.queryByRole('link')).toBeNull()
  })
  it('offers to continue a stopped answer', async () => {
    const onContinue = vi.fn()
    render(<Answer live={null} message={answer({ status: 'INTERRUPTED', stages: ['knowledge', 'planning'] })} onContinue={onContinue} />)
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual([expect.stringContaining('finished'), expect.stringContaining('finished'), expect.stringContaining('waiting')])
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(onContinue).toHaveBeenCalledOnce()
  })
  it('names every agent of a team, and the step that failed', () => {
    const step = { startedAt: '2026-12-31T10:00:00Z', finishedAt: '2026-12-31T10:00:03Z' }
    render(<Answer live={null} message={answer({ status: 'INTERRUPTED', agent: 'coding', team: ['research', 'coding'], stages: ['research'], steps: [{ agent: 'research', status: 'completed', ...step }, { agent: 'coding', status: 'failed', ...step }] })} />)
    expect(screen.getByRole('article', { name: 'Answer from the Research and Coding agents' })).toBeTruthy()
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual([expect.stringContaining('Research, finished'), expect.stringContaining('Code, failed')])
  })
})
