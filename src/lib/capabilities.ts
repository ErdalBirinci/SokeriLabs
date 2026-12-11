/**
 * What this browser can actually do, checked in the page and never sent
 * anywhere. A web page cannot see a car screen or the extension shelf, so
 * those two are described rather than guessed.
 */
export type CapabilityState = 'works' | 'limited' | 'no'

export type Capability = {
  id: string
  label: string
  state: CapabilityState
  reason: string
}

export type BrowserFacts = {
  wasm: boolean
  bluetooth: boolean
  nfc: boolean
  installed: boolean
  installOffered: boolean
}

export function readBrowserFacts(win: Window): BrowserFacts {
  const nav = win.navigator as Navigator & { bluetooth?: unknown }
  return {
    wasm: typeof WebAssembly === 'object' && typeof WebAssembly.instantiate === 'function',
    bluetooth: 'bluetooth' in nav,
    nfc: 'NDEFReader' in win,
    installed:
      win.matchMedia('(display-mode: standalone)').matches ||
      (win.navigator as Navigator & { standalone?: boolean }).standalone === true,
    installOffered: false,
  }
}

export function capabilitiesFor(facts: BrowserFacts): Capability[] {
  const install = (): Capability => {
    if (facts.installed) {
      return {
        id: 'install',
        label: 'Installable tools',
        state: 'works',
        reason: 'This page is already running as an installed app.',
      }
    }
    if (facts.installOffered) {
      return {
        id: 'install',
        label: 'Installable tools',
        state: 'works',
        reason: 'The browser offered an install prompt; use its Install action.',
      }
    }
    return {
      id: 'install',
      label: 'Installable tools',
      state: 'limited',
      reason: 'Use Add to Home Screen or Install in the browser menu. Desktop browsers vary.',
    }
  }

  return [
    {
      id: 'wasm',
      label: 'On-device calculations',
      state: facts.wasm ? 'works' : 'no',
      reason: facts.wasm
        ? 'The page can run its own calculations, from menu OCR to the clinic report.'
        : 'This browser cannot run WebAssembly, so tools that calculate in the page will not start.',
    },
    {
      id: 'bluetooth',
      label: 'SokeriBLE meter reader',
      state: facts.bluetooth ? 'works' : 'no',
      reason: facts.bluetooth
        ? 'Web Bluetooth is available here; the meter still has to be put in pairing mode.'
        : 'This browser hides Web Bluetooth. Chrome or Edge on desktop and Android are the usual places it works.',
    },
    {
      id: 'nfc',
      label: 'SokeriID tag writer',
      state: facts.nfc ? 'works' : 'no',
      reason: facts.nfc
        ? 'Web NFC is available; writing a tag needs Android Chrome and a physical tap.'
        : 'Web NFC is not in this browser. iPhones and most desktops never expose it; the QR fallback works everywhere.',
    },
    install(),
    {
      id: 'android-auto',
      label: 'SokeriPilot',
      state: 'limited',
      reason:
        'A web page cannot see your car screen. Install SokeriPilot on the phone that talks to Android Auto.',
    },
    {
      id: 'extension',
      label: 'SokeriExtension',
      state: 'limited',
      reason:
        'Extensions are installed in Chrome, not opened from this page. Add it from its own site, then pin it to the toolbar.',
    },
  ]
}
