import { useAppState } from '#/data/app-state';
import { Loader } from '#/components/loader';
import { ONBOARDING_LOADING_DELAY } from '#/data/constants';
import { completeOnboarding } from '#/data/daily';

import { setMetaTheme, wait } from '#/library/utils';
import { CSS_VARS } from '#/styles/variables';
import { onSetup } from 'retend';
import { useRouter } from 'retend/router';
import classes from './loading.module.css';

export default function Loading() {
  const appState = useAppState();
  const { appLoadingState, selectedCategories, username } = appState;
  const router = useRouter();
  let finishing = false;

  const finish = async () => {
    // The end of the fade and the safety timeout can both get here.
    if (finishing) return;
    finishing = true;
    try {
      await completeOnboarding(appState);
    } catch (error) {
      // The app works without the user record; insights fall back to today
      // as the start date. Not finishing would trap the user here.
      console.error('Could not record the user.', error);
      appLoadingState.set('done');
    }
    await wait(ONBOARDING_LOADING_DELAY);
    router.useViewTransitions = false;
    try {
      await router.replace('/home');
    } finally {
      router.useViewTransitions = true;
    }
  };

  const handleAnimationStart = (event: AnimationEvent) => {
    document.body.style.backgroundColor = 'Canvas';
    if (event.animationName.includes('fade-to-white')) {
      setMetaTheme('#ffffff');
    } else if (event.animationName.includes('fade-to-finn')) {
      setMetaTheme(CSS_VARS['--finn-900']);
    } else if (event.animationName.includes('fade-to-fern')) {
      setMetaTheme(CSS_VARS['--fern-green-800']);
    }
  };

  const handleAnimationEnd = (event: AnimationEvent) => {
    if (event.animationName.includes('fade-to-white')) void finish();
  };

  onSetup(() => {
    if (!username.get().trim() || selectedCategories.get().length < 3) {
      router.replace('/onboarding/enter-name');
      return;
    }
    // Animations do not run in background tabs or with reduced motion.
    const timeout = setTimeout(() => void finish(), 8000);
    return () => clearTimeout(timeout);
  });

  return (
    <div
      class={classes.onboardingViewFinalLoaderContainer}
      onAnimationStart--self={handleAnimationStart}
      onAnimationEnd--self={handleAnimationEnd}
    >
      <Loader class={classes.onboardingViewFinalLoader} />
    </div>
  );
}
