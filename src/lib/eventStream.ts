export interface StreamEvent { event: string; data: string }

/** Turns the text of a Server-Sent Events stream into events. Text can arrive cut at any place. */
export function createEventParser(onEvent: (e: StreamEvent) => void): (text: string) => void {
  let buffer = ''
  return (text) => {
    buffer += text
    const blocks = buffer.split(/\r?\n\r?\n/)
    buffer = blocks.pop() ?? ''
    for (const block of blocks) {
      let event = 'message'
      const data: string[] = []
      for (const line of block.split(/\r?\n/)) {
        if (line.startsWith('event:')) event = line.slice(6).trim()
        else if (line.startsWith('data:')) data.push(line.slice(5).replace(/^ /, ''))
      }
      if (data.length) onEvent({ event, data: data.join('\n') })
    }
  }
}
