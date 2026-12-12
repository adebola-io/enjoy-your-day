import { createScope, useScopeContext } from 'retend';
import type { AppState } from './state';

/** Shares the app's state from the app layout to every screen inside it. */
export const AppStateScope = createScope<AppState>('EnjoyYourDay:AppState');

/** The app's state. Only available inside the app layout. */
export function useAppState() {
  return useScopeContext(AppStateScope);
}
