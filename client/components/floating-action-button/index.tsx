import { vibrate } from '#/library/utils';
import { Cell } from 'retend';
import type { JSX } from 'retend/jsx-runtime';
import { Teleport } from 'retend-web';
import classes from './floating-action-button.module.css';

type ClickHandler = (event: MouseEvent) => void;
type ButtonProps = Omit<JSX.IntrinsicElements['button'], 'onClick'>;
interface FloatingActionButtonProps extends ButtonProps {
  inline?: 'end' | 'start' | 'center';
  block?: 'end' | 'start' | 'center';
  /** Sits above the navigation bar; off where the bar is hidden. */
  avoidNavbar?: JSX.ValueOrCell<boolean>;
  onClick?: JSX.ValueOrCell<ClickHandler | null | undefined>;
  children?: JSX.Children;
}

export function FloatingActionButton(props: FloatingActionButtonProps) {
  const {
    children,
    inline = 'center',
    block = 'center',
    type = 'button',
    avoidNavbar = true,
    onClick,
    class: className,
    ...rest
  } = props;

  const handleClick = function (this: HTMLButtonElement, event: MouseEvent) {
    vibrate();
    const handler = Cell.isCell(onClick) ? onClick.get() : onClick;
    handler?.call(this, event);
  };

  return (
    <Teleport to="body">
      <button
        {...rest}
        type={type}
        data-inline={inline}
        data-block={block}
        data-avoid-navbar={avoidNavbar}
        class={[className, classes.button]}
        onClick={handleClick}
      >
        {children}
      </button>
    </Teleport>
  );
}
