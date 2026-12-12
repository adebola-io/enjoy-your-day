import { InlinedIcon } from '#/components/inlined-icon';
import { XIcon } from '#/components/icons/x';
import type { IconName } from '#/library/icon-name';
import { Cell, If, onConnected } from 'retend';
import type { JSX } from 'retend/jsx-runtime';
import { Icon } from '../icon';
import classes from './goal-item.module.css';
import { watchSwipeAway } from './swipe';
import { GoalTimeStamp } from './timestamp';

export interface GoalItemGoal {
  title: string;
  icon: IconName;
  color: string;
  instruction: string;
}

type DivProps = Omit<JSX.IntrinsicElements['div'], 'ref'>;
export interface GoalItemProps extends DivProps {
  goal: GoalItemGoal;
  index?: Cell<number>;
  /** Rendered in a swipeable list (scrolled to the resting position). */
  listItem?: boolean;
  /** Makes the whole item a label for this input id. */
  labelFor?: JSX.ValueOrCell<string>;
  cancelable?: boolean;
  timeStamp?: string | null;
  containerClass?: JSX.ValueOrCell<string>;
  /** Called once when the item is tapped away or swiped away. */
  onRemove?: (how: 'Swipe' | 'Tap') => void;
}

export function GoalItem(props: GoalItemProps) {
  const {
    goal,
    labelFor,
    timeStamp,
    index,
    containerClass,
    onRemove,
    cancelable = true,
    listItem = true,
    ...rest
  } = props;
  const containerRef = Cell.source<HTMLElement | null>(null);
  const wrapperRef = Cell.source<HTMLElement | null>(null);
  const styles = { '--level': index ?? 0, '--bg-color': goal.color };
  const containerClasses = [classes.container, containerClass, 'goal-card'];
  let removed = false;

  const remove = (how: 'Swipe' | 'Tap') => {
    // Swiping fires the observer more than once, and a tap can land during
    // a swipe; the item is only ever removed once.
    if (removed || !onRemove) return;
    removed = true;
    onRemove(how);
  };
  const removeByTap = () => remove('Tap');
  const removeBySwipe = () => remove('Swipe');

  onConnected(wrapperRef, (wrapper) => {
    const container = containerRef.peek();
    if (!container || !cancelable || !onRemove) return;
    if (listItem) container.scrollLeft = container.scrollWidth;
    return watchSwipeAway(container, wrapper, removeBySwipe);
  });

  const body = (
    <GoalItemBody
      {...rest}
      wrapperRef={wrapperRef}
      goal={goal}
      timeStamp={timeStamp}
      cancelable={cancelable}
      onRemove={removeByTap}
    />
  );

  if (labelFor !== undefined) {
    return (
      <label
        ref={containerRef}
        data-cancelable={cancelable}
        for={labelFor}
        class={containerClasses}
        style={styles}
      >
        {body}
      </label>
    );
  }

  return (
    <div
      ref={containerRef}
      data-cancelable={cancelable}
      class={containerClasses}
      style={styles}
    >
      {body}
    </div>
  );
}

interface GoalItemBodyProps extends DivProps {
  wrapperRef: Cell<HTMLElement | null>;
  goal: GoalItemGoal;
  timeStamp?: string | null;
  cancelable: boolean;
  onRemove: () => void;
}

function GoalItemBody(props: GoalItemBodyProps) {
  const {
    wrapperRef,
    goal,
    timeStamp,
    cancelable,
    onRemove,
    class: className,
    ...rest
  } = props;
  const { title, icon, color, instruction } = goal;

  return (
    <div
      {...rest}
      ref={wrapperRef}
      class={[classes.scrollSnapWrapper, className]}
    >
      <Icon
        name={icon}
        color="white"
        secondaryColor={color}
        class={[classes.icon, classes.goalIcon]}
      />
      <h2 title={title} class={classes.title}>
        {title}
        {If(timeStamp, (stamp) => (
          <GoalTimeStamp stamp={stamp} />
        ))}
      </h2>
      <p title={instruction} class={classes.instruction}>
        {instruction}
      </p>
      {If(cancelable, () => (
        <button
          type="button"
          title="Remove goal"
          class={classes.cancelBtn}
          onClick={onRemove}
        >
          <InlinedIcon
            Icon={XIcon}
            color="white"
            secondaryColor={color}
            title="Remove Goal"
            class={classes.icon}
          />
        </button>
      ))}
    </div>
  );
}
