import { CategoryCard } from '#/components/category-card';
import { useAppState } from '#/data/app-state';
import { categories } from '#/data/categories';
import { useQuery } from '#/library/route-query';
import { Cell, For, If } from 'retend';
import classes from './profile-drawer.module.css';
import { InvolvementLevels, SelectedCategory } from './profile-parts';

/** The current involvement level, which opens the level picker. */
export function InvolvementSection() {
  const { involvementLevelIcon, involvementLevelStr } = useAppState();
  const query = useQuery();
  const involvementIsFocused = query.has('focus', 'involvement-level');

  const handleInvolvementClick = () => query.add('focus', 'involvement-level');
  const handleInvolvementBlur = () => {
    if (involvementIsFocused.get()) query.remove('focus');
  };

  return (
    <>
      <button
        type="button"
        class={classes.involvementLevel}
        onClick={handleInvolvementClick}
      >
        {If(involvementLevelIcon, (LevelIcon) => (
          <LevelIcon class={classes.involvementLevelIcon} />
        ))}
        <span class={classes.involvementLevelText}>{involvementLevelStr}</span>
      </button>
      <InvolvementLevels onBlur={handleInvolvementBlur} />
    </>
  );
}

/** The first few chosen categories, which open the full category list. */
export function CategoriesSection() {
  const { selectedCategories } = useAppState();
  const query = useQuery();
  const selectedCategoriesSnippet = Cell.derived(() => {
    return selectedCategories.get().slice(0, 3);
  });
  const selectedCategoriesRestCount = Cell.derived(() => {
    return Math.max(0, selectedCategories.get().length - 3);
  });

  const handleCategoriesClick = () => query.add('focus', 'categories');

  return (
    <>
      <div class={classes.categoryList}>
        {For(categories, (category, index) => (
          <CategoryCard category={category} index={index} />
        ))}
      </div>
      <button
        type="button"
        class={classes.selectedCategoriesListContainer}
        onClick={handleCategoriesClick}
      >
        <ul class={classes.selectedCategoriesList}>
          {For(selectedCategoriesSnippet, (name) => (
            <SelectedCategory categoryName={name} />
          ))}
          {If(selectedCategoriesRestCount, (count) => (
            <li class={classes.restIndicator}>+{count}</li>
          ))}
        </ul>
      </button>
    </>
  );
}
