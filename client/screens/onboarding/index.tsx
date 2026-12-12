import { BackButton } from '#/components/back-button';
import { setMetaTheme } from '#/library/utils';
import { CSS_VARS } from '#/styles/variables';
import { Cell, onConnected } from 'retend';
import { Outlet, useCurrentRoute } from 'retend/router';
import InstallPromptDrawer from './install-prompt-drawer';
import classes from './onboarding.module.css';

const stepClasses: Record<string, string> = {
  '/onboarding/enter-name': classes.enteringName,
  '/onboarding/select-categories': classes.selectingCategories,
  '/onboarding/involvement': classes.involvement,
};

export default function Onboarding() {
  const route = useCurrentRoute();
  const mainRef = Cell.source<HTMLElement | null>(null);
  const stepClass = Cell.derived(() => stepClasses[route.get().path] ?? '');

  onConnected(mainRef, () => {
    setMetaTheme(CSS_VARS['--space-cadet-500']);
  });

  return (
    <div
      ref={mainRef}
      id="onboardingMain"
      class={[classes.onboardingView, stepClass]}
    >
      <div data-outlet class={classes.startOutlet}>
        <Outlet />
      </div>
      <BackButton class={classes.backButton} />
      <InstallPromptDrawer />
    </div>
  );
}
