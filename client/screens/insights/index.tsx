import { useAppState } from '#/data/app-state';
import { Button } from '#/components/button';
import { Icon } from '#/components/icon';
import { Loader } from '#/components/loader';
import { Sparkles } from '#/components/sparkles';

import { initScrollTimeline, vibrate } from '#/library/utils';
import { getInsightsOverview } from '#/services/database';
import { Cell, If, onConnected, Switch } from 'retend';
import { useMatchMedia } from 'retend-utils/hooks';
import History from './history';
import classes from './insights.module.css';
import Overview from './overview';
import { type InsightsTab, InsightsTabList } from './tab-list';

type Status = 'pending' | 'error' | 'success';

/** Shows one tab's panel; both sit side by side in the one scroller. */
function scrollToTab(
  container: HTMLElement,
  heading: HTMLElement | null,
  tab: InsightsTab,
  instant: boolean
) {
  const left = tab === 'history' ? container.scrollWidth / 2 : 0;
  // The tabs share one vertical scroll. Keep a collapsed heading collapsed,
  // but open the other tab at its start rather than as far down as the
  // first one was scrolled.
  const tabContentTop = heading?.offsetHeight ?? 0;
  // scrollIntoView() on a tab also scrolls vertically, whatever `block`
  // says, so the container is scrolled directly.
  container.scrollTo({
    left,
    top: Math.min(container.scrollTop, tabContentTop),
    behavior: instant ? 'instant' : 'smooth',
  });
}

export default function Insights() {
  const { dailyGoals } = useAppState();
  const isLandscape = useMatchMedia('(orientation: landscape)');
  const containerRef = Cell.source<HTMLDivElement | null>(null);
  const headingRef = Cell.source<HTMLElement | null>(null);
  // Both panels sit side by side in one scroller; the one scrolled out of
  // view is inert so keyboard focus cannot wander into it.
  const historyIsShown = Cell.source(false);
  // Loaded once per visit; today's goals are read, not tracked, so checking
  // a goal in another tab does not reload the page under the user.
  const overview = Cell.derivedAsync(() => {
    return getInsightsOverview(dailyGoals.peek());
  });
  const status = Cell.derived<Status>(() => {
    if (overview.error.get()) return 'error';
    return overview.pending.get() ? 'pending' : 'success';
  });
  const isSuccess = Cell.derived(() => status.get() === 'success');
  const overviewIsShown = Cell.derived(() => !historyIsShown.get());

  const retry = () => overview.revalidate();

  const selectTab = (tab: InsightsTab) => {
    vibrate();
    const container = containerRef.peek();
    if (!container) return;
    const instant = isLandscape.peek();
    scrollToTab(container, headingRef.peek(), tab, instant);
  };

  const Loaded = () =>
    If(overview, ({ cards, userBadge }) => (
      <>
        <section ref={headingRef} data-stagger-children class={classes.heading}>
          <Sparkles>
            <Icon name={userBadge.icon} class={classes.userBadgeIcon} />
          </Sparkles>
          <h2 class={classes.userDesignation}>{userBadge.name}</h2>
          <p class={classes.headingDescription}>{userBadge.description}</p>
        </section>
        <InsightsTabList
          historyIsShown={historyIsShown}
          overviewIsShown={overviewIsShown}
          onSelect={selectTab}
        />
        <div inert={historyIsShown} class={classes.tabPanel}>
          <Overview cards={cards} />
        </div>
        <div inert={overviewIsShown} class={classes.tabPanel}>
          <History />
        </div>
      </>
    ));

  const ErrorOccurred = () => (
    <div class={classes.errorContainer}>
      <div class={classes.error}>Your insights could not be loaded.</div>
      <Button variant="secondary" rounded onClick={retry}>
        Try again
      </Button>
    </div>
  );

  onConnected(containerRef, (container) => {
    const followScroll = () => {
      historyIsShown.set(container.scrollLeft > container.clientWidth / 2);
    };
    container.addEventListener('scroll', followScroll, { passive: true });
    const stopTimeline = initScrollTimeline(container, 'inline');
    return () => {
      container.removeEventListener('scroll', followScroll);
      stopTimeline?.();
    };
  });

  return (
    <div
      ref={containerRef}
      id="insightsContainer"
      data-state={status}
      data-stagger-children={isSuccess}
      class={classes.container}
    >
      {Switch(status, {
        pending: () => <Loader class={classes.mainLoader} />,
        error: ErrorOccurred,
        success: Loaded,
      })}
    </div>
  );
}
