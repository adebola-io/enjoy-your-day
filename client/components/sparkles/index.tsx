import type { JSX } from 'retend/jsx-runtime';
import SparkleIcon from '../icons/sparkle';
import classes from './sparkles.module.css';

type DivProps = Omit<JSX.IntrinsicElements['div'], 'children'>;
export interface SparkleProps extends DivProps {
  children?: JSX.Children;
}

export function Sparkles(props: SparkleProps) {
  const { children, class: className, ...rest } = props;
  return (
    <div {...rest} class={[classes.container, className]}>
      <SparkleIcon inert class={classes.sparkleLeft} />
      {children}
      <SparkleIcon inert class={classes.sparkleRight} />
    </div>
  );
}
