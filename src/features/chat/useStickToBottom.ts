import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

const NEAR = 120

/** Follows a growing page, until the user scrolls up to read something. */
export function useStickToBottom(content: unknown) {
  const follow = useRef(true)
  const [atBottom, setAtBottom] = useState(true)

  useEffect(() => {
    const onScroll = () => {
      follow.current = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - NEAR
      setAtBottom(follow.current)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useLayoutEffect(() => {
    if (follow.current) window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })
  }, [content])

  const toBottom = useCallback(() => {
    follow.current = true
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })
  }, [])
  return { atBottom, toBottom }
}
