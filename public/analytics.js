/**
 * The site's own counter, loaded by the guard in each page.
 *
 * It sends two things to our Worker: one page view when the page is read, and
 * one click when a link is followed. Nothing else leaves the page.
 *
 * The visitor id is a random number in the first-party cookie `sokeri-visitor`,
 * kept for a year. It is what makes "returning" countable. It carries no name,
 * no address and no reading, and the privacy notice says so. A visitor who sends
 * Do Not Track is not counted at all, and nothing is kept between pages beyond
 * that cookie.
 *
 * The counter can also be refused. The privacy notice carries a button, and the
 * click on it writes `sokeri-optout` for a year. When that cookie is present the
 * tracker returns before it reads or writes anything, so no page view and no
 * click is sent. The file is loaded with `data-counter="control"` on that page:
 * the button must work while the counter has no address yet, and the privacy
 * page itself is not counted, so a reader of the notice is not measured by it.
 *
 * The endpoint comes from the `data-endpoint` attribute the build writes, so the
 * address lives in src/data/analytics.json and nowhere else.
 */
;(function () {
  var script = document.currentScript
  if (!script) return
  var mode = script.getAttribute('data-counter')
  if (mode !== 'on' && mode !== 'control') return

  var OPT_OUT = 'sokeri-optout'
  var VISITOR = 'sokeri-visitor'
  var YEAR = 31536000

  function readCookie(name) {
    var match = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'))
    return match ? decodeURIComponent(match[1]) : ''
  }

  function writeCookie(name, value, seconds) {
    document.cookie =
      name + '=' + value + '; Max-Age=' + seconds + '; Path=/; SameSite=Lax' +
      (location.protocol === 'https:' ? '; Secure' : '')
  }

  function refused() {
    return readCookie(OPT_OUT) === '1'
  }

  /** The control says which way it will go next, not which way it is now. */
  function paint() {
    var off = refused()
    var buttons = document.querySelectorAll('[data-counter-toggle]')
    for (var index = 0; index < buttons.length; index++) {
      var button = buttons[index]
      var label = off ? button.getAttribute('data-label-on') : button.getAttribute('data-label-off')
      if (label) button.textContent = label
      button.setAttribute('aria-pressed', off ? 'true' : 'false')
    }
  }

  paint()

  document.addEventListener(
    'click',
    function (event) {
      var node = event.target
      while (node && node !== document && !(node.hasAttribute && node.hasAttribute('data-counter-toggle'))) {
        node = node.parentNode
      }
      if (!node || node === document) return
      if (refused()) {
        writeCookie(OPT_OUT, '', 0)
      } else {
        writeCookie(OPT_OUT, '1', YEAR)
        writeCookie(VISITOR, '', 0)
      }
      paint()
    },
    true,
  )

  // The refusal is checked before anything is read from or written to the
  // browser, so an opted-out visitor leaves no trace at all.
  if (mode !== 'on' || refused()) return
  // A preview and the browser suite open the same pages on a loopback address;
  // those visits are the publisher's own and would only add noise to the counter.
  if (location.hostname === '127.0.0.1' || location.hostname === 'localhost') return
  // A recovery reload is the same visit, so it is not counted twice.
  if (/[?&]boot=/.test(location.search)) return
  if (navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.msDoNotTrack === '1') return

  var endpoint = (script.getAttribute('data-endpoint') || '').replace(/\/+$/, '')
  if (!endpoint) return

  function random() {
    var bytes = new Uint8Array(12)
    ;(window.crypto || window.msCrypto).getRandomValues(bytes)
    return Array.prototype.map.call(bytes, function (b) {
      return ('0' + b.toString(16)).slice(-2)
    }).join('')
  }

  var visitor = readCookie(VISITOR)
  var returning = visitor ? 1 : 0
  if (!visitor) {
    visitor = random()
    writeCookie(VISITOR, visitor, YEAR)
  }

  function send(kind, extra) {
    var body = {
      kind: kind,
      path: location.pathname,
      lang: document.documentElement.lang || '',
      referrer: document.referrer || '',
      width: window.innerWidth,
      visitor: visitor,
      returning: returning,
    }
    for (var key in extra) if (Object.prototype.hasOwnProperty.call(extra, key)) body[key] = extra[key]

    // One beacon per event, and no retry: a counter that misses a view loses a
    // number, and a page that keeps fetching would cost the reader more.
    //
    // The type is plain text on purpose. A beacon carries credentials, so an
    // `application/json` body needs a preflight, and a preflight that asks for
    // credentials is refused unless the Worker answers with
    // `access-control-allow-credentials`. A simple type sends the same JSON with
    // no preflight at all; the Worker parses the body, not the header.
    navigator.sendBeacon(endpoint + '/collect', new Blob([JSON.stringify(body)], { type: 'text/plain;charset=UTF-8' }))
  }

  send('view', {})

  /** A short label for a link: its own words, or its address when it has none. */
  function labelOf(link) {
    var text = (link.getAttribute('aria-label') || link.textContent || '').replace(/\s+/g, ' ').trim()
    return text.slice(0, 60)
  }

  /** What kind of link it is, so the dashboard can group the clicks. */
  function kindOf(link) {
    var href = link.getAttribute('href') || ''
    if (/^https?:\/\//.test(href) && href.indexOf(location.host) === -1) {
      return /stripe\.com/.test(href) ? 'donate' : 'outbound'
    }
    if (/\/tools\//.test(href)) return 'tool'
    if (href.charAt(0) === '#') return 'section'
    if (/privacy|disclaimer|accessibility|clinic|limits|changelog/.test(href)) return 'legal'
    return 'link'
  }

  document.addEventListener(
    'click',
    function (event) {
      var node = event.target
      while (node && node !== document && !(node.tagName === 'A' && node.getAttribute('href'))) node = node.parentNode
      if (!node || node === document) return
      var href = node.getAttribute('href')
      var target = /^https?:\/\//.test(href) ? href.replace(/^https?:\/\//, '').slice(0, 120) : href.slice(0, 120)
      send('click', { event: kindOf(node), target: target, label: labelOf(node) })
    },
    true,
  )
})()
