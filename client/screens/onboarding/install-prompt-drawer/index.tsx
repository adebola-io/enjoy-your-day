import { BottomDrawer } from '#/components/bottom-drawer';
import { Button } from '#/components/button';
import { Logo } from '#/components/logo';
import { PhoneMockup } from '#/components/phone-mockup';
import { useQuery } from '#/library/route-query';
import { installDetails } from '#/library/utils';
import { Cell, For, onConnected } from 'retend';
import { useRouter } from 'retend/router';
import classes from './install-prompt-drawer.module.css';
import {
  InstallationInstructionsDrawer,
  installInstructionsDrawerQuery,
} from './nested-drawer';

const fillerApps = Array.from({ length: 10 }, (_, i) => i);

/** `navigator.getInstalledRelatedApps()` is only in Chromium browsers. */
interface NavigatorWithRelatedApps extends Navigator {
  getInstalledRelatedApps?: () => Promise<unknown[]>;
}

async function isAlreadyInstalled() {
  const nav: NavigatorWithRelatedApps = navigator;
  if (typeof nav.getInstalledRelatedApps !== 'function') return false;
  if (window.parent !== window) return false;
  try {
    const apps = await nav.getInstalledRelatedApps();
    return Array.isArray(apps) && apps.length > 0;
  } catch (error) {
    console.error(error);
    return false;
  }
}

export default function InstallPromptDrawer() {
  const router = useRouter();
  const query = useQuery();
  const drawerRef = Cell.source<HTMLDialogElement | null>(null);
  const drawerIsOpen = Cell.source(false);

  const closeDrawer = () => drawerIsOpen.set(false);

  const openNestedDrawer = () => query.add(installInstructionsDrawerQuery);

  const promptInstall = async () => {
    const prompt = installDetails.deferredPrompt;
    if (!prompt) {
      await openNestedDrawer();
      return;
    }
    // The browser's prompt can only be used once.
    installDetails.deferredPrompt = undefined;
    const result = await prompt.prompt();
    if (result?.outcome === 'accepted') drawerIsOpen.set(false);
    else await openNestedDrawer();
  };

  onConnected(drawerRef, () => {
    const standalone = matchMedia('(display-mode: standalone)');
    const handleChange = (event: MediaQueryListEvent) => {
      drawerIsOpen.set(!event.matches);
    };
    let cancelled = false;
    let timeout: ReturnType<typeof setTimeout> | undefined;

    isAlreadyInstalled().then((installed) => {
      if (cancelled || installed) return;
      standalone.addEventListener('change', handleChange);
      timeout = setTimeout(() => drawerIsOpen.set(!standalone.matches), 300);
    });

    return () => {
      cancelled = true;
      clearTimeout(timeout);
      standalone.removeEventListener('change', handleChange);
    };
  });

  drawerIsOpen.listen((open) => {
    // View transitions would animate the page behind the drawer.
    router.useViewTransitions = !open;
  });

  return (
    <BottomDrawer
      ref={drawerRef}
      id="installPromptDrawer"
      open={drawerIsOpen}
      shrinkTarget="nameForm"
      data-stagger-children={drawerIsOpen}
      class={classes.drawer}
      onClose={closeDrawer}
    >
      <div class={classes.phoneContainer}>
        <PhoneMockup
          phoneWidth="min(170px, 50dvw)"
          contentClasses={classes.phoneContent}
          class={classes.phone}
        >
          <ul class={classes.appList}>
            {For(fillerApps, () => (
              <li class={classes.app} />
            ))}
            <li class={[classes.app, classes.eydApp]}>
              <Logo class={classes.logo} />
            </li>
          </ul>
        </PhoneMockup>
      </div>
      <p class={classes.text}>
        Enjoy Your Day works better as a web app - install it for offline
        access, faster performance, and everything else a tap away.
      </p>
      <Button
        rounded
        vibrate
        variant="secondary"
        class={classes.installButton}
        onClick={promptInstall}
      >
        Install
      </Button>
      <InstallationInstructionsDrawer shrinkTarget="installPromptDrawer" />
    </BottomDrawer>
  );
}
