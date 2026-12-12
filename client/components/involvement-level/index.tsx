import { useAppState } from '#/data/app-state';
import type { IconProps } from '#/components/icons/props';

import { Cell } from 'retend';
import type { JSX } from 'retend/jsx-runtime';
import classes from './involvement-level.module.css';

type LabelProps = JSX.IntrinsicElements['label'];
interface InvolvementLevelProps extends LabelProps {
  value: number;
  title: string;
  description: string;
  color: string;
  Icon: (props: IconProps) => JSX.Template;
}

export function InvolvementLevel(props: InvolvementLevelProps) {
  const { title, Icon, description, color, value, ...rest } = props;
  const { involvementLevel } = useAppState();
  const styles = { '--level-color': color, '--level-value': value };
  const checked = Cell.derived(() => involvementLevel.get() === value);

  const handleCheck = function (this: HTMLInputElement) {
    if (this.checked) involvementLevel.set(value);
  };

  return (
    <label {...rest} class={classes.involvementLevel} style={styles}>
      <Icon class={classes.icon} />
      <input
        type="radio"
        name="involvementLevel"
        value={String(value)}
        required
        checked={checked}
        onChange={handleCheck}
      />
      <h2 class={classes.title}>{title}</h2>
      <p class={classes.description}>{description}</p>
    </label>
  );
}
