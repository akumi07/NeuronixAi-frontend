interface Node { type: string; tagName?: string; value?: string; properties?: Record<string, unknown>; children?: Node[] }

const SKIP = new Set(['code', 'pre', 'a'])

/** Turns the [1] of an answer into <cite data-number="1">, for numbers that really have a source. Code stays as it is. */
export function citeNumbers({ known }: { known: ReadonlySet<number> }) {
  const visit = (node: Node) => {
    if (!node.children || SKIP.has(node.tagName ?? '')) return
    node.children = node.children.flatMap((child) => {
      if (child.type !== 'text') { visit(child); return [child] }
      return (child.value ?? '').split(/(\[\d+\])/).filter(Boolean).map((part): Node => {
        const number = Number(/^\[(\d+)\]$/.exec(part)?.[1])
        return known.has(number)
          ? { type: 'element', tagName: 'cite', properties: { dataNumber: number }, children: [{ type: 'text', value: String(number) }] }
          : { type: 'text', value: part }
      })
    })
  }
  return visit
}
