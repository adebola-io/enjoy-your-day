import { peekValue, toCell } from '#/library/cells';
import { Cell, If } from 'retend';
import type { JSX } from 'retend/jsx-runtime';
import { updatePillPositions } from '../pill-radio-list';

type SectionProps = Omit<JSX.IntrinsicElements['section'], 'ref'>;

export interface ViewLikeProps extends SectionProps {
  ref?: Cell<HTMLElement | null>;
  open?: JSX.ValueOrCell<boolean>;
  /** Rendered only while the view is open (and while it animates out). */
  content?: () => JSX.Template;
  children?: JSX.Children;
}

/** Waits for the CSS transitions running on `element` to end. */
async function transitionsFinished(element: Element | null) {
  if (!element) return;
  await new Promise((resolve) => setTimeout(resolve, 0));
  const transitions = element
    .getAnimations()
    .filter((animation) => animation instanceof CSSTransition);
  await Promise.allSettled(transitions.map((a) => a.finished));
}

/**
 * A full-screen layer whose content mounts when it opens and unmounts after
 * its closing transition.
 */
export function ViewLike(props: ViewLikeProps) {
  const {
    open = true,
    ref = Cell.source<HTMLElement | null>(null),
    content,
    children,
    ...rest
  } = props;
  const contentLoaded = Cell.source(peekValue(open));
  const isOpen = toCell(open);
  const isClosed = Cell.derived(() => !isOpen.get());

  const handleOpenChange = async (opened: boolean) => {
    if (opened) {
      contentLoaded.set(true);
      await transitionsFinished(ref.peek());
      updatePillPositions();
      return;
    }
    await transitionsFinished(ref.peek());
    // The layer may have been opened again while it was closing; unmounting
    // now would leave it open and empty.
    if (isOpen.peek()) return;
    contentLoaded.set(false);
    updatePillPositions();
  };

  const Content = () => (
    <>
      {content?.()}
      {children}
    </>
  );

  isOpen.listen(handleOpenChange);

  return (
    <section {...rest} ref={ref} inert={isClosed} data-is-open={isOpen}>
      {If(contentLoaded, Content)}
    </section>
  );
}
