import { describe, expect, it } from 'vitest'
import { createEventParser, type StreamEvent } from './eventStream'

const parse = (...parts: string[]) => {
  const events: StreamEvent[] = []
  const feed = createEventParser((e) => events.push(e))
  parts.forEach(feed)
  return events
}

describe('createEventParser', () => {
  it('reads named events and ignores keep-alive comments', () => {
    expect(parse(':keep-alive\n\nevent:connected\ndata:{}\n\n')).toEqual([{ event: 'connected', data: '{}' }])
  })
  it('joins events that arrive in pieces', () => {
    expect(parse('event:noti', 'fication\ndata:{"a":', '1}\n', '\nevent:x\ndata:2\n\n')).toEqual([{ event: 'notification', data: '{"a":1}' }, { event: 'x', data: '2' }])
  })
  it('does not report an unfinished event', () => {
    expect(parse('event:x\ndata:1\n')).toEqual([])
  })
})
