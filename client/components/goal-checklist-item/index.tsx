import { useAppState } from '#/data/app-state';
import { setGoalCompleted } from '#/data/daily';
import type { GoalStateSerialized } from '#/data/entities';

import { vibrate } from '#/library/utils';
import { Cell } from 'retend';
import { GoalItem } from '../goal-item';
import classes from './goal-checklist-item.module.css';

export interface GoalChecklistItemProps {
  goalState: GoalStateSerialized;
  onCheck?: () => void;
  onLongPress?: () => void;
}

export function GoalChecklistItem(props: GoalChecklistItemProps) {
  const { goalState, onCheck, onLongPress } = props;
  const appState = useAppState();
  const { dailyGoals } = appState;
  const uuid = goalState.goal.uuid;
  // List items are reused while the list reorders, so the item reads its
  // state from the store by uuid instead of trusting the object it got.
  const state = Cell.derived(() => {
    return dailyGoals.get().find((g) => g.goal.uuid === uuid)?.state;
  });
  const isCompleted = Cell.derived(() => state.get() === 'completed');
  const isForfeited = Cell.derived(() => state.get() === 'forfeited');
  const inputId = `goal-checklist-${uuid}`;

  const changeGoalState = function (this: HTMLInputElement) {
    vibrate(10);
    setGoalCompleted(appState, uuid, this.checked);
    if (this.checked) onCheck?.();
  };

  const handleContextMenu = (event: Event) => {
    // The goal's own menu (its details drawer) replaces the browser's.
    event.preventDefault();
    onLongPress?.();
  };

  // Keyboard path to the details drawer, which pointers reach by a long
  // press: Enter on the focused goal (Space still checks it). The context
  // menu key and Shift+F10 reach it through the container's contextmenu.
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter') return;
    // Enter on a checkbox would otherwise submit an enclosing form.
    event.preventDefault();
    onLongPress?.();
  };

  return (
    <div
      data-goal-uuid={uuid}
      data-forfeited={isForfeited}
      class={classes.container}
      onContextMenu={handleContextMenu}
    >
      <input
        id={inputId}
        type="checkbox"
        checked={isCompleted}
        disabled={isForfeited}
        aria-keyshortcuts="Enter"
        aria-description="Press Enter for details"
        class={classes.checkbox}
        onChange={changeGoalState}
        onKeyDown={handleKeyDown}
      />
      <GoalItem
        goal={goalState.goal}
        cancelable={false}
        listItem={false}
        labelFor={inputId}
      />
    </div>
  );
}
