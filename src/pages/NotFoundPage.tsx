import { Link } from 'react-router-dom'
import { buttonClass } from '../components/ui/Button'
import { usePageTitle } from '../lib/usePageTitle'
import { BrandLogo } from '../features/landing/components/BrandLogo'

export default function NotFoundPage() {
  usePageTitle('Page not found')
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <BrandLogo className="mb-8" />
        <p className="font-display text-6xl font-extrabold text-violet">404</p>
        <h1 className="mt-3 text-2xl font-bold">We can’t find this page</h1>
        <p className="mt-2 text-muted">The address may be wrong, or the page may have moved.</p>
        <Link to="/" className={`${buttonClass('primary')} mt-6`}>Go to the start page</Link>
      </div>
    </main>
  )
}
