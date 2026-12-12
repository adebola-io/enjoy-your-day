import type { JSX } from 'retend/jsx-runtime';
import classes from './view-group.module.css';

export type ViewGroupProps = JSX.IntrinsicElements['div'] & {
  children?: JSX.Children;
};

export function ViewGroup(props: ViewGroupProps) {
  const { class: className, children, ...rest } = props;
  return (
    <div {...rest} class={[classes.viewGroup, className]}>
      {children}
    </div>
  );
}
