import { useLayoutEffect } from 'react'

const APP = 'NeuronixAI'

/** The text of the browser tab. Screen readers read it first when the page changes. */
export function usePageTitle(title: string) {
  useLayoutEffect(() => { document.title = title.includes(APP) ? title : `${title} · ${APP}` }, [title])
}
