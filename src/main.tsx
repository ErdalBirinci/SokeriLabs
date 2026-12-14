import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { LocaleProvider, initialLocale } from './i18n'
import { loadLocale } from './i18n/load'
import './index.css'

declare global {
  interface Window {
    /** Set by the guard in index.html; it reloads the page when this never arrives. */
    __sokeriStarted?: boolean
  }
}

// The guard in index.html reloads a page whose bundle failed to load, which is
// what a browser does after a deploy: it holds the old HTML and asks for a
// bundle that no longer exists. This flag proves the bundle ran, and the boot
// query string is removed so a shared address stays clean.
window.__sokeriStarted = true
try {
  sessionStorage.removeItem('sokeri-boot')
  const address = new URL(window.location.href)
  if (address.searchParams.has('boot')) {
    address.searchParams.delete('boot')
    window.history.replaceState(null, '', address)
  }
} catch (error) {
  /* storage can be blocked; the page still runs */
}

const root = document.getElementById('root') as HTMLElement

// The spinner in index.html stays on screen until the words are here. English
// is already in this bundle, so it renders at once; the five other languages
// wait for their chunk, which the hub copy of the page preloads. Rendering
// before the dictionary arrives would paint an English page and then replace
// it, and that flash of the wrong language is worse than one short spinner.
loadLocale(initialLocale())
  .catch(() => {
    /* the loader already falls back to English */
  })
  .then(() => {
    ReactDOM.createRoot(root).render(
      <React.StrictMode>
        <LocaleProvider>
          <App />
        </LocaleProvider>
      </React.StrictMode>,
    )
  })

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      /* offline support is optional; the site works without it */
    })
  })
}
