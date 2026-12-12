import { BackButton } from '#/components/back-button';
import { Button } from '#/components/button';
import { GoalCard } from '#/components/goal-card';
import { DoubleCheckIcon } from '#/components/icons/double-check';
import { PencilIcon } from '#/components/icons/pencil';
import { InlinedIcon } from '#/components/inlined-icon';
import { StackLayerView } from '#/components/stack-layer-view';
import type { GoalPropsSerialized } from '#/data/entities';
import { useQuery } from '#/library/route-query';
import { initScrollTimeline } from '#/library/utils';
import { CSS_VARS } from '#/styles/variables';
import { Cell, For, If, onConnected } from 'retend';
import { useMatchMedia } from 'retend-utils/hooks';
import { CardNavigation } from './card-navigation';
import classes from './goal-cards-layer.module.css';

interface GoalCardsLayerProps {
  goals: Cell<GoalPropsSerialized[]>;
}

const confirmDrawerHref = '/home?auto-select&cards-view&confirm';
const editStageHref = '/home?auto-select&cards-view&stage=edit';

export default function GoalCardsLayer(props: GoalCardsLayerProps) {
  const { goals } = props;
  const query = useQuery();
  const isOpen = query.has('cards-view');

  return (
    <StackLayerView
      open={isOpen}
      class={classes.container}
      content={() => <GoalCards goals={goals} />}
    />
  );
}

/** The scroll position one card forwards or back, kept in range. */
function nextCardFrom(ul: HTMLElement, direction: 1 | -1) {
  const step = ul.querySelector('li')?.offsetWidth ?? innerWidth / 2;
  const left = ul.scrollLeft + direction * step;
  return Math.min(Math.max(left, 0), ul.scrollWidth);
}

function GoalCards(props: GoalCardsLayerProps) {
  const { goals } = props;
  const ulRef = Cell.source<HTMLUListElement | null>(null);
  const isLandscape = useMatchMedia('(orientation: landscape)');
  const ulStyles = { '--total': Cell.derived(() => goals.get().length) };
  const hasGoals = Cell.derived(() => goals.get().length > 0);

  const scrollBy = (direction: 1 | -1) => {
    const ul = ulRef.peek();
    if (!ul) return;
    ul.scrollTo({ left: nextCardFrom(ul, direction), behavior: 'smooth' });
  };
  const goForward = () => scrollBy(1);
  const goBack = () => scrollBy(-1);

  const NavigationButtons = () => (
    <CardNavigation onBack={goBack} onForward={goForward} />
  );

  onConnected(ulRef, (ul) => {
    ul.scrollTop = ul.scrollHeight;
    return initScrollTimeline(ul) ?? undefined;
  });

  return (
    <>
      <BackButton class={classes.backButton} />
      <ul
        ref={ulRef}
        id="goalCardsView"
        tabIndex={0}
        aria-label="Recommended goals"
        class={classes.goalCards}
        style={ulStyles}
      >
        {For(
          goals,
          (goal, index) => (
            <GoalCard goal={goal} index={index} />
          ),
          {
            key: 'uuid',
          }
        )}
      </ul>
      {If(isLandscape, NavigationButtons)}
      <div class={classes.buttonRow}>
        {If(hasGoals, () => (
          <Button
            href={confirmDrawerHref}
            rounded
            vibrate
            class={[classes.btn, classes.perfectBtn]}
          >
            <InlinedIcon
              Icon={DoubleCheckIcon}
              title="Submit Goals"
              color={CSS_VARS['--space-cadet-500']}
              class={classes.btnIcon}
            />
            Perfect
          </Button>
        ))}
        <Button
          href={editStageHref}
          rounded
          vibrate
          class={[classes.btn, classes.editBtn]}
        >
          <InlinedIcon
            Icon={PencilIcon}
            title="Edit Goals"
            color={CSS_VARS['--space-cadet-500']}
            class={classes.btnIcon}
          />
          Edit
        </Button>
      </div>
    </>
  );
}
