import { useAppState } from '#/data/app-state';
import { Button } from '#/components/button';
import { CategoryCard } from '#/components/category-card';
import { categories } from '#/data/categories';

import { elementAnimationsFinished } from '#/library/utils';
import { Cell, For, onSetup } from 'retend';
import { useRouter } from 'retend/router';
import classes from './select-categories.module.css';

export default function SelectCategories() {
  const { selectedCategories, username } = useAppState();
  const router = useRouter();
  const formRef = Cell.source<HTMLFormElement | null>(null);
  const isLeaving = Cell.source(false);
  const continueButtonIsDisabled = Cell.derived(() => {
    return selectedCategories.get().length < 3 || isLeaving.get();
  });

  const goToInvolvement = async () => {
    const form = formRef.peek();
    if (!form || isLeaving.get()) return;
    isLeaving.set(true);
    form.style.opacity = '0';
    await elementAnimationsFinished(form);
    await router.navigate('/onboarding/involvement');
    // Still here (the navigation was blocked): show the form again.
    if (form.isConnected) {
      form.style.opacity = '';
      isLeaving.set(false);
    }
  };

  onSetup(() => {
    if (!username.get().trim()) router.replace('/onboarding/enter-name');
  });

  return (
    <form
      ref={formRef}
      class={classes.categoryForm}
      onSubmit--prevent={goToInvolvement}
    >
      <h1 class={classes.categoryFormHeading}>What are you interested in?</h1>
      <p class={classes.categoryFormSubHeading}>
        Pick <i>at least 3</i> categories for the goals you want. Let's keep
        going!
      </p>
      <div class={classes.categoryListContainer}>
        <div class={classes.categoryList}>
          {For(categories, (category, index) => (
            <CategoryCard category={category} index={index} />
          ))}
        </div>
      </div>
      <Button
        type="submit"
        disabled={continueButtonIsDisabled}
        vibrate
        class={classes.categorySubmitButton}
      >
        Continue
      </Button>
    </form>
  );
}
