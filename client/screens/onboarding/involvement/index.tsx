import { useAppState } from '#/data/app-state';
import { BackButton } from '#/components/back-button';
import { Button } from '#/components/button';
import BullseyeIcon from '#/components/icons/bullseye';
import CompassIcon from '#/components/icons/compass';
import MountainIcon from '#/components/icons/mountain';
import { InvolvementLevel } from '#/components/involvement-level';

import { onSetup } from 'retend';
import { useRouter } from 'retend/router';
import classes from './involvement.module.css';

export default function Involvement() {
  const { involvementLevel, selectedCategories, username } = useAppState();
  const router = useRouter();

  const handleInvolvementSelection = () => {
    if (involvementLevel.get() < 1) return;
    router.replace('/onboarding/loading');
  };

  onSetup(() => {
    if (!username.get().trim()) router.replace('/onboarding/enter-name');
    else if (selectedCategories.get().length < 3) {
      router.replace('/onboarding/select-categories');
    }
  });

  return (
    <>
      <form
        class={classes.container}
        onSubmit--prevent={handleInvolvementSelection}
      >
        <h1 class={classes.heading}>How involved should your goals be?</h1>
        <p class={classes.subHeading}>
          You can select a preferred level of difficulty for your goals.
        </p>
        <fieldset class={classes.inputs}>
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
        <Button type="submit" vibrate class={classes.submitBtn}>
          Continue
        </Button>
      </form>
      <BackButton class={classes.backButton} />
    </>
  );
}
