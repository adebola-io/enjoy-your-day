import { Cell, For, onConnected } from 'retend';
import type { JSX } from 'retend/jsx-runtime';
import type { IconProps } from '../icons/props';
import classes from './pill-radio-list.module.css';

export interface PillTemplateProps<T> {
  item: T;
}

type FieldsetProps = Omit<
  JSX.IntrinsicElements['fieldset'],
  'onChange' | 'style' | 'ref'
>;
interface PillRadioListProps<T> extends FieldsetProps {
  name: string;
  heading: string;
  /** The selected item. */
  value: Cell<T>;
  items: T[];
  Icon?: (props: IconProps) => JSX.Template;
  Template?: (props: PillTemplateProps<T>) => JSX.Template;
  onValueChange: (value: T) => void;
}

// Rects are tracked on element and window resizes, which miss the lists
// living inside an animating layer. Layers call `updatePillPositions` once
// their transitions end.
const positionUpdaters = new Set<() => void>();

export function updatePillPositions() {
  for (const updater of positionUpdaters) updater();
}

export function PillRadioList<T extends string>(props: PillRadioListProps<T>) {
  const {
    heading,
    Icon,
    items,
    value,
    Template,
    name,
    onValueChange,
    class: className,
    ...rest
  } = props;
  const fieldsetRef = Cell.source<HTMLFieldSetElement | null>(null);
  const translateX = Cell.source('0px');
  const scaleX = Cell.source(1);
  const selectedIndex = Cell.derived(() => {
    const index = items.indexOf(value.get());
    return index === -1 ? '' : index;
  });
  const labels = new Map<T, HTMLElement>();
  const fieldsetStyle = {
    '--total-items': items.length,
    '--selected-item': selectedIndex,
    '--highlighter-translate-x': translateX,
    '--highlighter-scale-x': scaleX,
  };
  const legendIcon = Icon ? <Icon class={classes.listIcon} /> : null;

  const relocateHighlighter = () => {
    const firstRect = labels.get(items[0])?.getBoundingClientRect();
    const rect = labels.get(value.peek())?.getBoundingClientRect();
    if (!firstRect || !rect || firstRect.width === 0) return;
    Cell.batch(() => {
      scaleX.set(rect.width / firstRect.width);
      translateX.set(`${rect.left - firstRect.left}px`);
    });
  };

  const registerLabel = (item: T, label: HTMLElement) => {
    labels.set(item, label);
    queueMicrotask(relocateHighlighter);
    return () => {
      if (labels.get(item) === label) labels.delete(item);
    };
  };

  const select = (item: T) => {
    onValueChange(item);
    queueMicrotask(relocateHighlighter);
  };

  // The value can also change from elsewhere (another tab, a reset).
  value.listen(() => queueMicrotask(relocateHighlighter));

  onConnected(fieldsetRef, (fieldset) => {
    positionUpdaters.add(relocateHighlighter);
    const resizeObserver = new ResizeObserver(relocateHighlighter);
    resizeObserver.observe(fieldset);
    window.addEventListener('resize', relocateHighlighter);
    return () => {
      positionUpdaters.delete(relocateHighlighter);
      resizeObserver.disconnect();
      window.removeEventListener('resize', relocateHighlighter);
    };
  });

  return (
    <fieldset
      {...rest}
      ref={fieldsetRef}
      class={[classes.pillRadioList, className]}
      style={fieldsetStyle}
    >
      <legend class={classes.pillRadioListHeading}>
        {legendIcon}
        <span>{heading}</span>
      </legend>
      <div class={classes.items}>
        {For(items, (item, index) => (
          <PillItem
            item={item}
            index={index}
            name={name}
            value={value}
            Template={Template}
            onSelect={select}
            onConnect={registerLabel}
          />
        ))}
      </div>
    </fieldset>
  );
}

interface PillItemProps<T> {
  item: T;
  index: Cell<number>;
  name: string;
  value: Cell<T>;
  Template?: (props: PillTemplateProps<T>) => JSX.Template;
  onSelect: (item: T) => void;
  onConnect: (item: T, label: HTMLElement) => () => void;
}

function PillItem<T extends string>(props: PillItemProps<T>) {
  const { item, index, name, value, Template, onSelect, onConnect } = props;
  const labelRef = Cell.source<HTMLLabelElement | null>(null);
  const checked = Cell.derived(() => value.get() === item);
  const content = Template ? <Template item={item} /> : item;

  const handleChange = function (this: HTMLInputElement) {
    if (this.checked) onSelect(item);
  };

  onConnected(labelRef, (label) => onConnect(item, label));

  return (
    <label ref={labelRef} class={classes.pillItem} style={{ '--index': index }}>
      <input
        type="radio"
        name={name}
        value={item}
        checked={checked}
        class={classes.pillItemInput}
        onChange={handleChange}
      />
      {content}
    </label>
  );
}
