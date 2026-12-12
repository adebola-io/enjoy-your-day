import { useAppState } from '#/data/app-state';
import { BottomDrawer } from '#/components/bottom-drawer';
import { Button } from '#/components/button';

import { isMaybeMobileOrSafari } from '#/library/app-environment';
import { useQuery } from '#/library/route-query';
import {
  InstallationInstructionsDrawer,
  installInstructionsDrawerQuery,
} from '#/screens/onboarding/install-prompt-drawer/nested-drawer';
import { Cell } from 'retend';
import { useMatchMedia } from 'retend-utils/hooks';
import NotificationDeniedDrawer, {
  notificationDeniedDrawerQuery,
} from './notification-denied-drawer';
import { NotificationPhone } from './notification-phone';
import classes from './notification-prompt-drawer.module.css';

export const notificationDrawerQuery = 'notifications-prompt-drawer';

export default function NotificationPromptDrawer() {
  const { notificationsEnabled } = useAppState();
  const query = useQuery();
  const isRunningInStandaloneMode = useMatchMedia('(display-mode: standalone)');
  const drawerIsOpen = query.has(notificationDrawerQuery);
  const checkRef = Cell.source<SVGElement | null>(null);
  const permissionRequest = Cell.task(async () => {
    if (!isRunningInStandaloneMode.get() && (await isMaybeMobileOrSafari())) {
      await query.add(installInstructionsDrawerQuery);
      return;
    }
    if (!('Notification' in window)) {
      await query.add(notificationDeniedDrawerQuery);
      return;
    }
    const result = await Notification.requestPermission();
    if (result === 'denied') {
      await query.add(notificationDeniedDrawerQuery);
      return;
    }
    if (result === 'granted') {
      notificationsEnabled.set(true);
      await finishAnimations();
      await handleDrawerClose();
    }
  });

  const handleDrawerClose = () => query.remove(notificationDrawerQuery);

  const finishAnimations = async () => {
    const check = checkRef.peek();
    if (!check) return;
    await Promise.allSettled(check.getAnimations().map((a) => a.finished));
  };

  const requestNotificationPermission = () => {
    // A second tap while the browser prompt is open does nothing.
    if (!permissionRequest.pending.get())
      void permissionRequest.runWith(undefined);
  };

  return (
    <BottomDrawer
      id="notificationsPrompt"
      open={drawerIsOpen}
      shrinkTarget="notificationsView"
      data-stagger-children={drawerIsOpen}
      class={classes.drawer}
      onClose={handleDrawerClose}
    >
      <NotificationPhone checkRef={checkRef} />
      <h2 class={classes.heading}>Enable Notifications.</h2>
      <p class={classes.text}>
        Enable notifications to receive gentle reminders and updates tailored
        just for you.
      </p>
      <Button
        rounded
        variant="outlined"
        class={classes.closeButton}
        onClick={handleDrawerClose}
      >
        Close
      </Button>
      <Button
        rounded
        disabled={permissionRequest.pending}
        class={classes.enableButton}
        onClick={requestNotificationPermission}
      >
        Enable
      </Button>
      <NotificationDeniedDrawer />
      <InstallationInstructionsDrawer shrinkTarget="notificationsPrompt">
        <p class={classes.addendum}>
          Enjoy Your Day must be installed to receive notifications.
        </p>
      </InstallationInstructionsDrawer>
    </BottomDrawer>
  );
}
