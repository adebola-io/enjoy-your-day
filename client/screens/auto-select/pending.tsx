import { BackButton } from '#/components/back-button';
import { Button } from '#/components/button';
import { Loader } from '#/components/loader';
import { finalTexts, headings } from '#/data/headings';
import { Cell } from 'retend';
import classes from './auto-select.module.css';

/** Shown while recommendations load; the heading changes as time passes. */
export function Pending() {
  const headingIndex = Cell.source(0);
  const headingSet = [
    ...headings[Math.floor(Math.random() * headings.length)],
    ...finalTexts,
  ];
  const heading = Cell.derived(() => {
    return headingSet[Math.min(headingIndex.get(), headingSet.length - 1)];
  });
  const changeHeading = () => headingIndex.set(headingIndex.get() + 1);

  return (
    <div class={classes.pendingContainer}>
      <BackButton class={classes.backButton} />
      <Loader class={classes.autoSelectionLoader} />
      <h2 class={classes.heading} onAnimationIteration={changeHeading}>
        {heading}
      </h2>
    </div>
  );
}

interface RecommendationErrorProps {
  message: Cell<string>;
  onRetry: () => void;
}

/** Shown when recommendations could not be loaded. */
export function RecommendationError(props: RecommendationErrorProps) {
  const { message, onRetry } = props;
  return (
    <div class={classes.pendingContainer}>
      <BackButton class={classes.backButton} />
      <h2 class={classes.heading}>Something went wrong.</h2>
      <p>{message}</p>
      <Button variant="secondary" rounded onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
