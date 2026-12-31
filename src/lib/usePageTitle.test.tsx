// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { Page } from '../components/Page'

afterEach(cleanup)

it('every page names itself in the browser tab', () => {
  document.title = 'Chat · NeuronixAI'
  const { rerender } = render(<Page title="Knowledge">x</Page>)
  expect(document.title).toBe('Knowledge · NeuronixAI')
  rerender(<Page title="Usage">x</Page>)
  expect(document.title).toBe('Usage · NeuronixAI')
})
