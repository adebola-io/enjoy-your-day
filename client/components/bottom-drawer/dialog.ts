/** Toggles `data-dialog-is-open` on the elements that shrink behind a drawer. */
export function markShrinkTargets(ids: string[], opened: boolean) {
  for (const id of ids) {
    document.getElementById(id)?.toggleAttribute('data-dialog-is-open', opened);
  }
}

/** Opens a dialog as a modal and brings its content into view. */
export function openDialog(dialog: HTMLDialogElement) {
  const content = dialog.firstElementChild as HTMLElement | null;
  if (!dialog.open) {
    // `showModal` focuses the first control, and a focused field can change
    // what the drawer shows (the profile drawer's username, for one, switches
    // to editing). Browsers ignore `autofocus` on the dialog itself, so the
    // content is made inert while it opens and the dialog takes the focus.
    // Drawers that want a field focused mark it with `autofocus`.
    const focusSelf = content && !content.querySelector('[autofocus]');
    if (focusSelf) {
      const wasInert = content.inert;
      dialog.tabIndex = -1;
      content.inert = true;
      dialog.showModal();
      content.inert = wasInert;
    } else {
      dialog.showModal();
    }
  }
  content?.scrollIntoView();
  // The dialog can still be inert from its closed state while `showModal`
  // runs, which leaves focus on the page behind it. Focus moves in once the
  // drawer is interactive, so keyboard and screen reader users land in it;
  // closing returns focus to the element that opened it.
  requestAnimationFrame(() => {
    if (dialog.open && !dialog.contains(document.activeElement)) {
      dialog.tabIndex = -1;
      dialog.focus({ preventScroll: true });
    }
  });
}

/**
 * Closes a dialog once its content's closing animations end, unless
 * `shouldStayOpen` says it was opened again in the meantime.
 */
export async function closeDialogAfterAnimations(
  dialog: HTMLDialogElement,
  shouldStayOpen: () => boolean
) {
  const content = dialog.firstElementChild;
  const animations = content?.getAnimations() ?? [];
  await Promise.allSettled(animations.map((animation) => animation.finished));
  if (!shouldStayOpen()) dialog.close();
}

/**
 * Calls `onSwipedAway` when the drawer's content is swiped (scrolled) out of
 * view. Returns a function that stops watching.
 */
export function watchSwipeAway(
  dialog: HTMLDialogElement,
  onSwipedAway: () => void
) {
  const content = dialog.firstElementChild;
  if (!(content instanceof HTMLElement)) return () => {};
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting && content.checkVisibility()) onSwipedAway();
    },
    { root: dialog, threshold: 0.3 }
  );
  // Observing after the first layout avoids reading the opening as a swipe.
  const timeout = setTimeout(() => observer.observe(content), 0);
  return () => {
    clearTimeout(timeout);
    observer.disconnect();
  };
}
