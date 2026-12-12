import type { JSX } from 'retend/jsx-runtime';
import classes from './container.module.css';

export type ContainerProps = JSX.IntrinsicElements['div'] & {
  children?: JSX.Children;
};

export function Container(props: ContainerProps) {
  const { children, class: className, ...rest } = props;
  return (
    <div {...rest} class={[classes.container, className]}>
      {children}
    </div>
  );
}
