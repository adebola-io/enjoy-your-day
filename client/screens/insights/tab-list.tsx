import { Button } from '#/components/button';
import type { Cell } from 'retend';
import classes from './insights.module.css';

export type InsightsTab = 'overview' | 'history';

interface InsightsTabListProps {
  historyIsShown: Cell<boolean>;
  overviewIsShown: Cell<boolean>;
  onSelect: (tab: InsightsTab) => void;
}

/** Overview and History, over the two side-by-side panels. */
export function InsightsTabList(props: InsightsTabListProps) {
  const { historyIsShown, overviewIsShown, onSelect } = props;

  const showOverview = () => onSelect('overview');
  const showHistory = () => onSelect('history');

  return (
    <div role="tablist" aria-label="Insights" class={classes.tabList}>
      <div class={classes.pillHighlighter} />
      <Button
        variant="transparent"
        role="tab"
        aria-selected={overviewIsShown}
        rounded
        class={classes.overviewTabPill}
        onClick={showOverview}
      >
        Overview
      </Button>
      <Button
        variant="transparent"
        role="tab"
        aria-selected={historyIsShown}
        rounded
        class={classes.historyTabPill}
        onClick={showHistory}
      >
        History
      </Button>
    </div>
  );
}
