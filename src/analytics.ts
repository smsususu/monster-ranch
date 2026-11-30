declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const GAME_ID = 'boku_no_monster_bokujou';
const GA_ID = ((import.meta.env.VITE_GA_ID as string | undefined) ?? '').trim();

let initialized = false;

export function initAnalytics(): void {
  if (!GA_ID || initialized) return;
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  initialized = true;

  try {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer?.push(arguments);
    };

    window.gtag('js', new Date());
    window.gtag('config', GA_ID);

    const scriptSrc = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
    if (!document.querySelector(`script[src="${scriptSrc}"]`)) {
      const script = document.createElement('script');
      script.async = true;
      script.src = scriptSrc;
      document.head.appendChild(script);
    }
  } catch {
    // Analytics errors must never interrupt gameplay.
  }
}

export function trackEvent(
  name: string,
  params?: Record<string, string | number | boolean>
): void {
  if (!GA_ID || typeof window === 'undefined') return;

  try {
    if (typeof window.gtag === 'function') {
      window.gtag('event', name, {
        game: GAME_ID,
        ...params,
      });
    }
  } catch {
    // Analytics errors must never interrupt gameplay.
  }
}
