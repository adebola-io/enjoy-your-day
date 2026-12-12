import type { JSX } from 'retend/jsx-runtime';
import type { IconProps } from '../icons/props';

export interface InlinedIconProps extends IconProps {
  Icon: (props: IconProps) => JSX.Template;
  color: string;
  title: string;
  thick?: boolean;
}

/** Renders an icon component with a fixed colour and an accessible label. */
export function InlinedIcon(props: InlinedIconProps) {
  const { Icon, color, title, ...rest } = props;
  // Labelled when given a title; otherwise decorative like other icons.
  const label = title
    ? { role: 'img', 'aria-label': title, 'aria-hidden': 'false' }
    : { 'aria-hidden': 'true' };
  return <Icon {...rest} {...label} color={color} />;
}
