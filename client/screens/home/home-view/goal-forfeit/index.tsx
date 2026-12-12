import { useAppState } from '#/data/app-state';
import { BottomDrawer } from '#/components/bottom-drawer';
import { Button } from '#/components/button';
import { forfeitGoal } from '#/data/daily';

import { useQuery } from '#/library/route-query';
import { vibrate } from '#/library/utils';
import { Cell } from 'retend';
import classes from './goal-forfeit.module.css';

export const goalForfeitDrawerQuery = 'goal-forfeit';

const toggleNestedDrawerAttribute = (value: boolean) => {
  document.body.toggleAttribute('data-nested-drawer-is-open', value);
};

export interface GoalForfeitDrawerProps {
  /** The query that keeps the goal-details drawer open behind this one. */
  detailsQuery: string;
}

export default function GoalForfeitDrawer(props: GoalForfeitDrawerProps) {
  const { detailsQuery } = props;
  const appState = useAppState();
  const { dailyGoals } = appState;
  const query = useQuery();
  const isOpen = query.has(goalForfeitDrawerQuery);
  const goalUuid = query.get(goalForfeitDrawerQuery);
  // The goal is one of today's goals, so it is read from the list instead
  // of fetched: nothing can arrive late or out of order.
  const lastUuid = Cell.source<string | null>(goalUuid.peek());
  const goalInstruction = Cell.derived(() => {
    const uuid = lastUuid.get();
    const goal = dailyGoals.get().find((g) => g.goal.uuid === uuid);
    return goal?.goal.instruction ?? '';
  });

  const handleDrawerClose = () => query.remove(goalForfeitDrawerQuery);

  const completeForfeit = async () => {
    const uuid = goalUuid.peek();
    if (!uuid) return;
    forfeitGoal(appState, uuid);
    vibrate([100, 500, 100]);
    // Both drawers close in one navigation, so history only moves once.
    await query.remove(goalForfeitDrawerQuery, detailsQuery);
  };

  goalUuid.listen((uuid) => {
    // Keeps the text while the drawer animates closed.
    if (uuid) lastUuid.set(uuid);
  });
  isOpen.runAndListen(toggleNestedDrawerAttribute);

  return (
    <BottomDrawer
      open={isOpen}
      shrinkTarget="goalDetailsDrawer"
      data-uuid={goalUuid}
      class={classes.container}
      onClose={handleDrawerClose}
      onBeforeClose={toggleNestedDrawerAttribute}
    >
      <h2 class={classes.heading}>Forfeit Goal.</h2>
      <p class={classes.text}>
        You are about to forfeit this goal: {goalInstruction}
      </p>
      <Button
        variant="primary"
        rounded
        class={classes.cancelBtn}
        onClick={handleDrawerClose}
      >
        Cancel
      </Button>
      <Button
        variant="secondary"
        rounded
        class={classes.forfeitBtn}
        onClick={completeForfeit}
      >
        Forfeit
      </Button>
    </BottomDrawer>
  );
}
