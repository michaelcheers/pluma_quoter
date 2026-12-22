/**
 * Pluma Quoter - embed bridge.
 *
 * When the quoter runs inside an iframe on plumatranslations.com, this file:
 *   1. Sends analytics events to the parent page via window.postMessage().
 *   2. Reports the page height so the parent can resize the iframe.
 *   3. Asks the parent to scroll (e.g. to the top after a page change).
 *
 * Messages never contain names, emails, file names or document content.
 * When the page is NOT in an iframe, every function here is a no-op.
 *
 * Message format (all messages):
 *   { source: 'pluma-quoter', type: 'pluma:event',  event: 'quote_start', params: {...} }
 *   { source: 'pluma-quoter', type: 'pluma:resize', height: 1234 }
 *   { source: 'pluma-quoter', type: 'pluma:scroll', top: 0 }   // px from iframe top
 *   { source: 'pluma-quoter', type: 'pluma:page',   page: 'quote' | 'confirmation' }
 */
const PlumaEmbed = (() => {
  // Only these parent sites receive messages. Add a staging domain here if
  // the new website is tested somewhere else first.
  const PARENT_ORIGINS = [
    'https://plumatranslations.com',
    'https://www.plumatranslations.com',
  ];

  const embedded = window.parent !== window;
  const isTest = new URLSearchParams(location.search).has('test');
  const sent = new Set();

  function post(msg) {
    if (!embedded) return;
    msg.source = 'pluma-quoter';
    PARENT_ORIGINS.forEach(origin => {
      try { window.parent.postMessage(msg, origin); } catch (e) { /* ignore */ }
    });
  }

  function track(event, params) {
    const p = Object.assign({}, params || {});
    if (isTest) p.test_mode = true;
    post({ type: 'pluma:event', event: event, params: p });
  }

  // Send an event at most once per page load.
  function trackOnce(event, params) {
    if (sent.has(event)) return;
    sent.add(event);
    track(event, params);
  }

  function scrollTo(top) {
    post({ type: 'pluma:scroll', top: Math.max(0, Math.round(top)) });
  }

  // --- Height reporting ----------------------------------------------------
  let lastHeight = 0;
  function sendHeight() {
    const h = Math.ceil(document.body.getBoundingClientRect().height);
    if (h > 0 && h !== lastHeight) {
      lastHeight = h;
      post({ type: 'pluma:resize', height: h });
    }
  }

  function startResizeReporting() {
    if (!embedded) return;
    sendHeight();
    if ('ResizeObserver' in window) {
      new ResizeObserver(sendHeight).observe(document.body);
    } else {
      setInterval(sendHeight, 500); // very old browsers
    }
    window.addEventListener('load', sendHeight);
  }

  if (embedded) {
    document.documentElement.classList.add('in-iframe');
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', startResizeReporting);
    } else {
      startResizeReporting();
    }
  }

  return { embedded, post, track, trackOnce, scrollTo, sendHeight };
})();
