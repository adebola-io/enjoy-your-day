import { useAppState } from '#/data/app-state';
import { Button } from '#/components/button';
import { Input } from '#/components/input';
import { Logo } from '#/components/logo';
import { MAX_USERNAME_LENGTH } from '#/data/constants';

import { useRouter } from 'retend/router';
import classes from './onboarding.module.css';

export default function EnterName() {
  const { username } = useAppState();
  const router = useRouter();

  const handleNameSubmit = () => {
    const name = username.get().trim();
    // `required` lets whitespace-only names through.
    if (!name) return;
    username.set(name);
    router.navigate('/onboarding/select-categories');
  };

  return (
    <form
      id="nameForm"
      class={classes.nameForm}
      onSubmit--prevent={handleNameSubmit}
    >
      <Logo class={classes.nameFormLogo} />
      <h2 id="nameFormHeading" class={classes.nameFormHeading}>
        What's your name?
      </h2>
      <p class={classes.nameFormSubHeading}>
        What should I call you to make this more personal?
      </p>
      <Input
        aria-labelledby="nameFormHeading"
        required
        maxlength={MAX_USERNAME_LENGTH}
        model={username}
        class={classes.nameFormInput}
      />
      <Button type="submit" vibrate class={classes.nameSubmitButton}>
        Continue
      </Button>
    </form>
  );
}
