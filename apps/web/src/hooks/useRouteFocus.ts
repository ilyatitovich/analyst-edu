import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';

/**
 * After client-side navigations, move focus to #main-content and announce
 * the document title in a polite live region.
 */
export function useRouteFocus(liveRegionId = 'route-announcer'): void {
  const location = useLocation();
  const isFirst = useRef(true);

  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false;
      return;
    }

    const main = document.getElementById('main-content');
    if (main instanceof HTMLElement) {
      if (!main.hasAttribute('tabindex')) {
        main.tabIndex = -1;
      }
      main.focus({ preventScroll: true });
    }

    const announcer = document.getElementById(liveRegionId);
    if (announcer) {
      const title = document.title || location.pathname;
      announcer.textContent = '';
      // Force a DOM mutation so screen readers re-announce.
      requestAnimationFrame(() => {
        announcer.textContent = title;
      });
    }
  }, [location.pathname, location.search, liveRegionId]);
}
