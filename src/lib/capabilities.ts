/**
 * What this browser can actually do, checked in the page and never sent
 * anywhere. A web page cannot see a car screen or the extension shelf, so
 * those two are described rather than guessed.
 *
 * The words live in the dictionary (`device.items.*`, `device.reasons.*`) so the
 * same six checks read in either language; this module only decides the state.
 */
export type CapabilityState = 'works' | 'limited' | 'no'

export type Capability = {
  id: string
  state: CapabilityState
  /** A dictionary key, not a sentence. */
  reasonKey: string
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
      return { id: 'install', state: 'works', reasonKey: 'device.reasons.installInstalled' }
    }
    if (facts.installOffered) {
      return { id: 'install', state: 'works', reasonKey: 'device.reasons.installOffered' }
    }
    return { id: 'install', state: 'limited', reasonKey: 'device.reasons.installHint' }
  }

  return [
    {
      id: 'wasm',
      state: facts.wasm ? 'works' : 'no',
      reasonKey: facts.wasm ? 'device.reasons.wasmOk' : 'device.reasons.wasmNo',
    },
    {
      id: 'bluetooth',
      state: facts.bluetooth ? 'works' : 'no',
      reasonKey: facts.bluetooth ? 'device.reasons.bluetoothOk' : 'device.reasons.bluetoothNo',
    },
    {
      id: 'nfc',
      state: facts.nfc ? 'works' : 'no',
      reasonKey: facts.nfc ? 'device.reasons.nfcOk' : 'device.reasons.nfcNo',
    },
    install(),
    {
      id: 'android-auto',
      state: 'limited',
      reasonKey: 'device.reasons.androidAuto',
    },
    {
      id: 'extension',
      state: 'limited',
      reasonKey: 'device.reasons.extension',
    },
  ]
}
