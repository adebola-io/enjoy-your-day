import {
  defineRouterMiddleware,
  defineRoutes,
  lazy,
  redirect,
  Router,
} from 'retend/router';

import Welcome from './screens/welcome';

// This module is loaded by the static site generator in Node, where there is
// no `window` or `localStorage`. Only the welcome screen is imported eagerly;
// the rest of the app (which reads device storage as soon as it loads) is
// behind `lazy()` and only ever loads in the browser.

const TITLE = 'Enjoy Your Day, Everyday.';

function isSetUp() {
  try {
    if (typeof localStorage === 'undefined') return false;
    return (
      JSON.parse(localStorage.getItem('app-loading-state') ?? '') === 'done'
    );
  } catch {
    return false;
  }
}

/** Sends people to the part of the app that matches their setup state. */
const setupMiddleware = defineRouterMiddleware(({ to }) => {
  const path = to.path;
  const setUp = isSetUp();
  const isOnboarding =
    path === '/onboarding' || path.startsWith('/onboarding/');

  if (path === '/') return setUp ? redirect('/home') : undefined;
  if (isOnboarding) {
    if (setUp) return redirect('/home');
    if (path === '/onboarding') return redirect('/onboarding/enter-name');
    return;
  }
  if (!setUp) return redirect('/');
});

export const routes = defineRoutes([
  { path: '/', component: Welcome, title: TITLE },
  {
    path: '',
    component: lazy(() => import('./screens')),
    children: [
      {
        path: 'onboarding',
        component: lazy(() => import('./screens/onboarding')),
        title: 'Get started • Enjoy Your Day',
        children: [
          {
            path: 'enter-name',
            component: lazy(() => import('./screens/onboarding/enter-name')),
          },
          {
            path: 'select-categories',
            component: lazy(
              () => import('./screens/onboarding/select-categories')
            ),
          },
          {
            path: 'involvement',
            component: lazy(() => import('./screens/onboarding/involvement')),
          },
          {
            path: 'loading',
            component: lazy(() => import('./screens/onboarding/loading')),
          },
        ],
      },
      {
        path: 'home',
        component: lazy(() => import('./screens/home')),
        title: TITLE,
      },
      {
        path: 'insights',
        component: lazy(() => import('./screens/insights')),
        title: 'Insights • Enjoy Your Day',
      },
      {
        path: 'settings',
        component: lazy(() => import('./screens/settings')),
        title: 'Settings • Enjoy Your Day',
      },
    ],
  },
  { path: '*', redirect: '/' },
]);

export function createRouter() {
  return new Router({
    routes,
    stackMode: true,
    middlewares: [setupMiddleware],
  });
}
