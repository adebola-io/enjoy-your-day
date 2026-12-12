import { GoalChecklistItem } from '#/components/goal-checklist-item';
import { useAppState } from '#/data/app-state';
import type { GoalStateSerialized } from '#/data/entities';
import { useQuery } from '#/library/route-query';
import { vibrate } from '#/library/utils';
import { Cell } from 'retend';
import { FluidList } from 'retend-utils/components';
import classes from './home-view.module.css';
import { todaysGoalQuery } from './queries';

const stateOrder = { scheduled: 0, completed: 1, forfeited: 2 } as const;

const goalKey = (item: GoalStateSerialized) => item.goal.uuid;

/** Today's checklist: unfinished goals first, then completed, then forfeited. */
export function TodaysGoals() {
  const { dailyGoals } = useAppState();
  const query = useQuery();
  const initialGoalLength = dailyGoals.peek().length;
  const goals = Cell.derived(() => {
    return [...dailyGoals.get()].sort(
      (a, b) => stateOrder[a.state] - stateOrder[b.state]
    );
  });
  const listChanged = Cell.derived(() => {
    return initialGoalLength !== dailyGoals.get().length;
  });

  const openGoal = (item: GoalStateSerialized) => {
    vibrate();
    if (item.state === 'forfeited') return;
    query.add(todaysGoalQuery, item.goal.uuid);
  };

  return (
    <div class={classes.goalsContainer}>
      <FluidList
        items={goals}
        itemWidth="100%"
        itemHeight="var(--goal-card-suggestive-size)"
        speed="calc(var(--default-duration) * 1.75)"
        gap="3px"
        data-list-changed={listChanged}
        itemKey={goalKey}
        class={classes.goals}
        Template={({ item }) => (
          <GoalChecklistItem
            goalState={item}
            onLongPress={() => openGoal(item)}
          />
        )}
      />
    </div>
  );
}
