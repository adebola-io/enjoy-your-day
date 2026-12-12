import { BottomDrawer } from '#/components/bottom-drawer';
import { Button } from '#/components/button';
import XIcon from '#/components/icons/x';
import { useQuery } from '#/library/route-query';
import classes from './notification-denied-drawer.module.css';

export const notificationDeniedDrawerQuery = 'notifications-denied-drawer';

const toggleNestedDrawerAttribute = (value: boolean) => {
  document.body.toggleAttribute('data-nested-drawer-is-open', value);
};

export default function NotificationDeniedDrawer() {
  const query = useQuery();
  const drawerIsOpen = query.has(notificationDeniedDrawerQuery);
  const handleDrawerClose = () => query.remove(notificationDeniedDrawerQuery);

  drawerIsOpen.listen(toggleNestedDrawerAttribute);

  return (
    <BottomDrawer
      shrinkTarget="notificationsPrompt"
      open={drawerIsOpen}
      class={classes.drawer}
      onClose={handleDrawerClose}
      onBeforeClose={toggleNestedDrawerAttribute}
    >
      <XIcon class={classes.icon} />
      <h3 class={classes.heading}>Permission Denied.</h3>
      <p class={classes.text}>
        Notifications have been blocked by your browser. Please check your
        privacy settings to enable them.
      </p>
      <Button
        rounded
        variant="secondary"
        class={classes.button}
        onClick={handleDrawerClose}
      >
        Close
      </Button>
    </BottomDrawer>
  );
}
