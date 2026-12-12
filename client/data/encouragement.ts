import { Cell } from 'retend';
import type { AppState } from './state';

const completionMessages = [
  'Your goals are done! Take a moment: sit back, relax and enjoy your achievements.',
  'You did it! All your goals are completed. Congratulations!',
  'You have no goals left for today. Enjoy your free time!',
];

/** Picks the same message for the whole day, so it does not flicker. */
function messageForDay(day: string) {
  let hash = 0;
  for (const char of day) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return completionMessages[Math.abs(hash) % completionMessages.length];
}

/** A line of encouragement that follows the day's progress. */
export function createEncouragement(state: AppState) {
  const {
    completedGoals,
    dailyGoals,
    forfeitedGoals,
    goalsCompleted,
    liveDate,
    numberOfScheduledGoals,
    timeOfDay,
    todayStr,
  } = state;
  return Cell.derived(() => {
    const count = numberOfScheduledGoals.get();
    const totalGoals = dailyGoals.get().length;
    const forfeitedCount = forfeitedGoals.get();
    const completedCount = completedGoals.get();

    const goalsPhrase = count === 1 ? `${count} goal` : `${count} goals`;

    const hours = liveDate.get().getHours();
    if (hours >= 20 && count > 4) {
      return `It's getting late, but its not over yet. You have ${goalsPhrase} left. I believe in you!`;
    }

    if (count <= 4 && count && count <= totalGoals - 3) {
      return `Almost there! You have just ${goalsPhrase} left for today. Stay motivated, you can do it!`;
    }

    if (count >= 15 && timeOfDay.get() === 'morning') {
      return `There is a lot to do today! Keep pushing forward and you'll reach your goals.`;
    }

    if (goalsCompleted.get()) {
      return messageForDay(todayStr.get());
    }

    if (count === 0 && forfeitedCount > 0) {
      const phrase =
        forfeitedCount === 1
          ? `${forfeitedCount} goal`
          : `${forfeitedCount} goals`;

      if (completedCount === 0) {
        return `You forfeited all ${phrase} today 🙁. No worries, we'll get back on track tomorrow!`;
      }
      return `You forfeited ${phrase} and completed the rest. Tomorrow is another day!`;
    }

    if (timeOfDay.get() === 'morning') {
      if (count <= Math.round(totalGoals / 3)) {
        return `Damn, the day just started but you are quick with it! Don't relent, just ${goalsPhrase} left!`;
      }

      return `The day looks promising! You have ${goalsPhrase} left. Stay focused and keep pushing forward.`;
    }

    if (timeOfDay.get() === 'afternoon') {
      return `How's it going? You have ${goalsPhrase} left. Every step brings you closer to a joyous day. Good luck!`;
    }

    if (timeOfDay.get() === 'evening') {
      return `The day is almost over, but you still have some work to do. ${goalsPhrase} left!`;
    }

    return 'Good day!';
  });
}
