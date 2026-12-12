import { Cell } from 'retend';
import type { JSX } from 'retend/jsx-runtime';
import CaretRightIcon from '../icons/caret-right';
import classes from './stepper.module.css';

type DivProps = Omit<JSX.IntrinsicElements['div'], 'children'>;
export interface StepperProps extends DivProps {
  children?: JSX.Children;
  forwardsEnabled?: JSX.ValueOrCell<boolean>;
  backwardsEnabled?: JSX.ValueOrCell<boolean>;
  onBackwards?: () => void;
  onForwards?: () => void;
}

export function Stepper(props: StepperProps) {
  const {
    children,
    onBackwards,
    onForwards,
    forwardsEnabled = true,
    backwardsEnabled = true,
    class: className,
    ...rest
  } = props;
  return (
    <div
      {...rest}
      data-forwards-enabled={forwardsEnabled}
      data-backwards-enabled={backwardsEnabled}
      class={[classes.stepper, className]}
    >
      <button
        type="button"
        title="Previous day"
        disabled={toDisabled(backwardsEnabled)}
        class={classes.button}
        onClick={onBackwards}
      >
        <CaretRightIcon class={classes.icon} />
      </button>
      {children}
      <button
        type="button"
        title="Next day"
        disabled={toDisabled(forwardsEnabled)}
        class={classes.button}
        onClick={onForwards}
      >
        <CaretRightIcon class={[classes.icon, classes.buttonRightIcon]} />
      </button>
    </div>
  );
}

function toDisabled(enabled: JSX.ValueOrCell<boolean>) {
  return Cell.isCell(enabled) ? Cell.derived(() => !enabled.get()) : !enabled;
}
