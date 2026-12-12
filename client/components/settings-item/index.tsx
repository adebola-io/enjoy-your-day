import { If } from 'retend';
import type { JSX } from 'retend/jsx-runtime';
import { Link } from 'retend/router';
import { BackButton } from '../back-button';
import CaretRightIcon from '../icons/caret-right';
import type { IconProps } from '../icons/props';
import classes from './settings-item.module.css';

export interface SettingsItemProps {
  /** `link` (the default) needs `link`; `toggle` and `button` need handlers. */
  type?: 'link' | 'toggle' | 'button';
  title: string;
  description?: string;
  Icon: (props: IconProps) => JSX.Template;
  link?: string;
  checked?: JSX.ValueOrCell<boolean>;
  disabled?: JSX.ValueOrCell<boolean>;
  onChange?: (this: HTMLInputElement, event: Event) => void;
  onClick?: (this: HTMLButtonElement, event: Event) => void;
}

export function SettingsItem(props: SettingsItemProps) {
  const {
    type = 'link',
    title,
    description,
    Icon,
    link = '',
    checked,
    disabled,
    onChange,
    onClick,
  } = props;

  const Content = () => (
    <>
      <Icon class={classes.settingsIcon} />
      <h2 class={classes.settingsTitle}>{title}</h2>
      {If(description, (text) => (
        <p class={classes.settingsDescription}>{text}</p>
      ))}
    </>
  );

  switch (type) {
    case 'toggle':
      return (
        <label class={classes.settingsItem}>
          <Content />
          <input
            type="checkbox"
            checked={checked}
            class={classes.settingsToggle}
            onChange={onChange}
          />
        </label>
      );
    case 'button':
      return (
        <button
          type="button"
          disabled={disabled}
          class={classes.settingsItem}
          onClick={onClick}
        >
          <Content />
        </button>
      );
    default:
      return (
        <Link href={link} class={classes.settingsItem}>
          <Content />
          <CaretRightIcon class={classes.settingsCaret} />
        </Link>
      );
  }
}

type MenuProps = JSX.IntrinsicElements['menu'];
interface SettingsItemListProps extends MenuProps {
  heading?: string;
  children?: JSX.Children;
  subList?: boolean;
}

export function SettingsItemList(props: SettingsItemListProps) {
  const { heading, children, subList, class: className, ...rest } = props;
  const headingElement = subList ? (
    <h2 class={classes.listSubHeading}>{heading}</h2>
  ) : (
    <h1 class={classes.listHeading}>{heading}</h1>
  );

  return (
    <>
      {If(subList, () => (
        <BackButton class={classes.backButton} />
      ))}
      <menu {...rest} class={[classes.listMenu, className]}>
        {If(heading, () => headingElement)}
        {children}
      </menu>
    </>
  );
}
