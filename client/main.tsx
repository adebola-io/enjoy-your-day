/// <reference types="vite/client" />
/// <reference types="retend-web/jsx-runtime" />
import { hydrate } from 'retend-server/client';
import { RetendDevTools } from 'retend-web-devtools';

import { type DeferredPromptEvent, installDetails } from './library/utils';
import { createRouter } from './router';

// Chrome fires this early, before the app has loaded; keep it for the
// install drawer.
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installDetails.deferredPrompt = event as DeferredPromptEvent;
});

// Long-pressing a link would otherwise open the context menu on mobile.
document.addEventListener(
  'contextmenu',
  (event) => {
    if ((event.target as Element | null)?.closest?.('a')) {
      event.preventDefault();
    }
  },
  { passive: false }
);

const root = document.getElementById('app');

// Only the welcome screen (`/`) is generated at build time. Any other page
// gets the same HTML through the host's single-page fallback; that markup
// would not match the page, so it is rendered fresh instead of hydrated.
if (root && location.pathname !== '/') {
  root.removeAttribute('data-retend-hydration');
}

const waitingScreen = document.getElementById('waiting-screen');

hydrate(createRouter, {
  rootId: 'app',
  wrap(app) {
    // RetendDevTools only runs in development; production builds get a
    // no-op component.
    return <RetendDevTools>{app}</RetendDevTools>;
  },
})
  .then(async (router) => {
    router.useViewTransitions = true;
    await dismissWaitingScreen();
  })
  .catch((error) => {
    console.error('The app failed to start.', error);
    waitingScreen?.remove();
  });

/**
 * Returning users see the waiting screen until their page is ready; it
 * plays its exit animation and then goes away.
 */
async function dismissWaitingScreen() {
  const html = document.documentElement;
  if (!waitingScreen || html.dataset.view !== 'app') {
    waitingScreen?.remove();
    return;
  }
  waitingScreen.classList.add('loading');
  const circle = waitingScreen.querySelector('.waiting-screen__circle');
  await new Promise<void>((resolve) => {
    const finish = () => resolve();
    circle?.addEventListener(
      'animationend',
      (event) => {
        if ((event as AnimationEvent).animationName === 'expand-forever') {
          finish();
        }
      },
      { once: false }
    );
    // Never leave the app covered if the animation does not run (reduced
    // motion, a background tab).
    setTimeout(finish, 1500);
  });
  waitingScreen.remove();
}
