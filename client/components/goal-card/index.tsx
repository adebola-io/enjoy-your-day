import { Icon } from '#/components/icon';
import type { GoalPropsSerialized } from '#/data/entities';
import { lightenHexColor } from '#/library/utils';
import type { Cell } from 'retend';
import classes from './goal-card.module.css';

export interface GoalCardProps {
  goal: GoalPropsSerialized;
  index: Cell<number>;
}

export function GoalCard(props: GoalCardProps) {
  const { goal, index } = props;
  const { color, icon, title, instruction, info } = goal;
  const styles = {
    '--bg-color': color,
    '--index': index,
    '--bg-color-light': lightenHexColor(color),
  };

  return (
    <li class={classes.card} style={styles}>
      <Icon
        name={icon}
        color="white"
        secondaryColor={color}
        inert
        class={classes.icon}
      />
      <h2 class={classes.title}>{title}</h2>
      <p class={classes.instruction}>{instruction}</p>
      <p class={classes.info}>{info}</p>
      <Icon
        name={icon}
        color="white"
        secondaryColor={color}
        inert
        class={classes.overlay}
      />
    </li>
  );
}
