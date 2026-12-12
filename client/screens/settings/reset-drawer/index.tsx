import { useAppState } from '#/data/app-state';
import { BottomDrawer } from '#/components/bottom-drawer';
import { Button } from '#/components/button';
import WarningIcon from '#/components/icons/warning';
import { resetAllData } from '#/data/daily';
import { useQuery } from '#/library/route-query';
import { unregisterNotificationServiceWorker } from '#/services/notifications';
import { Cell } from 'retend';
import { useRouter } from 'retend/router';
import classes from './reset.module.css';

export default function ResetDataDrawer() {
  const appState = useAppState();
  const query = useQuery();
  const isOpen = query.has('level-one', 'reset');
  const router = useRouter();
  const drawerRef = Cell.source<HTMLDialogElement | null>(null);
  const resetTask = Cell.task(async () => {
    await resetAllData(appState);
    await unregisterNotificationServiceWorker();
  });
  const isResetting = resetTask.pending;
  const isClosable = Cell.derived(() => !isResetting.get());

  const goBack = () => query.remove('level-one');

  const reset = async () => {
    if (isResetting.get()) return;
    await resetTask.runWith(undefined);
    if (resetTask.error.get()) {
      console.error('Could not reset all data.', resetTask.error.get());
      return;
    }
    // Leaving the app layout disposes its state; the welcome screen starts
    // over as for a new visitor.
    await router.replace('/');
  };

  return (
    <BottomDrawer
      ref={drawerRef}
      open={isOpen}
      closable={isClosable}
      shrinkTarget="settingsView"
      data-stagger-children={isOpen}
      class={classes.drawer}
      onClose={goBack}
    >
      <div class={classes.iconContainer}>
        <WarningIcon class={classes.icon} />
      </div>
      <h2 class={classes.heading}>Delete all data?</h2>
      <p class={classes.paragraph}>
        You are about to reset all your data. This will delete your progress,
        daily goals, notification settings and insights.{' '}
        <b class={classes.emphasis}>This action cannot be undone.</b> Are you
        sure?
      </p>
      <Button
        variant="outlined"
        rounded
        vibrate
        disabled={isResetting}
        class={classes.cancelBtn}
        onClick={goBack}
      >
        Cancel
      </Button>
      <Button
        variant="secondary"
        rounded
        vibrate
        disabled={isResetting}
        class={classes.actionBtn}
        onClick={reset}
      >
        Delete
      </Button>
    </BottomDrawer>
  );
}
