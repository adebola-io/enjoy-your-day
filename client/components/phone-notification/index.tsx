import type { JSX } from 'retend/jsx-runtime';
import type { IconProps } from '../icons/props';
import { InlinedIcon } from '../inlined-icon';
import classes from './phone-notification.module.css';

type DivProps = JSX.IntrinsicElements['div'];
export interface PhoneNotificationProps extends DivProps {
  title: string;
  description: string;
  time: string;
  Icon: (props: IconProps) => JSX.Template;
}

export function PhoneNotification(props: PhoneNotificationProps) {
  const { time, Icon, title, description, class: className, ...rest } = props;
  return (
    <div {...rest} class={[classes.container, className]}>
      <InlinedIcon
        Icon={Icon}
        color="white"
        title="Notification Icon"
        class={classes.icon}
      />
      <h5 class={classes.title}>{title}</h5>
      <p class={classes.description}>{description}</p>
      <time class={classes.time}>{time}</time>
    </div>
  );
}
