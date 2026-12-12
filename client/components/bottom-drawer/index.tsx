import { toCell } from '#/library/cells';
import { Cell, onConnected, onSetup } from 'retend';
import type { JSX } from 'retend/jsx-runtime';
import { useRouter } from 'retend/router';
import { Teleport } from 'retend-web';
import classes from './bottom-drawer.module.css';
import {
  closeDialogAfterAnimations,
  markShrinkTargets,
  openDialog,
  watchSwipeAway,
} from './dialog';

type DivProps = Omit<JSX.IntrinsicElements['div'], 'children' | 'ref'>;
export interface BottomDrawerProps extends DivProps {
  ref?: Cell<HTMLDialogElement | null>;
  open?: JSX.ValueOrCell<boolean>;
  /** While false, the drawer cannot be dismissed and navigation is locked. */
  closable?: JSX.ValueOrCell<boolean>;
  /** Asks the owner to close the drawer (usually by clearing a query). */
  onClose?: () => void;
  onBeforeClose?: (value: false) => void;
  onClosePrevented?: () => void;
  /** Ids of the elements that shrink behind the open drawer. */
  shrinkTarget?: string | string[];
  children?: JSX.Children;
}

export function BottomDrawer(props: BottomDrawerProps) {
  const {
    open = false,
    closable = true,
    onClose,
    onBeforeClose,
    onClosePrevented,
    shrinkTarget = [],
    ref = Cell.source<HTMLDialogElement | null>(null),
    class: className,
    children,
    ...rest
  } = props;
  const router = useRouter();
  const isOpen = toCell(open);
  const isClosed = Cell.derived(() => !isOpen.get());
  const isClosable = toCell(closable);
  const isLocked = Cell.derived(() => isOpen.get() && !isClosable.get());
  const shrinkTargetIds = [shrinkTarget].flat();
  let toggleId = 0;

  const toggle = async (shouldOpen: boolean) => {
    const dialog = ref.peek();
    if (!dialog?.isConnected) return;
    const id = ++toggleId;
    markShrinkTargets(shrinkTargetIds, shouldOpen);
    if (shouldOpen) return openDialog(dialog);
    if (!dialog.open) return;
    onBeforeClose?.(false);
    // Opened again while the closing animation ran: stay open.
    await closeDialogAfterAnimations(
      dialog,
      () => id !== toggleId || isOpen.peek()
    );
  };

  const requestClose = () => {
    if (!isClosable.peek()) onClosePrevented?.();
    else if (isOpen.peek()) onClose?.();
  };

  const handleCancel = (event: Event) => {
    // Escape closes the dialog natively, without the closing animation.
    // The owner closes it instead, so the animation always plays.
    event.preventDefault();
    requestClose();
  };

  const handleClose = () => {
    // Closed by the browser rather than through `open` (a form with
    // method="dialog", say): tell the owner so the two stay in step.
    if (isOpen.peek()) onClose?.();
  };

  const handleSwipeAway = () => {
    if (isOpen.peek()) requestClose();
  };

  isOpen.listen(toggle);

  // A drawer that cannot be closed (while saving, say) also keeps the page
  // from changing underneath it, including through the back button.
  isLocked.listen((locked) => {
    if (locked) router.lock();
    else router.unlock();
  });

  onSetup(() => () => {
    if (isLocked.peek()) router.unlock();
    markShrinkTargets(shrinkTargetIds, false);
  });

  onConnected(ref, (dialog) => {
    toggle(isOpen.peek());
    return watchSwipeAway(dialog, handleSwipeAway);
  });

  return (
    <Teleport to="body">
      <dialog
        ref={ref}
        data-open={isOpen}
        inert={isClosed}
        data-closable={isClosable}
        class={classes.drawer}
        onClick--self={requestClose}
        onCancel={handleCancel}
        onClose={handleClose}
      >
        <div {...rest} class={[classes.drawerContent, className]}>
          {children}
        </div>
      </dialog>
    </Teleport>
  );
}
