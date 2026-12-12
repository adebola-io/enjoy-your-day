import { Cell, onConnected, onSetup } from 'retend';
import { useRouter } from 'retend/router';

import { StartButtonHourglass, WelcomeIllustration } from './illustration';
import { createStartScreenAnimations } from './start-screen-animations';
import { SlideIndicator } from './slide-indicator';

/**
 * The welcome screen shown to people who have not set up the app yet.
 *
 * It is generated at build time (see `retendSSG` in vite.config.ts), so it
 * must not touch browser APIs while rendering. Anything that needs the DOM
 * lives in `onConnected`, which only runs in the browser.
 */
export default function Welcome() {
  const router = useRouter();
  const screenRef = Cell.source<HTMLElement | null>(null);
  const slidesRef = Cell.source<HTMLElement | null>(null);
  const startButtonRef = Cell.source<HTMLButtonElement | null>(null);
  const currentSlide = Cell.source(1);
  const isStarting = Cell.source(false);
  const buttonText = Cell.derived(() => {
    return isStarting.get() ? 'Loading...' : 'Get Started';
  });
  const buttonClass = Cell.derived(() => [
    'start-screen__start-button',
    isStarting.get() ? 'loading' : '',
  ]);

  const getStarted = async () => {
    if (isStarting.get()) return;
    navigator.vibrate?.(20);
    isStarting.set(true);
    try {
      await router.navigate('/onboarding/enter-name');
    } finally {
      // If the next screen could not load (offline on a first visit, say),
      // the button becomes usable again instead of spinning forever.
      if (startButtonRef.get()?.isConnected) isStarting.set(false);
    }
  };

  onSetup(() => {
    // Styles the page as the welcome screen (also after a data reset, when
    // the page was not loaded fresh).
    if (typeof document === 'undefined') return;
    document.documentElement.dataset.view = 'start';
  });

  onConnected(screenRef, (screen) => {
    const slides = slidesRef.get();
    if (!slides) return;
    return createStartScreenAnimations(screen, slides, (slide) => {
      currentSlide.set(slide);
    });
  });

  return (
    <main ref={screenRef} id="start-screen" data-current={currentSlide}>
      <WelcomeIllustration />
      <div
        ref={slidesRef}
        tabIndex={0}
        aria-label="About Enjoy Your Day"
        class="start-screen__slides"
      >
        <div class="start-screen__slide">
          <h2 class="start-screen__heading">Start with purpose.</h2>
          <p class="start-screen__paragraph">
            Commit to daily goals and set objectives to make the most of your
            time.
          </p>
        </div>
        <div class="start-screen__slide">
          <h2 class="start-screen__heading">Track your progress.</h2>
          <p class="start-screen__paragraph">
            Mark goals as complete, avoid overload, and celebrate every win.
          </p>
        </div>
        <div class="start-screen__slide">
          <h2 class="start-screen__heading">Enjoy your day.</h2>
          <p class="start-screen__paragraph">
            Organize, reflect, and make each day count. Let's get started!
          </p>
        </div>
      </div>
      <SlideIndicator />

      <button
        ref={startButtonRef}
        type="button"
        disabled={isStarting}
        class={buttonClass}
        onClick={getStarted}
      >
        <StartButtonHourglass />
        <span>{buttonText}</span>
      </button>
    </main>
  );
}
