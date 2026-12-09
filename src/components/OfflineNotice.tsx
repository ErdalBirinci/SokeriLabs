import { useEffect, useState } from 'react'

/**
 * The service worker keeps pages you have opened, so an offline visit still
 * shows something. It cannot know how old that copy is, and a version chip or a
 * screenshot may be from an earlier build. Saying so is better than letting the
 * reader believe the page is current.
 */
export default function OfflineNotice() {
  const [offline, setOffline] = useState(!navigator.onLine)

  useEffect(() => {
    const update = () => setOffline(!navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])

  if (!offline) return null

  return (
    <div className="offline" role="status">
      <span className="offline__dot" aria-hidden="true" />
      You are offline. Pages you opened before still load from this device; version chips and images may
      be older than the live site.
    </div>
  )
}
