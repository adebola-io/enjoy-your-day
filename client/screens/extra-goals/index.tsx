import { useAppState } from '#/data/app-state';
import { ImmersiveView } from '#/components/immersive-view';
import { Input } from '#/components/input';
import { addGoalToToday } from '#/data/daily';
import type { GoalPropsSerialized } from '#/data/entities';

import { isSafari } from '#/library/app-environment';
import { useQuery } from '#/library/route-query';
import { wait } from '#/library/utils';
import {
  getAutoCompleteSuggestions,
  getExampleGoalInstruction,
} from '#/services/database';
import { Cell, onConnected } from 'retend';
import { FluidList } from 'retend-utils/components';
import classes from './extra-goals.module.css';
import GoalDetailsDrawer from './goal-details';

import { extraGoalsPageQuery, previewGoalQuery } from './queries';
import { PreviewButtons, SuggestionItem } from './suggestion-parts';

export { extraGoalsPageQuery, previewGoalQuery };

export default function ExtraGoalsView() {
  const query = useQuery();
  return (
    <ImmersiveView
      id="extraGoalsView"
      aria-label="Add a goal"
      open={query.has(extraGoalsPageQuery)}
      data-stagger-children
      class={classes.container}
      content={() => <ExtraGoalsViewContent />}
    />
  );
}

function ExtraGoalsViewContent() {
  const appState = useAppState();
  const { dailyGoals, selectedCategories } = appState;
  const query = useQuery();
  const inputRef = Cell.source<HTMLInputElement | null>(null);
  const searchQuery = Cell.source('');
  const exampleGoal = Cell.source('');
  const selectedGoalsUuids = Cell.derived(() => {
    return dailyGoals.get().map((g) => g.goal.uuid);
  });
  // Superseded searches are dropped, so slow answers for an older query
  // never replace the results for what is typed now.
  const autoCompleteOptions = Cell.derivedAsync(async (get) => {
    return getAutoCompleteSuggestions(
      get(searchQuery),
      get(selectedGoalsUuids),
      7
    );
  });
  let adding = false;

  const addGoal = async (goal: GoalPropsSerialized) => {
    if (adding) return;
    adding = true;
    try {
      await query.remove(previewGoalQuery, extraGoalsPageQuery);
      // Let the page close first, so the new goal animates into the list.
      await wait(200);
      addGoalToToday(appState, goal);
    } finally {
      adding = false;
    }
  };

  const handleInputBlur = async (event: FocusEvent) => {
    // Safari reports no relatedTarget for buttons, so typing keeps it open.
    if (isSafari() && searchQuery.get().length) return;
    if (event.relatedTarget instanceof HTMLButtonElement) return;
    if (event.relatedTarget instanceof HTMLLIElement) return;
    await query.remove(extraGoalsPageQuery);
  };

  const renderPreviewButtons = (goal: GoalPropsSerialized) => (
    <PreviewButtons goal={goal} onAdd={addGoal} />
  );

  onConnected(inputRef, (input) => {
    input.focus();
    let cancelled = false;
    getExampleGoalInstruction(
      selectedGoalsUuids.peek(),
      selectedCategories.peek()
    )
      .then((example) => {
        if (!cancelled && example) exampleGoal.set(`e.g. ${example}`);
      })
      .catch((error) => console.error(error));
    return () => {
      cancelled = true;
    };
  });

  return (
    <>
      <h2 class={classes.heading}>Add a new goal.</h2>
      <Input
        ref={inputRef}
        model={searchQuery}
        type="search"
        placeholder={exampleGoal}
        rounded
        class={classes.input}
        onBlur={handleInputBlur}
      />
      <div class={classes.suggestions}>
        <FluidList
          items={autoCompleteOptions}
          itemKey="uuid"
          itemWidth="100dvw"
          itemHeight="var(--suggestion-row-height)"
          speed="calc(var(--default-duration) * 2)"
          Template={SuggestionItem}
          class={classes.suggestionList}
        />
      </div>
      <GoalDetailsDrawer
        queryKey={previewGoalQuery}
        shrinkTarget="extraGoalsView"
        buttons={renderPreviewButtons}
      />
    </>
  );
}
