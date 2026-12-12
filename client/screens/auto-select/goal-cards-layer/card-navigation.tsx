import CaretRightIcon from '#/components/icons/caret-right';
import classes from './goal-cards-layer.module.css';

interface CardNavigationProps {
  onBack: () => void;
  onForward: () => void;
}

/** Previous and next arrows for the cards in landscape. */
export function CardNavigation(props: CardNavigationProps) {
  const { onBack, onForward } = props;
  return (
    <>
      <button
        type="button"
        title="Previous goal"
        class={classes.previousButton}
        onClick={onBack}
      >
        <CaretRightIcon class={classes.previousButtonIcon} />
      </button>
      <button
        type="button"
        title="Next goal"
        class={classes.nextButton}
        onClick={onForward}
      >
        <CaretRightIcon class={classes.nextButtonIcon} />
      </button>
    </>
  );
}
