import { vibrate } from '#/library/utils';
import { Cell } from 'retend';
import type { JSX } from 'retend/jsx-runtime';
import { Link, type RouterLinkProps } from 'retend/router';
import classes from './button.module.css';

export type ButtonVariant =
  'primary' | 'secondary' | 'neutral' | 'transparent' | 'outlined';

type ClickHandler = (event: MouseEvent) => void;

export type ButtonProps = Omit<JSX.IntrinsicElements['button'], 'onClick'> & {
  /** Renders a router link instead of a button. */
  href?: string;
  replace?: boolean;
  vibrate?: boolean;
  variant?: JSX.ValueOrCell<ButtonVariant>;
  rounded?: boolean;
  onClick?: JSX.ValueOrCell<ClickHandler | null | undefined>;
  children?: JSX.Children;
};

export function Button(props: ButtonProps) {
  const {
    vibrate: vibrateOnClick = false,
    class: className,
    variant = 'neutral',
    onClick,
    rounded,
    href,
    replace,
    children,
    type,
    ...rest
  } = props;

  const handleClick = function (this: HTMLElement, event: Event) {
    if (vibrateOnClick) vibrate();
    const handler = Cell.isCell(onClick) ? onClick.get() : onClick;
    handler?.call(this, event as MouseEvent);
  };

  if (href) {
    const linkProps = rest as unknown as RouterLinkProps;
    return (
      <Link
        {...linkProps}
        href={href}
        replace={replace}
        data-variant={variant}
        data-rounded={rounded}
        class={[classes.button, className]}
        onClick={handleClick}
      >
        {children}
      </Link>
    );
  }

  return (
    <button
      {...rest}
      data-variant={variant}
      data-rounded={rounded}
      type={type ?? 'button'}
      class={[classes.button, className]}
      onClick={handleClick}
    >
      {children}
    </button>
  );
}
