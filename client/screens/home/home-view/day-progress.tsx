import { TrophyIcon } from '#/components/icons/trophy';
import { ProgressBar } from '#/components/progress-bar';
import { useAppState } from '#/data/app-state';
import { createEncouragement } from '#/data/encouragement';
import { Cell } from 'retend';
import { Link } from 'retend/router';
import { goalsCompletedQuery } from './goals-completed';
import classes from './home-view.module.css';

/** The encouragement line and the day's progress bar. */
export function DayProgress() {
  const appState = useAppState();
  const { dailyGoals, numberOfScheduledGoals, timeOfDay } = appState;
  const encouragement = createEncouragement(appState);
  const percentage = Cell.derived(() => {
    const total = dailyGoals.get().length;
    if (total === 0) return 0;
    return ((total - numberOfScheduledGoals.get()) / total) * 100;
  });
  const progressColor = Cell.derived(() => {
    const percent = percentage.get();
    if (timeOfDay.get() === 'evening' && percent < 60) return '#9f2f2f';
    if (percent > 90) return '#2c612c';
    if (percent > 80) return 'var(--fern-green-600)';
    if (percent > 60) return '#0e473f';
    return 'light-dark(var(--space-cadet-500), var(--space-cadet-300))';
  });

  return (
    <div class={classes.stickyArea}>
      <p class={classes.encouragement}>{encouragement}</p>
      <ProgressBar
        percent={percentage}
        color={progressColor}
        class={classes.progressBar}
      />
    </div>
  );
}

/** Shown once every goal of the day is completed. */
export function GoalsCompletedBadge() {
  return (
    <Link
      href={`/home?${goalsCompletedQuery}`}
      class={classes.goalsCompletedBadge}
    >
      <TrophyIcon class={classes.trophyIcon} />
      Goals completed!
    </Link>
  );
}
