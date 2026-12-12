import { GoalItem } from '#/components/goal-item';
import { EmptyIcon } from '#/components/icons/empty';
import SettingsIcon from '#/components/icons/settings';
import { ProgressBar } from '#/components/progress-bar';
import type { HistoryChartItem } from '#/services/database/types';
import { CSS_VARS } from '#/styles/variables';
import { Cell, For, If } from 'retend';
import classes from './history.module.css';

interface DayDetailsProps {
  picked: Cell<HistoryChartItem>;
}

function joinNames(names: string[]) {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

export function SelectedDayDetails(props: DayDetailsProps) {
  const { picked } = props;
  const total = Cell.derived(() => picked.get().total);
  const completed = Cell.derived(() => picked.get().completed);
  const unfinished = Cell.derived(() => picked.get().unfinished);
  const completedCount = Cell.derived(() => completed.get().length);
  const hasCompleted = Cell.derived(() => completedCount.get() > 0);
  const hasUnfinished = Cell.derived(() => unfinished.get().length > 0);
  const categoryProfile = Cell.derived(() =>
    joinNames(picked.get().categories)
  );

  const percent = Cell.derived(() => {
    const { total: dayTotal, completed: done } = picked.get();
    return dayTotal === 0 ? 0 : (done.length / dayTotal) * 100;
  });

  const color = Cell.derived(() => {
    const value = percent.get();
    if (value <= 30) return '#ff0000';
    if (value <= 60) return CSS_VARS['--space-cadet-500'];
    if (value <= 90) return '#75700d';
    return '#056e05';
  });

  return (
    <div class={classes.selectedItem}>
      <span class={classes.remark}>
        You completed {completedCount} out of {total} goals relating to{' '}
        {categoryProfile}.
      </span>
      <ProgressBar percent={percent} color={color} class={classes.percent} />
      {If(hasCompleted, () => (
        <>
          <h3 class={classes.goalsHeading}>Completed Goals</h3>
          <ul class={classes.goalsList}>
            {For(completed, (state) => (
              <GoalItem
                goal={state.goal}
                cancelable={false}
                timeStamp={state.updatedAt}
              />
            ))}
          </ul>
        </>
      ))}
      {If(hasUnfinished, () => (
        <>
          <h3 class={[classes.goalsHeading, classes.unfinishedGoalsHeading]}>
            Unfinished Goals
          </h3>
          <ul class={[classes.goalsList, classes.unfinishedGoalsList]}>
            {For(unfinished, (state) => (
              <GoalItem
                goal={state.goal}
                cancelable={false}
                timeStamp={state.updatedAt}
              />
            ))}
          </ul>
        </>
      ))}
    </div>
  );
}

export interface DayNoteProps {
  /** `empty`: nothing was recorded. `computing`: the day is not over. */
  kind: 'empty' | 'computing';
}

export function DayNote(props: DayNoteProps) {
  const { kind } = props;
  const icon =
    kind === 'empty' ? (
      <EmptyIcon class={classes.emptyIcon} />
    ) : (
      <SettingsIcon class={classes.settingsIcon} />
    );
  const text =
    kind === 'empty'
      ? 'No data available for this day.'
      : 'Computing. Check back later.';

  return (
    <div class={classes.fadedText}>
      {icon}
      <span class={classes.fadedTextContent}>{text}</span>
    </div>
  );
}
