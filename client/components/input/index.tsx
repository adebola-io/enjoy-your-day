import { Cell, onConnected, type SourceCell } from 'retend';
import type { JSX } from 'retend/jsx-runtime';
import classes from './input.module.css';

export type InputProps = Omit<JSX.IntrinsicElements['input'], 'ref'> & {
  ref?: SourceCell<HTMLInputElement | null>;
  /** Two-way bound value. */
  model?: SourceCell<string>;
  rounded?: boolean;
};

export function Input(props: InputProps) {
  const {
    model,
    class: className,
    onInput,
    rounded,
    ref = Cell.source<HTMLInputElement | null>(null),
    ...rest
  } = props;

  function handleInput(this: HTMLInputElement, event: Event) {
    const handler = Cell.isCell(onInput) ? onInput.get() : onInput;
    if (typeof handler === 'function') {
      (handler as (this: HTMLInputElement, event: Event) => void).call(
        this,
        event
      );
      if (event.defaultPrevented) return;
    }
    if (model && model.get() !== this.value) model.set(this.value);
  }

  onConnected(ref, (input) => {
    if (!model) return;
    // Writes from code (a reset, another tab) reach the field without
    // moving the caret while the user types the same value.
    return model.runAndListen((value) => {
      if (input.value !== value) input.value = value;
    });
  });

  return (
    <input
      {...rest}
      ref={ref}
      data-rounded={rounded}
      class={[classes.input, className]}
      onInput={handleInput}
    />
  );
}
