import { useAppState } from '#/data/app-state';
import { BottomDrawer } from '#/components/bottom-drawer';
import { Button } from '#/components/button';
import ProfileIcon from '#/components/icons/profile';
import { Input } from '#/components/input';
import { MAX_USERNAME_LENGTH } from '#/data/constants';

import { useQuery } from '#/library/route-query';
import { Cell, onSetup } from 'retend';
import { CategoriesSection, InvolvementSection } from './profile-sections';
import classes from './profile-drawer.module.css';

export default function ProfileDrawer() {
  const { selectedCategories, username } = useAppState();
  const query = useQuery();
  const usernameIsFocused = query.has('focus', 'username');
  const involvementIsFocused = query.has('focus', 'involvement-level');
  const categoriesFocused = query.has('focus', 'categories');
  const usernameInput = Cell.source<HTMLInputElement | null>(null);
  const isOpen = query.has('level-one', 'profile');
  // Editing the name, the level or the categories.
  const focused = query.has('focus');
  const buttonText = Cell.derived(() => (focused.get() ? 'Save' : 'Close'));
  const buttonDisabled = Cell.derived(
    () => selectedCategories.get().length < 3
  );
  let usernameBeforeEditing = username.peek();

  const handleDrawerClose = () => query.remove('level-one', 'focus');

  const handleUsernameFocus = () => {
    usernameBeforeEditing = username.get();
    query.add('focus', 'username');
  };

  const saveUsername = async () => {
    const name = username.get().trim();
    // An empty name is not allowed; the previous one comes back.
    username.set(name || usernameBeforeEditing);
    if (usernameIsFocused.get()) await query.remove('focus');
  };

  const handleUsernameBlur = (event: FocusEvent) => {
    if (event.relatedTarget instanceof HTMLButtonElement) return;
    void saveUsername();
  };

  const handleSubmit = async () => {
    if (usernameIsFocused.get()) {
      usernameInput.peek()?.blur();
      await saveUsername();
      return;
    }
    if (focused.get()) {
      await query.remove('focus');
      return;
    }
    await handleDrawerClose();
  };

  focused.listen((isFocused) => {
    document.body.toggleAttribute('data-drawer-inner-focus', isFocused);
  });
  onSetup(() => () => {
    document.body.removeAttribute('data-drawer-inner-focus');
  });

  return (
    <BottomDrawer
      open={isOpen}
      shrinkTarget="settingsView"
      data-username-focused={usernameIsFocused}
      data-involvement-level-focused={involvementIsFocused}
      data-categories-focused={categoriesFocused}
      class={classes.profileDrawer}
      onClose={handleDrawerClose}
    >
      <form class={classes.content} onSubmit--prevent={handleSubmit}>
        <div class={classes.profilePictureContainer}>
          <ProfileIcon class={classes.profilePicture} />
        </div>
        <Input
          ref={usernameInput}
          model={username}
          aria-label="Your name"
          maxlength={MAX_USERNAME_LENGTH}
          spellcheck="false"
          autoCorrect="off"
          class={classes.username}
          onFocus={handleUsernameFocus}
          onBlur={handleUsernameBlur}
        />
        <InvolvementSection />
        <CategoriesSection />
        <Button
          rounded
          vibrate
          variant="primary"
          type="submit"
          disabled={buttonDisabled}
          class={classes.closeButton}
        >
          {buttonText}
        </Button>
      </form>
    </BottomDrawer>
  );
}
