// @vitest-environment jsdom
import { createRef, useState } from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AgentName } from '../../../api/contracts/chat'
import { Composer } from './Composer'

afterEach(cleanup)

function setUp(answering = false) {
  const onSend = vi.fn()
  const onAgent = vi.fn()
  function Box() {
    const [text, setText] = useState('')
    const [agent, setAgent] = useState<AgentName | null>(null)
    return <Composer text={text} onText={setText} onSend={() => onSend(text)} agent={agent} onAgent={(a) => { onAgent(a); setAgent(a) }} chips={[]}
      onAttach={() => {}} answering={answering} stopping={false} onStop={() => {}} textareaRef={createRef()} />
  }
  render(<Box />)
  return { onSend, onAgent, box: screen.getByLabelText<HTMLTextAreaElement>('Your message') }
}

describe('Composer', () => {
  it('sends with Enter and starts a new line with Shift+Enter', async () => {
    const { onSend, box } = setUp()
    await userEvent.type(box, 'one{Shift>}{Enter}{/Shift}two')
    expect(onSend).not.toHaveBeenCalled()
    await userEvent.type(box, '{Enter}')
    expect(onSend).toHaveBeenCalledExactlyOnceWith('one\ntwo')
  })
  it('does not send blanks', async () => {
    const { onSend, box } = setUp()
    await userEvent.type(box, '  {Enter}')
    expect(onSend).not.toHaveBeenCalled()
  })
  it('keeps the text while an answer is being written', async () => {
    const { onSend, box } = setUp(true)
    await userEvent.type(box, 'next{Enter}')
    expect(onSend).not.toHaveBeenCalled()
    expect(box.value).toBe('next')
    expect(screen.getByRole('button', { name: 'Stop' })).toBeTruthy()
  })
  it('lets the user choose an agent', async () => {
    const { onAgent } = setUp()
    await userEvent.click(screen.getByRole('button', { name: 'Agent: Auto' }))
    await userEvent.click(screen.getByRole('radio', { name: /Coding/ }))
    expect(onAgent).toHaveBeenCalledExactlyOnceWith('coding')
    expect(screen.getByRole('button', { name: 'Agent: Coding' })).toBeTruthy()
  })
})
