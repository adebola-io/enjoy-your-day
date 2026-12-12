import { useAppState } from '#/data/app-state';

import { CSS_VARS } from '#/styles/variables';
import { Cell } from 'retend';
import type { JSX } from 'retend/jsx-runtime';

const greetings = {
  morning: 'Good morning',
  afternoon: 'Good afternoon',
  evening: 'Good evening',
} as const;

export function TimeBasedGreeting(props: JSX.IntrinsicElements['span']) {
  const { timeOfDay } = useAppState();
  const greeting = Cell.derived(() => greetings[timeOfDay.get()]);
  const dotStyle = { color: CSS_VARS['--space-cadet-200'] };

  return (
    <span {...props}>
      {greeting}
      <span style={dotStyle}>.</span>
    </span>
  );
}
