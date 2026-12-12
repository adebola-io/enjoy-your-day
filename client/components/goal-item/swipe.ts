import { elementAnimationsFinished } from '#/library/utils';

/**
 * Calls `onSwipedAway` when `wrapper` is swiped (scrolled) out of
 * `container`. Returns a function that stops watching.
 */
export function watchSwipeAway(
  container: HTMLElement,
  wrapper: HTMLElement,
  onSwipedAway: () => void
) {
  const observer = new IntersectionObserver(
    ([entry]) => {
      const swipedAway =
        !entry.isIntersecting &&
        wrapper.checkVisibility() &&
        container.checkVisibility();
      if (swipedAway) onSwipedAway();
    },
    { root: container, threshold: 0.55 }
  );
  let cancelled = false;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  // Entry animations move the item; observing before they end would read
  // that movement as a swipe.
  elementAnimationsFinished(container).then(() => {
    if (cancelled) return;
    timeout = setTimeout(() => observer.observe(wrapper), 1000);
  });

  return () => {
    cancelled = true;
    clearTimeout(timeout);
    observer.disconnect();
  };
}
