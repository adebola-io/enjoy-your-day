import { BottomDrawer } from '#/components/bottom-drawer';
import { ConfettiIcon } from '#/components/icons/confetti';
import { useQuery } from '#/library/route-query';
import { CSS_VARS } from '#/styles/variables';
import confetti from 'canvas-confetti';
import classes from './goals-completed.module.css';

export const goalsCompletedQuery = 'goals-completed';

export function GoalsCompletedDrawer() {
  const query = useQuery();
  const isOpen = query.has(goalsCompletedQuery);
  const goBackHome = () => query.remove(goalsCompletedQuery);

  isOpen.listen((open) => {
    if (!open) return;
    confetti({
      particleCount: 100,
      gravity: 0.8,
      spread: 100,
      origin: { y: 0.6 },
      disableForReducedMotion: true,
      colors: [CSS_VARS['--space-cadet-500'], CSS_VARS['--space-cadet-200']],
    });
  });

  return (
    <BottomDrawer
      open={isOpen}
      shrinkTarget="homeView"
      data-stagger-children={isOpen}
      class={classes.container}
      onClose={goBackHome}
    >
      <ConfettiIcon class={classes.icon} />
      <h2 class={classes.heading}>Congratulations!</h2>
      <p class={classes.text}>
        Well done! You completed all your goals. I hope you had an interesting
        day.
      </p>
    </BottomDrawer>
  );
}
