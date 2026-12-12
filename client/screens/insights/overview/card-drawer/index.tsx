import { BottomDrawer } from '#/components/bottom-drawer';
import { Button } from '#/components/button';
import { iconToDataUrl } from '#/components/icon';
import AnchorIcon from '#/components/icons/anchor';
import BarChartIcon from '#/components/icons/bar-chart';
import CalendarIcon from '#/components/icons/calendar';
import type { IconProps } from '#/components/icons/props';
import StackIcon from '#/components/icons/stack';
import TrophyIcon from '#/components/icons/trophy';
import { useQuery } from '#/library/route-query';
import { toKebabCase } from '#/library/utils';
import type { InsightCardDetails } from '#/services/database/types';
import { Cell, If, Switch } from 'retend';
import type { JSX } from 'retend/jsx-runtime';
import classes from './card-drawer.module.css';

export interface CardDrawerProps {
  cards: InsightCardDetails[];
}

const iconComponents: Record<string, (props: IconProps) => JSX.Template> = {
  'bar-chart': BarChartIcon,
  anchor: AnchorIcon,
  trophy: TrophyIcon,
  calendar: CalendarIcon,
  stack: StackIcon,
};

const icons = Object.fromEntries(
  Object.entries(iconComponents).map(([name, IconComponent]) => [
    name,
    () => <IconComponent class={classes.icon} />,
  ])
);

export function CardDrawer(props: CardDrawerProps) {
  const { cards } = props;
  const query = useQuery();
  const isOpen = query.has('card');
  const cardName = query.get('card');
  // The card is only replaced when another one opens, so the content does
  // not blank out while the drawer animates closed.
  const card = Cell.source<InsightCardDetails | undefined>(undefined);
  const backgroundImage = Cell.source('none');
  const backgroundUrls = new Map<string, string>();

  const openCardName = Cell.derived(
    () => `${toKebabCase(card.get()?.name ?? '')}-open`
  );
  const openCardValue = Cell.derived(() => String(card.get()?.value ?? ''));
  const openCardLabel = Cell.derived(() => card.get()?.name ?? '');
  const cardIconName = Cell.derived(() => card.get()?.icon ?? '');
  const cardSuffix = Cell.derived(() => card.get()?.suffix ?? '');
  const cardDescription = Cell.derived(() => card.get()?.description ?? '');
  const backgroundColor = Cell.derived(() => card.get()?.color ?? '');

  const goBackToInsights = () => query.remove('card');

  cardName.runAndListen((name) => {
    if (!name) return;
    const next = cards.find((c) => toKebabCase(c.name) === name);
    if (!next) return;
    card.set(next);
    let url = backgroundUrls.get(next.icon);
    if (url === undefined) {
      url = iconToDataUrl(iconComponents[next.icon]);
      backgroundUrls.set(next.icon, url);
    }
    backgroundImage.set(url ? `url('${url}')` : 'none');
  });

  return (
    <BottomDrawer
      open={isOpen}
      shrinkTarget="insightsContainer"
      class={classes.drawerContainer}
      onClose={goBackToInsights}
      style={{ backgroundColor }}
    >
      <div class={classes.overlay} style={{ backgroundImage }} />
      {Switch(cardIconName, icons, () => null)}
      <output id={openCardName} class={classes.value}>
        {openCardValue}{' '}
        {If(cardSuffix, (value) => (
          <span class={classes.suffix}>{value}</span>
        ))}
      </output>
      <label for={openCardName} class={classes.label}>
        {openCardLabel}
      </label>
      <p class={classes.description}>{cardDescription}</p>
      <Button
        variant="outlined"
        rounded
        class={classes.button}
        onClick={goBackToInsights}
      >
        Close
      </Button>
    </BottomDrawer>
  );
}
