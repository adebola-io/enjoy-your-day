import { useAppState } from '#/data/app-state';
import { StackLayerView } from '#/components/stack-layer-view';
import { ViewGroup } from '#/components/view-group';
import type { GoalPropsSerialized } from '#/data/entities';

import { useQuery } from '#/library/route-query';
import { recommendGoals } from '#/data/daily';
import type { AutoRecommendationRequest } from '#/services/database';
import { Cell, onSetup, Switch } from 'retend';
import { type Router, useRouter } from 'retend/router';
import AutoSelectEditLayer from './auto-select-edit-layer';
import classes from './auto-select.module.css';
import { Pending, RecommendationError } from './pending';
import { AUTO_SELECT_QUERIES, ConfirmDrawer } from './confirm-drawer';
import GoalCardsLayer from './goal-cards-layer';

export default function AutoSelectLayer() {
  const query = useQuery();
  return (
    <StackLayerView
      aria-label="Plan your day"
      open={query.has('auto-select')}
      class={classes.slide}
      content={() => <AutoSelectSlideContent />}
    />
  );
}

type Status = 'pending' | 'ready' | 'error';

/**
 * Older links open the layer without the cards view; adds it without
 * creating an extra history entry.
 */
function addCardsView(router: Router) {
  const { path, query: params } = router.getCurrentRoute().peek();
  if (params.has('cards-view')) return;
  const next = new URLSearchParams(params.toString());
  next.set('cards-view', '');
  router.replace(`${path}?${next}`);
}

function AutoSelectSlideContent() {
  const appState = useAppState();
  const { dailyGoals, hasDailyGoals, involvementLevel, selectedCategories } =
    appState;
  const router = useRouter();
  const query = useQuery();
  const goals = Cell.source<GoalPropsSerialized[]>([]);
  const recommendation = Cell.task((request: AutoRecommendationRequest) => {
    return recommendGoals(appState, request);
  });
  // "Select for me" waits for its first recommendations before showing
  // anything; "Create a plan" starts from an empty list straight away.
  const awaitingRecommendations = Cell.source(
    query.get('stage').peek() !== 'edit'
  );
  const status = Cell.derived<Status>(() => {
    if (recommendation.error.get()) return 'error';
    if (recommendation.pending.get() || awaitingRecommendations.get()) {
      return 'pending';
    }
    return 'ready';
  });
  const errorMessage = Cell.derived(() => {
    return recommendation.error.get()?.message ?? '';
  });

  const recommend = async () => {
    const result = await recommendation.runWith({
      categories: selectedCategories.get(),
      preferredInvolvementLevel: involvementLevel.get(),
    });
    // `runWith` reports failures through `.error` instead of throwing.
    if (recommendation.error.get()) return;
    Cell.batch(() => {
      goals.set(result ?? []);
      awaitingRecommendations.set(false);
    });
  };

  const addGoal = (goal: GoalPropsSerialized) => {
    const others = goals.get().filter((g) => g.uuid !== goal.uuid);
    goals.set([goal, ...others]);
  };

  const removeGoal = (uuid: string) => {
    goals.set(goals.get().filter((g) => g.uuid !== uuid));
  };

  let savingHere = false;
  const handleSaveStart = () => {
    savingHere = true;
  };

  const Ready = () => (
    <>
      <GoalCardsLayer goals={goals} />
      <AutoSelectEditLayer
        goals={goals}
        onAddGoal={addGoal}
        onRemoveGoal={removeGoal}
      />
      <ConfirmDrawer goals={goals} onSaveStart={handleSaveStart} />
    </>
  );

  const ErrorOccurred = () => (
    <RecommendationError message={errorMessage} onRetry={recommend} />
  );

  // Today's goals were set elsewhere (another tab) while planning here:
  // this plan can no longer be saved, so the planner closes.
  hasDailyGoals.listen((hasGoals) => {
    if (hasGoals && !savingHere) void query.remove(...AUTO_SELECT_QUERIES);
  });

  onSetup(() => {
    if (dailyGoals.get().length > 0) {
      // Today's goals are already set (maybe from another tab).
      router.replace('/home');
      return;
    }
    // "Create a plan" starts from an empty list; "Select for me" asks for
    // recommendations.
    if (query.get('stage').peek() !== 'edit') {
      addCardsView(router);
      void recommend();
    }
  });

  return (
    <ViewGroup>
      {Switch(status, {
        pending: () => <Pending />,
        ready: Ready,
        error: ErrorOccurred,
      })}
    </ViewGroup>
  );
}
