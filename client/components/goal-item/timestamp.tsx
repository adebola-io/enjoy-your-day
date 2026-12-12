import { parseLocalDateTime } from '#/library/time';
import classes from './goal-item.module.css';

interface GoalTimeStampProps {
  stamp: string;
}

/** The time a goal was completed, after its title. */
export function GoalTimeStamp(props: GoalTimeStampProps) {
  const { stamp } = props;
  const time = parseLocalDateTime(stamp)?.toLocaleString(
    navigator.languages[0],
    { hour: '2-digit', minute: '2-digit' }
  );
  if (!time) return null;
  return (
    <>
      {' '}
      • <time class={classes.timeStamp}>{time}</time>
    </>
  );
}
