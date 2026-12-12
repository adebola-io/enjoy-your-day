import { Button } from '#/components/button';
import DoubleCheckIcon from '#/components/icons/double-check';
import XIcon from '#/components/icons/x';
import { InlinedIcon } from '#/components/inlined-icon';
import { useAppState } from '#/data/app-state';
import { setGoalCompleted } from '#/data/daily';
import type { GoalPropsSerialized } from '#/data/entities';
import { useQuery } from '#/library/route-query';
import { CSS_VARS } from '#/styles/variables';
import { Cell, If } from 'retend';
import { goalForfeitDrawerQuery } from './goal-forfeit';
import classes from './home-view.module.css';
import { todaysGoalQuery } from './queries';

interface GoalDetailsButtonsProps {
  goal: GoalPropsSerialized;
}

/** Complete and Forfeit, in the drawer for one of today's goals. */
export function GoalDetailsButtons(props: GoalDetailsButtonsProps) {
  const { goal } = props;
  const appState = useAppState();
  const { dailyGoals } = appState;
  const query = useQuery();
  const state = Cell.derived(() => {
    return dailyGoals.get().find((g) => g.goal.uuid === goal.uuid)?.state;
  });
  const completed = Cell.derived(() => state.get() === 'completed');
  const forfeited = Cell.derived(() => state.get() === 'forfeited');
  const notForfeited = Cell.derived(() => !forfeited.get());
  const notCompleted = Cell.derived(() => !completed.get());
  const completeLabel = Cell.derived(() => {
    return completed.get() ? 'Completed' : 'Complete';
  });

  const handleCheck = async () => {
    if (!state.get()) return;
    setGoalCompleted(appState, goal.uuid, !completed.get());
    await query.remove(todaysGoalQuery);
  };

  const openForfeitDrawer = () => query.add(goalForfeitDrawerQuery, goal.uuid);

  return (
    <>
      {If(notCompleted, () => (
        <Button
          variant="outlined"
          rounded
          data-forfeited={forfeited}
          class={classes.forfeitButton}
          onClick={openForfeitDrawer}
        >
          <InlinedIcon
            Icon={XIcon}
            color="white"
            title="Forfeit goal icon"
            class={classes.buttonIcon}
          />
          Forfeit
        </Button>
      ))}
      {If(notForfeited, () => (
        <Button
          rounded
          data-checked={completed}
          class={classes.completeButton}
          onClick={handleCheck}
        >
          <InlinedIcon
            Icon={DoubleCheckIcon}
            color={CSS_VARS['--space-cadet-500']}
            title="Double check icon"
            class={classes.buttonIcon}
          />
          {completeLabel}
        </Button>
      ))}
    </>
  );
}
