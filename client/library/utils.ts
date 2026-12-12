export type DeferredPromptEvent = Event & {
  prompt: () => Promise<{
    outcome: 'accepted' | 'dismissed' | 'user-dismissed';
    platform: string;
  }>;
};

/** Holds the browser's install prompt, captured by `main.tsx`. */
export const installDetails = {
  deferredPrompt: undefined as DeferredPromptEvent | undefined,
};

/**
 * Sets the theme color meta tag and notifies the parent window if running in
 * an iframe (the marketing site shows the app inside a phone mockup).
 */
export function setMetaTheme(color: string) {
  if (typeof document === 'undefined') return;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', color);

  if (isRunningInIFrame()) {
    window.parent.postMessage({ type: 'setMetaTheme', color }, '*');
  }
}

/** Whether the app is running inside an iframe. */
export function isRunningInIFrame() {
  return typeof window !== 'undefined' && window.parent !== window;
}

/**
 * Registers the safe-area inset used by the phone mockup when the app runs
 * inside an iframe.
 */
export function defineSafeArea() {
  if (!isRunningInIFrame()) return;
  try {
    window.CSS.registerProperty({
      name: '--safe-area-inset-bottom',
      syntax: '<length>',
      inherits: true,
      initialValue: '37px',
    });
  } catch {
    // Already registered (the property survives hot reloads).
  }
}

/**
 * A fallback for browsers without `ScrollTimeline`: scrubs the element's
 * first animation from its scroll position.
 *
 * @returns A cleanup function when the fallback was applied, else `null`.
 */
export function initScrollTimeline(
  element: Element,
  axis: 'inline' | 'block' = 'block'
): (() => void) | null {
  if ('ScrollTimeline' in window) return null;
  element.classList.add('scrollTimelineFallback');
  const onScroll = () => {
    const animation = element.getAnimations().at(0);
    const newTime =
      axis === 'block'
        ? (element.scrollTop / element.scrollHeight) * 100
        : (element.scrollLeft / element.scrollWidth) * 100;
    if (animation) animation.currentTime = newTime;
  };
  element.addEventListener('scroll', onScroll, { passive: true });
  return () => {
    element.removeEventListener('scroll', onScroll);
    element.getAnimations().at(0)?.finish();
  };
}

/** Vibrates the device, if it can. Defaults to a short 3ms tap. */
export function vibrate(pattern?: VibratePattern) {
  if (typeof navigator === 'undefined') return;
  navigator.vibrate?.(pattern ?? 3);
}

/** Converts `Hello World` to `hello-world`. */
export function toKebabCase(str: string) {
  return str.replace(/\s/g, '-').toLowerCase();
}

/** A random time between 05:30 and 08:30. */
export function getRandomMorningTime() {
  const start = 5 * 60 + 30;
  const minutes = start + Math.floor(Math.random() * 3 * 60);
  return { hours: Math.floor(minutes / 60), minutes: minutes % 60 };
}

/** Resolves after `ms` milliseconds. */
export function wait(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

/**
 * Waits for the animations currently running on an element (and those that
 * start in the same task) to finish.
 */
export async function elementAnimationsFinished(element: Element | null) {
  if (!element) return;
  await wait(0);
  const animations = element.getAnimations();
  await Promise.allSettled(animations.map((a) => a.finished));
}

/** Picks a random element of an array. */
export function selectAtRandom<T>(array: readonly T[]) {
  return array[Math.floor(Math.random() * array.length)];
}

/** Lightens a `#RRGGBB` or `#RGB` color towards white by `amount` (0–1). */
export function lightenHexColor(hexCode: string, amount = 0.5) {
  if (!/^#([0-9A-Fa-f]{3}){1,2}$/.test(hexCode)) return hexCode;
  let hex = hexCode.slice(1);
  if (hex.length === 3) hex = [...hex].map((c) => c + c).join('');
  const channel = (start: number) => {
    const value = Number.parseInt(hex.slice(start, start + 2), 16);
    return Math.round(Math.min(255, value + 255 * amount))
      .toString(16)
      .padStart(2, '0');
  };
  return `#${channel(0)}${channel(2)}${channel(4)}`;
}
