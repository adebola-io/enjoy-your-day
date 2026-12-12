import { useAppState } from '#/data/app-state';
import { HistoryChart } from '#/components/history-chart';
import { Loader } from '#/components/loader';
import { Stepper } from '#/components/stepper';

import { LookupMap } from '#/library/lookup-map';
import { getInsightsHistory } from '#/services/database';
import type {
  HistoryChartItem,
  InsightHistoryDetails,
} from '#/services/database/types';
import { Cell, If, Switch } from 'retend';
import { Temporal } from 'temporal-polyfill';
import { DayNote, SelectedDayDetails } from './day-details';
import classes from './history.module.css';

const CHUNK_SIZE = 15;

type Status = 'pending' | 'error' | 'success';

export default function History() {
  const { todayStr } = useAppState();
  const today = Temporal.PlainDate.from(todayStr.peek());
  const startDate = today.subtract({ days: CHUNK_SIZE });
  const details = Cell.derivedAsync(() => {
    return getInsightsHistory({
      start: startDate.toString(),
      end: today.toString(),
    });
  });
  const status = Cell.derived<Status>(() => {
    if (details.error.get()) return 'error';
    return details.pending.get() ? 'pending' : 'success';
  });
  const errorMessage = Cell.derived(() => details.error.get()?.message ?? '');

  const Loaded = () =>
    If(details, (loaded) => (
      <LoadedHistoryView details={loaded} startDate={startDate} />
    ));

  return (
    <div data-state={status} class={classes.container}>
      {Switch(status, {
        pending: () => <Loader />,
        success: Loaded,
        error: () => <>Error: {errorMessage}</>,
      })}
    </div>
  );
}

interface LoadedHistoryProps {
  startDate: Temporal.PlainDate;
  details: InsightHistoryDetails;
}

const dateOptions: Intl.DateTimeFormatOptions = {
  month: 'long',
  year: 'numeric',
  day: '2-digit',
};

/**
 * Where the chunk of days before `end` starts (exclusive), or null when
 * `end` already reaches the first day worth showing.
 */
function olderChunkStart(end: Temporal.PlainDate, firstDate: string | null) {
  const start = end.subtract({ days: CHUNK_SIZE });
  if (!firstDate) return start;
  const floor = Temporal.PlainDate.from(firstDate).subtract({ days: 1 });
  if (Temporal.PlainDate.compare(end, floor) <= 0) return null;
  return Temporal.PlainDate.compare(start, floor) < 0 ? floor : start;
}

function LoadedHistoryView(props: LoadedHistoryProps) {
  const { details, startDate } = props;
  const { todayStr } = useAppState();
  let lowerBound = startDate;
  let loadingOlder: Promise<boolean> | null = null;

  const maxChartValue = Cell.source(details.maxChartValue);
  const chartData = Cell.source(details.chartData);
  // The first item is always today.
  const picked = Cell.source<HistoryChartItem>(details.chartData[0]);
  const lookupMap = Cell.derived(() => new LookupMap(chartData.get(), 'date'));
  const date = Cell.derived(() => Temporal.PlainDate.from(picked.get().date));
  const isToday = Cell.derived(() => picked.get().date === todayStr.get());
  const isNotToday = Cell.derived(() => !isToday.get());
  const locale = navigator.languages[0];
  const dateDayStr = Cell.derived(() => {
    return date.get().toLocaleString(locale, { weekday: 'long' });
  });
  const dateStr = Cell.derived(() => {
    return date.get().toLocaleString(locale, dateOptions);
  });
  const pickedHasGoals = Cell.derived(() => picked.get().total > 0);

  const step = (days: number) => {
    const target = date.peek().add({ days }).toString();
    const item = lookupMap.peek().get(target);
    if (item) picked.set(item);
  };
  const pickDay = (item: HistoryChartItem) => picked.set(item);
  const goToPreviousDay = () => step(-1);
  const goToNextDay = () => step(1);

  /**
   * Loads the chunk of days before the oldest one shown. Calls made while a
   * chunk is loading wait for it instead of requesting another range, so
   * chunks are always appended once and in order.
   */
  const requestOlderData = () => {
    loadingOlder ??= (async () => {
      const end = lowerBound;
      const start = olderChunkStart(end, details.firstDate);
      // Nothing older to show: this settled answer is kept for later calls.
      if (!start) return false;
      try {
        const older = await getInsightsHistory({
          start: start.toString(),
          end: end.toString(),
        });
        lowerBound = start;
        Cell.batch(() => {
          maxChartValue.set(
            Math.max(maxChartValue.peek(), older.maxChartValue)
          );
          chartData.set([...chartData.peek(), ...older.chartData]);
        });
        return older.chartData.length > 0;
      } catch (error) {
        console.error(error);
        return false;
      } finally {
        loadingOlder = null;
      }
    })();
    return loadingOlder;
  };

  const DayDetails = () =>
    If(pickedHasGoals, {
      true: () => <SelectedDayDetails picked={picked} />,
      false: () => <DayNote kind="empty" />,
    });

  return (
    <>
      <HistoryChart
        picked={picked}
        chartData={chartData}
        lookupMap={lookupMap}
        maxChartValue={maxChartValue}
        onPick={pickDay}
        onRequestOlder={requestOlderData}
      />
      <Stepper
        forwardsEnabled={isNotToday}
        class={classes.stepper}
        onBackwards={goToPreviousDay}
        onForwards={goToNextDay}
      >
        <p class={classes.day}>{dateDayStr}</p>
        <h2 class={classes.date}>{dateStr}</h2>
      </Stepper>
      {If(isToday, {
        true: () => <DayNote kind="computing" />,
        false: DayDetails,
      })}
    </>
  );
}
