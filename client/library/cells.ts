import { Cell } from 'retend';
import type { JSX } from 'retend/jsx-runtime';

/** Turns a prop that may or may not be a cell into a cell. */
export function toCell<T>(value: JSX.ValueOrCell<T>): Cell<T> {
  return Cell.derived(() => (Cell.isCell(value) ? value.get() : value));
}

/** Reads a prop that may or may not be a cell, without tracking it. */
export function peekValue<T>(value: JSX.ValueOrCell<T>): T {
  return Cell.isCell(value) ? value.peek() : value;
}
