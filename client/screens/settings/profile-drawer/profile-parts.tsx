import BullseyeIcon from '#/components/icons/bullseye';
import CompassIcon from '#/components/icons/compass';
import MountainIcon from '#/components/icons/mountain';
import { InvolvementLevel } from '#/components/involvement-level';
import { categories } from '#/data/categories';
import classes from './profile-drawer.module.css';

interface SelectedCategoryProps {
  categoryName: string;
}

export function SelectedCategory(props: SelectedCategoryProps) {
  const { categoryName } = props;
  const category = categories.find((c) => c.name === categoryName);
  if (!category) return null;
  const CategoryIcon = category.icon;
  return (
    <li
      class={classes.selectedCategory}
      style={{ backgroundColor: category.theme }}
    >
      <CategoryIcon class={classes.selectedCategoryIcon} />
      <span class={classes.selectedCategoryName}>{categoryName}</span>
    </li>
  );
}

interface InvolvementLevelsProps {
  onBlur: () => void;
}

export function InvolvementLevels(props: InvolvementLevelsProps) {
  const { onBlur } = props;
  return (
    <fieldset class={classes.involvementLevelsFieldset} onClick--self={onBlur}>
      <InvolvementLevel
        Icon={CompassIcon}
        value={1}
        title="Explorer"
        description="Light, mundane and manageable goals."
        color="#a1d8ff"
      />
      <InvolvementLevel
        Icon={BullseyeIcon}
        value={2}
        title="Navigator"
        description="Focus to achieve results, balance effort and reward."
        color="#53f6eb"
      />
      <InvolvementLevel
        Icon={MountainIcon}
        value={3}
        title="Trailblazer"
        description="Looking for a challenge?"
        color="#ff8bdf"
      />
    </fieldset>
  );
}
