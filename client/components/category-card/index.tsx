import { useAppState } from '#/data/app-state';
import { InlinedIcon } from '#/components/inlined-icon';
import type { Category } from '#/data/categories';

import { vibrate } from '#/library/utils';
import { Cell } from 'retend';
import classes from './category-card.module.css';

export interface CategoryCardProps {
  category: Category;
  index: Cell<number>;
}

export function CategoryCard(props: CategoryCardProps) {
  const { category, index } = props;
  const { isDark, selectedCategories } = useAppState();
  const isSelected = Cell.derived(() => {
    return selectedCategories.get().includes(category.name);
  });
  const darkModeClass = Cell.derived(() => (isDark.get() ? classes.dark : ''));
  const categoryStyles = {
    '--category-color': category.theme,
    animationDelay: Cell.derived(() => `${index.get() * 0.02 + 0.1}s`),
  };

  const selectCategory = function (this: HTMLInputElement) {
    vibrate();
    const current = selectedCategories.get();
    const others = current.filter((name) => name !== category.name);
    selectedCategories.set(this.checked ? [...others, category.name] : others);
  };

  return (
    <label
      data-is-selected={isSelected}
      class={[classes.category, darkModeClass]}
      style={categoryStyles}
    >
      <input type="checkbox" checked={isSelected} onChange={selectCategory} />
      <InlinedIcon
        Icon={category.icon}
        title="Illustrative Icon"
        color="white"
        class={classes.categoryIcon}
      />
      {category.name}
    </label>
  );
}
