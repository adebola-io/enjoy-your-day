import { FloatingActionButton } from '#/components/floating-action-button';
import AddIcon from '#/components/icons/add';
import { TimeBasedGreeting } from '#/components/time-based-greeting';
import { TimeBasedIcon } from '#/components/time-based-icon';
import { useAppState } from '#/data/app-state';
import type { GoalPropsSerialized } from '#/data/entities';
import { useQuery } from '#/library/route-query';
import { vibrate } from '#/library/utils';
import { extraGoalsPageQuery } from '#/screens/extra-goals';
import GoalDetailsDrawer from '#/screens/extra-goals/goal-details';
import { triggerNotification } from '#/services/notifications';
import { Cell, If, onSetup } from 'retend';
import { DayProgress, GoalsCompletedBadge } from './day-progress';
import { GoalDetailsButtons } from './goal-details-buttons';
import GoalForfeitDrawer from './goal-forfeit';
import { GoalsCompletedDrawer, goalsCompletedQuery } from './goals-completed';
import classes from './home-view.module.css';
import { todaysGoalQuery } from './queries';
import { TodaysGoals } from './todays-goals';

export { todaysGoalQuery };

const renderButtons = (goal: GoalPropsSerialized) => (
  <GoalDetailsButtons goal={goal} />
);

export default function HomeView() {
  const appState = useAppState();
  const { goalsCompleted, timeOfDay } = appState;
  const query = useQuery();
  const extraGoalsScreenIsOpen = query.has(extraGoalsPageQuery);
  // The extra goals view hides the navigation bar, so the button (its close
  // button then) drops to the bottom, clear of the suggestions.
  const fabAvoidsNavbar = Cell.derived(() => !extraGoalsScreenIsOpen.get());
  let celebration: ReturnType<typeof setTimeout> | undefined;

  const celebrate = (completed: boolean) => {
    if (!completed) return;
    vibrate([100, 75, 50, 75, 100]);
    triggerNotification(appState, {
      title: 'Excellent! 😍',
      body: 'You have completed all your goals for today.',
    });
    clearTimeout(celebration);
    celebration = setTimeout(() => {
      // A goal may have been unchecked in the meantime.
      if (goalsCompleted.get()) query.add(goalsCompletedQuery);
    }, 400);
  };

  const toggleExtraGoalScreen = () => {
    if (extraGoalsScreenIsOpen.get()) query.remove(extraGoalsPageQuery);
    else query.add(extraGoalsPageQuery);
  };

  // Whichever way the last goal gets completed (checkbox, drawer).
  goalsCompleted.listen(celebrate);
  onSetup(() => () => clearTimeout(celebration));

  return (
    <div
      id="homeView"
      data-goals-completed={goalsCompleted}
      data-extra-goals-screen-is-open={extraGoalsScreenIsOpen}
      class={classes.container}
    >
      {/* Covered by the extra goals view while it is open; the add button
          stays reachable because it closes that view. */}
      <div inert={extraGoalsScreenIsOpen} class={classes.coverable}>
        <TimeBasedIcon data-time-of-day={timeOfDay} class={classes.timeIcon} />
        <TimeBasedGreeting class={classes.timeGreeting} />
        <DayProgress />
        {If(goalsCompleted, GoalsCompletedBadge)}
        <TodaysGoals />
      </div>
      <FloatingActionButton
        block="end"
        inline="end"
        title="Add a goal"
        avoidNavbar={fabAvoidsNavbar}
        data-open={extraGoalsScreenIsOpen}
        class={classes.addGoalButton}
        onClick={toggleExtraGoalScreen}
      >
        <AddIcon class={classes.addIcon} />
      </FloatingActionButton>
      <GoalsCompletedDrawer />
      <GoalDetailsDrawer
        queryKey={todaysGoalQuery}
        shrinkTarget="homeView"
        buttons={renderButtons}
      />
      <GoalForfeitDrawer detailsQuery={todaysGoalQuery} />
    </div>
  );
}
