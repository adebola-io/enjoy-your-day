import { Container } from '#/components/container';
import { GoalOption } from '#/components/goal-option';
import { AddIcon } from '#/components/icons/add';
import { SearchInput } from '#/components/search-input';
import { useAppState } from '#/data/app-state';
import type { GoalPropsSerialized } from '#/data/entities';
import { useQuery } from '#/library/route-query';
import {
  getAutoCompleteSuggestions,
  getExampleGoalInstruction,
} from '#/services/database';
import { Cell, If, onSetup } from 'retend';
import classes from './auto-select-edit-layer.module.css';

interface GoalSearchProps {
  goals: Cell<GoalPropsSerialized[]>;
  onAddGoal: (goal: GoalPropsSerialized) => void;
}

const goalKey = (goal: GoalPropsSerialized) => goal.uuid;

/** "Add a goal", which opens into a search over the goal catalogue. */
export function GoalSearch(props: GoalSearchProps) {
  const { goals, onAddGoal } = props;
  const { selectedCategories } = useAppState();
  const query = useQuery();
  const searchIsOpen = query.has('search');
  const placeholder = Cell.source('');
  const goalUuids = Cell.derived(() => goals.get().map((g) => g.uuid));
  let placeholderRequest = 0;

  const openSearch = () => {
    if (!searchIsOpen.get()) query.add('search');
  };

  const closeSearch = () => query.remove('search');

  const updatePlaceholder = async () => {
    const current = ++placeholderRequest;
    try {
      const example = await getExampleGoalInstruction(
        goalUuids.peek(),
        selectedCategories.peek()
      );
      if (current === placeholderRequest && example) {
        placeholder.set(`e.g. ${example}`);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const autoComplete = (text: string) => {
    return getAutoCompleteSuggestions(text, goalUuids.peek());
  };

  const addGoal = async (goal: GoalPropsSerialized) => {
    onAddGoal(goal);
    await closeSearch();
    void updatePlaceholder();
  };

  const ContainerButtonContent = () => (
    <div class={classes.containerButtonContent}>
      <AddIcon class={classes.buttonAndSearchContainerIcon} />
      Add a goal
    </div>
  );

  const SearchInputContent = () => (
    <SearchInput
      containerClasses={classes.searchInputContainer}
      autoCompleteClasses={classes.autoComplete}
      placeholder={placeholder}
      autoCompleteGetter={autoComplete}
      focused
      itemKey={goalKey}
      class={classes.searchForm}
      AutoCompleteTemplate={({ item, onSelect }) => (
        <GoalOption goal={item} onSelect={onSelect} />
      )}
      onAutoCompleteSelect={addGoal}
      onSubmit--prevent={closeSearch}
      onDismiss={closeSearch}
    />
  );

  onSetup(() => {
    void updatePlaceholder();
  });

  return (
    <Container class={classes.buttonAndSearchContainer} onClick={openSearch}>
      {If(searchIsOpen, {
        true: SearchInputContent,
        false: ContainerButtonContent,
      })}
    </Container>
  );
}
