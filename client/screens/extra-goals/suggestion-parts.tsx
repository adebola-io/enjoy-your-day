import { Button } from '#/components/button';
import { Icon } from '#/components/icon';
import type { GoalPropsSerialized } from '#/data/entities';
import { useQuery } from '#/library/route-query';
import type { ListTemplateProps } from 'retend-utils/components';
import classes from './extra-goals.module.css';
import { previewGoalQuery } from './queries';

/** One search result; tapping it previews the goal. */
export function SuggestionItem(props: ListTemplateProps<GoalPropsSerialized>) {
  const { item: option } = props;
  const query = useQuery();

  const openGoalCard = () => query.add(previewGoalQuery, option.uuid);

  return (
    <div class={classes.autoCompleteItem}>
      <button
        type="button"
        class={classes.autoCompleteItemButton}
        onClick={openGoalCard}
      >
        <div class={classes.autoCompleteItemIconContainer}>
          <Icon name={option.icon} class={classes.autoCompleteItemIcon} />
        </div>
        <span title={option.instruction} class={classes.autoCompleteItemText}>
          {option.instruction.toLowerCase()}
        </span>
      </button>
    </div>
  );
}

interface PreviewButtonsProps {
  goal: GoalPropsSerialized;
  onAdd: (goal: GoalPropsSerialized) => void;
}

/** Close and Add, in the drawer that previews a suggestion. */
export function PreviewButtons(props: PreviewButtonsProps) {
  const { goal, onAdd } = props;
  const query = useQuery();

  const closePreview = () => query.remove(previewGoalQuery);
  const handleAdd = () => onAdd(goal);

  return (
    <>
      <Button
        rounded
        variant="outlined"
        class={classes.closeBtn}
        onClick={closePreview}
      >
        Close
      </Button>
      <Button rounded class={classes.addBtn} onClick={handleAdd}>
        Add
      </Button>
    </>
  );
}
