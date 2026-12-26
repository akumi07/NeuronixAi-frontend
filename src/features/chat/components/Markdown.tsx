import { isValidElement, memo, useMemo, useState, type ComponentPropsWithoutRef, type ReactNode } from 'react'
import { Check, Copy } from 'lucide-react'
import ReactMarkdown, { type Components } from 'react-markdown'
import rehypeHighlight from 'rehype-highlight'
import remarkGfm from 'remark-gfm'
import { citeNumbers } from '../lib/citeNumbers'

export function CopyButton({ text, label = 'Copy' }: { text: string | (() => string); label?: string }) {
  const [done, setDone] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(typeof text === 'string' ? text : text())
      setDone(true)
      window.setTimeout(() => setDone(false), 1500)
    } catch { /* the browser doesn't allow it */ }
  }
  return (
    <button type="button" onClick={() => void copy()} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-muted hover:bg-line/60 hover:text-ink">
      {done ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
      <span aria-live="polite">{done ? 'Copied' : label}</span>
    </button>
  )
}

const textOf = (node: ReactNode): string => {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  return isValidElement<{ children?: ReactNode }>(node) ? textOf(node.props.children) : ''
}

function CodeBlock({ children }: ComponentPropsWithoutRef<'pre'>) {
  const code = Array.isArray(children) ? children[0] : children
  const className = isValidElement<{ className?: string }>(code) ? code.props.className : ''
  const language = /language-([\w+#.-]+)/.exec(className ?? '')?.[1] ?? 'code'
  return (
    <figure className="overflow-hidden rounded-xl border border-line bg-canvas">
      <figcaption className="flex items-center justify-between border-b border-line px-3 py-1">
        <span className="font-mono text-xs text-muted">{language}</span>
        <CopyButton text={() => textOf(code).replace(/\n$/, '')} />
      </figcaption>
      <pre tabIndex={0} className="overflow-x-auto p-3 font-mono text-[0.82rem] leading-relaxed">{children}</pre>
    </figure>
  )
}

const heading = (level: number, size: string) => function Heading({ children }: { children?: ReactNode }) {
  return <p role="heading" aria-level={level} className={`font-display font-bold ${size}`}>{children}</p>
}

const COMPONENTS: Components = {
  pre: CodeBlock,
  a: ({ href, children }) => /^https?:\/\//i.test(href ?? '')
    ? <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="font-medium text-violet underline underline-offset-2">{children}</a>
    : <span>{children}</span>,
  // Never loaded: the address of a picture could carry parts of the chat to another website.
  img: ({ alt }) => <span className="italic text-muted">[Picture: {alt || 'no description'}]</span>,
  table: ({ children }) => <div tabIndex={0} role="region" aria-label="Table" className="overflow-x-auto rounded-xl border border-line"><table>{children}</table></div>,
  h1: heading(3, 'text-xl'), h2: heading(3, 'text-lg'), h3: heading(4, 'text-base'),
  h4: heading(5, 'text-base'), h5: heading(6, 'text-sm'), h6: heading(6, 'text-sm'),
}

interface Props {
  text: string
  /** Draws the [1] in the text, for the numbers in `known`. */
  cite?: { known: ReadonlySet<number>; render: (number: number) => ReactNode }
}

/** HTML in the text is not used: react-markdown builds React elements and shows no raw HTML. */
export const Markdown = memo(function Markdown({ text, cite }: Props) {
  const components = useMemo<Components>(() => cite
    ? { ...COMPONENTS, cite: ({ node }) => <>{cite.render(Number(node?.properties.dataNumber))}</> }
    : COMPONENTS, [cite])
  return (
    <div className="answer space-y-3 break-words leading-relaxed">
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[[rehypeHighlight, { detect: false }], [citeNumbers, { known: cite?.known ?? new Set() }]]} components={components}>
        {text}
      </ReactMarkdown>
    </div>
  )
})
