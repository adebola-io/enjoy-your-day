import BellIcon from '#/components/icons/bell';
import SimpleCheckIcon from '#/components/icons/simple-check';
import { Logo } from '#/components/logo';
import { PhoneMockup } from '#/components/phone-mockup';
import {
  PhoneNotification,
  type PhoneNotificationProps,
} from '#/components/phone-notification';
import { useAppState } from '#/data/app-state';
import { DEFAULT_LOCALE, DEFAULT_TIMEZONE } from '#/data/constants';
import { type Cell, For } from 'retend';
import { Temporal } from 'temporal-polyfill';
import classes from './notification-prompt-drawer.module.css';

const mockNotifications: PhoneNotificationProps[] = [
  {
    time: 'now',
    Icon: Logo,
    title: 'Almost there!',
    description: 'Just one goal left for today!',
  },
  {
    time: '2m ago',
    Icon: Logo,
    title: 'Final Goal',
    description: 'Make a budget for the week.',
  },
  {
    time: '1h ago',
    Icon: Logo,
    title: 'Bravo!',
    description: "You've completed your first goal of the day. Well done!",
  },
];

interface NotificationPhoneProps {
  checkRef: Cell<SVGElement | null>;
}

/** A phone showing example notifications, ticked once they are enabled. */
export function NotificationPhone(props: NotificationPhoneProps) {
  const { checkRef } = props;
  const { notificationsEnabled } = useAppState();
  const today = Temporal.Now.zonedDateTimeISO(DEFAULT_TIMEZONE);
  const currentDate = today.toLocaleString(DEFAULT_LOCALE, {
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  });
  const currentTime = today.toLocaleString(DEFAULT_LOCALE, {
    hour: 'numeric',
    minute: 'numeric',
    hour12: false,
  });
  const notificationListStyles = { '--total': mockNotifications.length };

  return (
    <div class={classes.phoneContainer}>
      <PhoneMockup
        phoneWidth="min(170px, 50dvw)"
        phoneColor="white"
        notchColor="white"
        contentClasses={classes.phoneContent}
        inert
        data-notifications-enabled={notificationsEnabled}
        class={classes.phone}
      >
        <SimpleCheckIcon ref={checkRef} class={classes.check} />
        <BellIcon class={classes.bellIcon} />
        <span class={classes.todaysDate}>{currentDate}</span>
        <time class={classes.currentTime}>{currentTime}</time>
        <ul class={classes.notifications} style={notificationListStyles}>
          {For(mockNotifications, (notification, index) => (
            <PhoneNotification
              {...notification}
              class={classes.notification}
              style={{ '--index': index }}
            />
          ))}
        </ul>
      </PhoneMockup>
    </div>
  );
}
