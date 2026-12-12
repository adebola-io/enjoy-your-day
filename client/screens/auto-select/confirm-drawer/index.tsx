import { useAppState } from '#/data/app-state';
import { BottomDrawer } from '#/components/bottom-drawer';
import { Loader } from '#/components/loader';
import { GoalsAlreadySetError, saveGoalsForToday } from '#/data/daily';
import type { GoalPropsSerialized } from '#/data/entities';
import { useQuery } from '#/library/route-query';
import { wait } from '#/library/utils';
import { triggerNotification } from '#/services/notifications';
import { Cell, onSetup, Switch } from 'retend';
import classes from './confirm-drawer.module.css';
import { SaveError, SavePrompt } from './save-states';

export interface ConfirmDrawerProps {
  goals: Cell<GoalPropsSerialized[]>;
  /** Called right before this drawer saves the plan. */
  onSaveStart?: () => void;
}

type SaveState = 'prompt' | 'pending' | 'error' | 'done';

/** Every query the auto-select flow can add; all are cleared on success. */
export const AUTO_SELECT_QUERIES = [
  'confirm',
  'search',
  'stage',
  'cards-view',
  'auto-select',
];

export function ConfirmDrawer(props: ConfirmDrawerProps) {
  const { goals, onSaveStart } = props;
  const appState = useAppState();
  const query = useQuery();
  const drawerIsOpen = query.has('confirm');
  const saveState = Cell.source<SaveState>('prompt');
  const errorMessage = Cell.source('');
  const isPending = Cell.derived(() => saveState.get() === 'pending');
  const drawerClosable = Cell.derived(() => !isPending.get());
  const shouldStaggerChildren = Cell.derived(() => {
    return drawerIsOpen.get() && !isPending.get();
  });
  // The old drawer state names are kept for the stylesheet.
  const dialogState = Cell.derived(() => {
    const state = saveState.get();
    if (state === 'prompt') return 'inert';
    if (state === 'done') return 'success';
    return state;
  });

  const handleDrawerClose = () => query.remove('confirm');

  const saveGoals = async () => {
    // A second tap while saving must not save twice.
    if (saveState.get() === 'pending' || saveState.get() === 'done') return;
    saveState.set('pending');
    onSaveStart?.();
    try {
      // The short minimum keeps the saving state from flashing.
      await Promise.all([saveGoalsForToday(appState, goals.get()), wait(1200)]);
      saveState.set('done');
      triggerNotification(appState, {
        title: 'Godspeed! ✨',
        body: 'Your goals for today have been set. Good luck.',
      });
      await query.remove(...AUTO_SELECT_QUERIES);
    } catch (error) {
      if (error instanceof GoalsAlreadySetError) {
        saveState.set('done');
        await query.remove(...AUTO_SELECT_QUERIES);
        return;
      }
      Cell.batch(() => {
        errorMessage.set(
          error instanceof Error ? error.message : String(error)
        );
        saveState.set('error');
      });
    }
  };

  const Prompt = () => <SavePrompt onConfirm={saveGoals} />;

  const Pending = () => (
    <>
      <Loader class={classes.loader} />
      <p class={classes.loadingText}>Saving your goals...</p>
    </>
  );

  const ErrorOccurred = () => (
    <SaveError message={errorMessage} onRetry={saveGoals} />
  );

  drawerIsOpen.listen((open) => {
    // Reopening after an error starts from the prompt again.
    if (open && saveState.get() === 'error') saveState.set('prompt');
  });
  isPending.listen((pending) => {
    document.body.toggleAttribute('data-dialog-is-pending', pending);
  });
  onSetup(() => () => {
    document.body.removeAttribute('data-dialog-is-pending');
  });

  return (
    <BottomDrawer
      open={drawerIsOpen}
      closable={drawerClosable}
      shrinkTarget={['goalCardsView', 'autoSelectEdit']}
      data-dialog-state={dialogState}
      data-stagger-children={shouldStaggerChildren}
      class={classes.container}
      onClose={handleDrawerClose}
    >
      {Switch(saveState, {
        prompt: Prompt,
        pending: Pending,
        error: ErrorOccurred,
        done: () => null,
      })}
    </BottomDrawer>
  );
}
