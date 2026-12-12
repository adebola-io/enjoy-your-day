import type { InsightCardDetails } from '#/services/database/types';
import { toKebabCase } from '#/library/utils';
import { If, type Cell } from 'retend';
import { Link } from 'retend/router';
import { Icon } from '../icon';
import classes from './insight-card.module.css';

export interface InsightCardProps extends InsightCardDetails {
  index: Cell<number>;
}

export function InsightCard(props: InsightCardProps) {
  const { name, value, icon, color, suffix, index } = props;
  const id = toKebabCase(name);
  const link = `/insights?card=${id}`;
  const style = { backgroundColor: color, '--index': index };

  return (
    <li class={classes.container} style={style}>
      <Link href={link} class={classes.link}>
        <output id={id} class={classes.value}>
          {String(value)}{' '}
          {If(suffix, (text) => (
            <span class={classes.suffix}>{text}</span>
          ))}
        </output>
        <Icon name={icon} color="white" class={classes.icon} />
        <label for={id} class={classes.label}>
          {name}
        </label>
      </Link>
    </li>
  );
}
