import { useAppState } from '#/data/app-state';
import { loadIconDataUrl } from '#/components/icon';
import BellIcon from '#/components/icons/bell';
import TvIcon from '#/components/icons/tv';
import WifiIcon from '#/components/icons/wifi';
import { SettingsItem, SettingsItemList } from '#/components/settings-item';
import { StackLayerView } from '#/components/stack-layer-view';

import { useQuery } from '#/library/route-query';
import {
  disableNotifications,
  refreshNotificationsServiceWorker,
  subscribeToPushNotifications,
  triggerNotification,
} from '#/services/notifications';
import { CSS_VARS } from '#/styles/variables';
import { Cell } from 'retend';
import NotificationPromptDrawer, {
  notificationDrawerQuery,
} from './notification-prompt-drawer';
import classes from './notifications.module.css';

export default function NotificationsLayer() {
  const query = useQuery();
  return (
    <StackLayerView
      open={query.has('level-one', 'notifications')}
      content={() => <NotificationsContent />}
    />
  );
}

function NotificationsContent() {
  const appState = useAppState();
  const { notificationsEnabled } = appState;
  const query = useQuery();
  const itemsDisabled = Cell.derived(() => !notificationsEnabled.get());

  const handleNotificationsChange = function (this: HTMLInputElement) {
    if (!this.checked) {
      notificationsEnabled.set(false);
      return;
    }
    // Turning notifications on needs the browser's permission first; the
    // toggle only flips once it is granted.
    this.checked = notificationsEnabled.get();
    if (!notificationsEnabled.get()) query.add(notificationDrawerQuery, 'true');
  };

  const sendTestNotification = async () => {
    const color = CSS_VARS['--space-cadet-200'];
    await triggerNotification(appState, {
      title: 'Testing...',
      body: 'This is a test notification from Enjoy Your Day.',
      icon: await loadIconDataUrl('bell', { color }),
      vibrate: [100, 50, 100],
    });
  };

  const refreshService = () => {
    refreshNotificationsServiceWorker().catch((error) => console.error(error));
  };

  notificationsEnabled.listen((enabled) => {
    const task = enabled
      ? subscribeToPushNotifications()
      : disableNotifications();
    task.catch((error) => console.error(error));
  });

  return (
    <SettingsItemList
      subList
      id="notificationsView"
      heading="Notifications"
      class={classes.shrinkWrapper}
    >
      <SettingsItem
        type="toggle"
        title="Enable Notifications"
        description="Allow notifications to be displayed."
        Icon={BellIcon}
        checked={notificationsEnabled}
        onChange={handleNotificationsChange}
      />
      <SettingsItem
        type="button"
        title="Test Notification"
        description="Sends a test notification to your device."
        Icon={WifiIcon}
        disabled={itemsDisabled}
        onClick={sendTestNotification}
      />
      <SettingsItem
        type="button"
        title="Refresh Service"
        description="Reregisters the service for handling notifications."
        Icon={TvIcon}
        disabled={itemsDisabled}
        onClick={refreshService}
      />
      <NotificationPromptDrawer />
    </SettingsItemList>
  );
}
