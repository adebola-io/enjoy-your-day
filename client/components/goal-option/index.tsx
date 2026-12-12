import { Icon } from '#/components/icon';
import type { GoalPropsSerialized } from '#/data/entities';
import classes from './goal-option.module.css';

export interface GoalOptionProps {
  goal: GoalPropsSerialized;
  onSelect?: (goal: GoalPropsSerialized) => void;
}

export function GoalOption(props: GoalOptionProps) {
  const { goal, onSelect } = props;
  const handleSelect = () => onSelect?.(goal);

  return (
    <li class={classes.container} onKeyDown={navigateVertically}>
      <button type="button" class={classes.option} onClick={handleSelect}>
        <Icon name={goal.icon} class={classes.icon} />
        <span class={classes.text}>{goal.instruction}</span>
      </button>
    </li>
  );
}

function navigateVertically(event: KeyboardEvent) {
  const target = event.currentTarget;
  if (!(target instanceof HTMLElement)) return;
  switch (event.key) {
    case 'ArrowDown': {
      event.preventDefault();
      const next = target.nextElementSibling;
      if (next instanceof HTMLElement) next.querySelector('button')?.focus();
      return;
    }
    case 'ArrowUp': {
      event.preventDefault();
      const prev = target.previousElementSibling;
      if (prev instanceof HTMLElement) prev.querySelector('button')?.focus();
      else target.closest('form')?.querySelector('input')?.focus();
      return;
    }
  }
}
