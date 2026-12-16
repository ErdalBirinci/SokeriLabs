/**
 * Copy-link button on the generated tool pages.
 *
 * One shared file instead of an inline copy on each of the 102 tool pages: it
 * is downloaded once and cached, and the label texts still come from each
 * page's data attributes in its own language.
 */
(function () {
  var button = document.querySelector('[data-copy-link]');
  if (!button) return;
  var timer = null;
  function show(text) {
    button.textContent = text;
    if (timer) window.clearTimeout(timer);
    timer = window.setTimeout(function () { button.textContent = button.getAttribute('data-label'); }, 2400);
  }
  button.addEventListener('click', function () {
    var url = window.location.href.split('#')[0];
    function fallback() {
      try {
        var area = document.createElement('textarea');
        area.value = url;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        var ok = document.execCommand('copy');
        area.remove();
        return ok;
      } catch (error) {
        return false;
      }
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(url).then(
        function () { show(button.getAttribute('data-copied')); },
        function () { show(fallback() ? button.getAttribute('data-copied') : button.getAttribute('data-failed')); },
      );
    } else {
      show(fallback() ? button.getAttribute('data-copied') : button.getAttribute('data-failed'));
    }
  });
})();
