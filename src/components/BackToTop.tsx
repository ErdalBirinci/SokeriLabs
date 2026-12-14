import { useEffect, useState } from 'react'
import { useT } from '../i18n'

/** A long page needs one quiet way back. It appears after the first screen. */
export default function BackToTop() {
  const t = useT()
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const onScroll = () => setShown(window.scrollY > 900)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  if (!shown) return null

  return (
    <a className="back-to-top" href="#top" aria-label={t('notice.backToTop')}>
      <span aria-hidden="true">↑</span>
    </a>
  )
}
