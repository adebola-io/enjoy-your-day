import { BottomDrawer } from '#/components/bottom-drawer';
import { Icon } from '#/components/icon';
import type { GoalPropsSerialized } from '#/data/entities';
import { useQuery } from '#/library/route-query';
import { getGoalByUuid } from '#/services/database';
import { Cell, If } from 'retend';
import type { JSX } from 'retend/jsx-runtime';
import classes from './goal-details.module.css';

interface GoalDetailsDrawerProps {
  /** The query key holding the uuid of the goal to show. */
  queryKey: string;
  shrinkTarget: string | string[];
  buttons: (goal: GoalPropsSerialized) => JSX.Template;
}

export default function GoalDetailsDrawer(props: GoalDetailsDrawerProps) {
  const { queryKey, shrinkTarget, buttons } = props;
  const query = useQuery();
  const isOpen = query.has(queryKey);
  const goalUuid = query.get(queryKey);
  const drawerRef = Cell.source<HTMLDialogElement | null>(null);
  const goal = Cell.source<GoalPropsSerialized | null>(null);
  // Opens once the requested goal is loaded, so the drawer is never empty
  // (and an unknown goal in a link opens nothing).
  const showsGoal = Cell.derived(() => {
    return isOpen.get() && goal.get()?.uuid === goalUuid.get();
  });
  const goalIconName = Cell.derived(() => goal.get()?.icon ?? null);
  const goalTitle = Cell.derived(() => goal.get()?.title ?? '');
  const goalInstruction = Cell.derived(() => goal.get()?.instruction ?? '');
  const goalInfo = Cell.derived(() => goal.get()?.info ?? '');
  const drawerStyle = {
    backgroundColor: Cell.derived(() => goal.get()?.color ?? ''),
  };
  let request = 0;

  const handleDrawerClose = () => query.remove(queryKey);

  goalUuid.runAndListen(async (uuid) => {
    // The last goal stays shown while the drawer animates closed.
    if (!uuid) return;
    const current = ++request;
    const result = await getGoalByUuid(uuid);
    // Opening another goal while this one loaded makes this result stale.
    if (current !== request) return;
    if (!result) {
      // The goal does not exist (an old or mistyped link).
      if (goalUuid.peek() === uuid) void query.remove(queryKey);
      return;
    }
    goal.set(result);
    if (isOpen.peek()) drawerRef.peek()?.firstElementChild?.scrollIntoView();
  });

  return (
    <BottomDrawer
      ref={drawerRef}
      id="goalDetailsDrawer"
      open={showsGoal}
      shrinkTarget={shrinkTarget}
      data-uuid={goalUuid}
      class={classes.container}
      onClose={handleDrawerClose}
      style={drawerStyle}
    >
      {If(goalIconName, (iconName) => (
        <div class={classes.goalIconContainer}>
          <Icon name={iconName} class={classes.goalIcon} />
        </div>
      ))}
      <h2 class={classes.heading}>{goalTitle}</h2>
      <p class={classes.instruction}>{goalInstruction}</p>
      <p class={classes.info}>{goalInfo}</p>
      {If(goal, buttons)}
    </BottomDrawer>
  );
}
