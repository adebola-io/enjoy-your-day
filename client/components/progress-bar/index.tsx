import type { JSX } from 'retend/jsx-runtime';
import classes from './progress-bar.module.css';

type DivProps = JSX.IntrinsicElements['div'];
interface ProgressBarProps extends DivProps {
  percent: JSX.ValueOrCell<number>;
  color: JSX.ValueOrCell<string>;
}

export function ProgressBar(props: ProgressBarProps) {
  const { percent, color, class: className, ...rest } = props;
  const progressBarStyles = {
    '--progress-percent': percent,
    '--progress-color': color,
  };
  return (
    <div
      {...rest}
      class={[classes.container, className]}
      style={progressBarStyles}
    />
  );
}
