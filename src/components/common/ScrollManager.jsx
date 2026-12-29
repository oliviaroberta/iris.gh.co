import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

// Scroll behaviour for the whole site, following the usual practice for shops:
//   - Opening a page (link, button): start at the top, or at the section in the link (#philosophy).
//   - Browser Back / Forward: return to where the visitor was on that page.
//   - Reload or first visit: start at the top (or the linked section). The browser's own
//     restore is switched off because it fires before products and photos have loaded,
//     which leaves people stranded mid-page.
const STORAGE_KEY = 'iris-scroll-positions';
const MAX_SAVED = 50;

function readPositions() {
  try { return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '{}'); } catch { return {}; }
}
function savePosition(key, y) {
  try {
    const positions = readPositions();
    delete positions[key];
    positions[key] = Math.round(y);
    const keys = Object.keys(positions);
    for (const old of keys.slice(0, Math.max(0, keys.length - MAX_SAVED))) delete positions[old];
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(positions));
  } catch { /* private mode or storage full: scrolling still works, just without memory */ }
}

// Content (catalog, images) can arrive after the route renders, so keep trying briefly
// until the page is tall enough to reach the target.
function scrollWhenReady(getTarget, timeoutMs = 1500) {
  const started = performance.now();
  let frame;
  const attempt = () => {
    const y = getTarget();
    if (y == null) { frame = requestAnimationFrame(attempt); return; }
    const reachable = document.documentElement.scrollHeight - window.innerHeight >= y - 2;
    window.scrollTo({ top: y, left: 0, behavior: 'instant' });
    if (!reachable && performance.now() - started < timeoutMs) frame = requestAnimationFrame(attempt);
  };
  attempt();
  return () => cancelAnimationFrame(frame);
}

function hashTarget(hash) {
  if (!hash) return null;
  const element = document.getElementById(decodeURIComponent(hash.slice(1)));
  if (!element) return undefined; // not rendered yet
  const headerOffset = document.querySelector('.site-header')?.offsetHeight || 0;
  return Math.max(0, element.getBoundingClientRect().top + window.scrollY - headerOffset - 16);
}

export default function ScrollManager() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const firstRender = useRef(true);

  useEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
  }, []);

  // Track the position on the current page. It is written to storage at the moment the visitor
  // leaves the page (below), before the new page's content can move the scroll position.
  const current = useRef({ key: location.key, y: 0 });
  useEffect(() => {
    const onScroll = () => { current.current.y = window.scrollY; };
    const onLeave = () => savePosition(current.current.key, current.current.y);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pagehide', onLeave);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('pagehide', onLeave); };
  }, []);

  useLayoutEffect(() => {
    const isReload = firstRender.current;
    firstRender.current = false;
    if (!isReload && current.current.key !== location.key) savePosition(current.current.key, current.current.y);
    current.current = { key: location.key, y: 0 };

    if (location.hash) {
      let tries = 0;
      return scrollWhenReady(() => {
        const y = hashTarget(location.hash);
        if (y === undefined && ++tries > 90) return 0; // section never appeared: top of page
        return y === undefined ? null : y;
      });
    }
    if (!isReload && navigationType === 'POP') {
      const saved = readPositions()[location.key];
      if (typeof saved === 'number') return scrollWhenReady(() => saved);
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    return undefined;
  }, [location.key, location.pathname, location.hash, navigationType]);

  return null;
}
