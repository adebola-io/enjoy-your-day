import { useAppState } from '#/data/app-state';

import type { LookupMap } from '#/library/lookup-map';
import type { HistoryChartItem } from '#/services/database/types';
import { Cell, For, onConnected } from 'retend';
import { useMatchMedia } from 'retend-utils/hooks';
import { Temporal } from 'temporal-polyfill';
import classes from './history-chart.module.css';

export interface HistoryChartProps {
  picked: Cell<HistoryChartItem>;
  onPick: (item: HistoryChartItem) => void;
  chartData: Cell<HistoryChartItem[]>;
  maxChartValue: Cell<number>;
  lookupMap: Cell<LookupMap<'date', HistoryChartItem>>;
  /** Loads older days; resolves to whether any were added. */
  onRequestOlder: () => Promise<boolean>;
}

export function HistoryChart(props: HistoryChartProps) {
  const {
    maxChartValue: max,
    chartData,
    picked,
    lookupMap,
    onPick,
    onRequestOlder,
  } = props;
  const { isDark } = useAppState();
  const isLandscape = useMatchMedia('(orientation: landscape)');
  const containerRef = Cell.source<HTMLElement | null>(null);
  const pickedIndex = Cell.derived(() => {
    const date = picked.get().date;
    return Math.max(
      0,
      chartData.get().findIndex((item) => item.date === date)
    );
  });
  const containerStyles = {
    '--max': max,
    '--picked': pickedIndex,
    '--total': Cell.derived(() => chartData.get().length),
  };
  const backgroundClass = Cell.derived(() =>
    isDark.get() ? classes.dark : ''
  );

  // Delegated so each bar does not need its own listener.
  const selectDate = (event: MouseEvent) => {
    const target = event.target as Element;
    const clicked = target.closest<HTMLElement>(`.${classes.chartItem}`);
    const date = clicked?.dataset.date;
    if (!date) return;
    const selectedItem = lookupMap.get().get(date);
    if (selectedItem) onPick(selectedItem);
  };

  onConnected(containerRef, (container) => {
    container.scrollLeft = container.scrollWidth;
    let loading = false;

    // When the oldest bar scrolls into view, older days are loaded and the
    // new oldest bar is watched instead.
    const lazyLoader = new IntersectionObserver(async (entries) => {
      const entry = entries.find((e) => e.isIntersecting);
      if (!entry || loading) return;
      loading = true;
      try {
        if (!(await onRequestOlder())) return;
        lazyLoader.unobserve(entry.target);
        requestAnimationFrame(watchOldest);
      } finally {
        loading = false;
      }
    });

    const watchOldest = () => {
      const oldest = container.lastElementChild;
      if (oldest) lazyLoader.observe(oldest);
    };

    const visibility = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        container.dataset.shown = 'true';
        watchOldest();
      },
      { threshold: 0.9 }
    );
    visibility.observe(container);

    return () => {
      visibility.disconnect();
      lazyLoader.disconnect();
    };
  });

  return (
    <div
      ref={containerRef}
      class={[classes.container, backgroundClass]}
      onClick={selectDate}
      style={containerStyles}
    >
      {For(
        chartData,
        (item, index) => (
          <ChartItem
            item={item}
            index={index}
            picked={picked}
            isLandscape={isLandscape}
          />
        ),
        { key: 'date' }
      )}
    </div>
  );
}

interface ChartItemProps {
  item: HistoryChartItem;
  index: Cell<number>;
  picked: Cell<HistoryChartItem>;
  isLandscape: Cell<boolean>;
}

function ChartItem(props: ChartItemProps) {
  const { item, index, picked, isLandscape } = props;
  const { todayStr } = useAppState();
  const buttonRef = Cell.source<HTMLButtonElement | null>(null);
  const date = Temporal.PlainDate.from(item.date);
  const locale = navigator.languages[0];
  const dateOfMonth = String(date.day).padStart(2, '0');
  const dayOfWeek = date.toLocaleString(locale, { weekday: 'short' });
  const isToday = Cell.derived(() => item.date === todayStr.get());
  const isSelected = Cell.derived(() => picked.get().date === item.date);
  const chartItemStyles = {
    '--total-height': item.total,
    '--completed-height': item.completed.length,
    '---index': index,
  };

  isSelected.listen((selected) => {
    const button = buttonRef.peek();
    if (!selected || !isLandscape.peek() || !button) return;
    button.scrollIntoView({
      inline: 'center',
      behavior: 'smooth',
      block: 'nearest',
    });
  });

  return (
    <button
      ref={buttonRef}
      type="button"
      data-is-today={isToday}
      data-date={item.date}
      data-is-picked-day={isSelected}
      class={classes.chartItem}
      style={chartItemStyles}
    >
      <div class={classes.chartItemDate}>{dateOfMonth}</div>
      <span class={classes.chartItemDay}>{dayOfWeek}</span>
    </button>
  );
}
