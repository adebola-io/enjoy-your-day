import { BackButton } from '#/components/back-button';
import { FloatingActionButton } from '#/components/floating-action-button';
import { GoalItem } from '#/components/goal-item';
import { DoubleCheckIcon } from '#/components/icons/double-check';
import { InlinedIcon } from '#/components/inlined-icon';
import { StackLayerView } from '#/components/stack-layer-view';
import type { GoalPropsSerialized } from '#/data/entities';

import { useQuery } from '#/library/route-query';
import { vibrate } from '#/library/utils';
import { Cell } from 'retend';
import { FluidList } from 'retend-utils/components';
import classes from './auto-select-edit-layer.module.css';
import { GoalSearch } from './goal-search';

export interface AutoSelectEditLayerProps {
  goals: Cell<GoalPropsSerialized[]>;
  onAddGoal: (goal: GoalPropsSerialized) => void;
  onRemoveGoal: (uuid: string) => void;
}

export default function AutoSelectEditLayer(props: AutoSelectEditLayerProps) {
  const query = useQuery();
  return (
    <StackLayerView
      open={query.has('stage', 'edit')}
      class={classes.viewLayer}
      content={() => <EditLayerContent {...props} />}
    />
  );
}

function EditLayerContent(props: AutoSelectEditLayerProps) {
  const { goals, onAddGoal, onRemoveGoal } = props;
  const query = useQuery();
  const searchIsOpen = query.has('search');
  const editIsOpen = query.has('stage', 'edit');
  const isEmpty = Cell.derived(() => goals.get().length === 0);
  const btnDisabled = Cell.derived(() => isEmpty.get() || searchIsOpen.get());

  const removeGoal = (uuid: string) => {
    vibrate();
    onRemoveGoal(uuid);
  };

  const handleSubmit = () => {
    vibrate();
    if (!isEmpty.get()) query.add('confirm');
  };

  return (
    <div
      id="autoSelectEdit"
      data-is-open={editIsOpen}
      data-no-goals-added={isEmpty}
      data-search-is-open={searchIsOpen}
      class={classes.container}
    >
      <BackButton class={classes.backButton} />
      <h1 class={classes.title}>Goals for Today</h1>
      <p class={classes.subtitle}>
        Shape a day that works best for you by adding goals and adjusting
        priorities.
      </p>
      <GoalSearch goals={goals} onAddGoal={onAddGoal} />
      <div class={classes.goalItemListContainer}>
        <FluidList
          inert={searchIsOpen}
          items={goals}
          itemWidth="100dvw"
          itemHeight="var(--goal-card-suggestive-size)"
          itemKey="uuid"
          speed="calc(var(--default-duration) * 2)"
          gap="5px"
          staggeredDelay="calc(var(--default-duration) * 0.25)"
          class={classes.goalItemList}
          Template={({ item, index }) => (
            <GoalItem
              containerClass={classes.goalItem}
              goal={item}
              index={index}
              onRemove={() => removeGoal(item.uuid)}
            />
          )}
        />
      </div>
      <FloatingActionButton
        avoidNavbar={false}
        block="end"
        inline="end"
        title="Submit goals"
        disabled={btnDisabled}
        class={classes.submitBtn}
        onClick={handleSubmit}
      >
        <InlinedIcon
          Icon={DoubleCheckIcon}
          title="Submit Goals"
          color="white"
          class={classes.submitBtnIcon}
        />
      </FloatingActionButton>
    </div>
  );
}
