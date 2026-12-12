import { NavigationBar } from '#/components/navigation-bar';
import { StackLayerView } from '#/components/stack-layer-view';
import { ViewGroup } from '#/components/view-group';
import { AppStateScope, useAppState } from '#/data/app-state';
import {
  loadGoalCatalogue,
  syncUsernameToDatabase,
  watchDayRollover,
} from '#/data/daily';
import { connectAppState, createAppState } from '#/data/state';
import { useQuery } from '#/library/route-query';
import { defineSafeArea } from '#/library/utils';
import { registerNotificationServiceWorker } from '#/services/notifications';
import { Cell, If, onSetup } from 'retend';
import { Outlet } from 'retend/router';
import classes from './app.module.css';
import AutoSelectLayer from './auto-select';
import ExtraGoalsView, { extraGoalsPageQuery } from './extra-goals';

/**
 * The layout around onboarding and the main app. It owns the app's state
 * and shares it with every screen inside it. Client only.
 */
export default function App() {
  const appState = createAppState();

  onSetup(() => {
    // The welcome screen styles the page while `data-view="start"` is set.
    if (document.documentElement.dataset.view === 'start') {
      delete document.documentElement.dataset.view;
    }
    defineSafeArea();
    const disconnect = connectAppState(appState);
    const stopRollover = watchDayRollover(appState);
    const stopUsernameSync = syncUsernameToDatabase(appState);
    loadGoalCatalogue(appState).catch((error) => {
      console.error('Could not load the goal catalogue.', error);
    });
    return () => {
      stopUsernameSync();
      stopRollover();
      disconnect();
      appState.dispose();
    };
  });

  return (
    <AppStateScope.Provider value={appState}>
      <AppLayout />
    </AppStateScope.Provider>
  );
}

function AppLayout() {
  const { appLoadingState, hasDailyGoals } = useAppState();
  const query = useQuery();
  const extraGoalsPageIsOpen = query.has(extraGoalsPageQuery);
  // The planner covers the whole app; what is under it is out of reach.
  const autoSelectIsOpen = query.has('auto-select');
  const appIsLoaded = Cell.derived(() => appLoadingState.get() === 'done');

  const AppLayers = () => (
    <>
      <AutoSelectLayer />
      <ExtraGoalsView />
    </>
  );

  appIsLoaded.runAndListen((loaded) => {
    if (loaded) void registerNotificationServiceWorker();
  });

  return (
    <ViewGroup>
      <StackLayerView
        id="mainAppContent"
        data-app-loaded={appIsLoaded}
        data-goals-loaded={hasDailyGoals}
        data-extra-goals-page-is-open={extraGoalsPageIsOpen}
        class={classes.appContent}
      >
        <main data-outlet inert={autoSelectIsOpen} class={classes.outlet}>
          <Outlet />
        </main>
        {If(appIsLoaded, () => (
          <NavigationBar covered={extraGoalsPageIsOpen} />
        ))}
      </StackLayerView>
      {If(appIsLoaded, AppLayers)}
    </ViewGroup>
  );
}
