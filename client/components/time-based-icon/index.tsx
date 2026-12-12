import { useAppState } from '#/data/app-state';
import { CoffeeCupIcon } from '#/components/icons/cup';
import { MoonAndStarsIcon } from '#/components/icons/moon-and-starts';
import type { IconProps } from '#/components/icons/props';
import { SunIcon } from '#/components/icons/sun';

import { Switch } from 'retend';

export function TimeBasedIcon(props: IconProps) {
  const { timeOfDay } = useAppState();
  return Switch(timeOfDay, {
    morning: () => <CoffeeCupIcon {...props} />,
    afternoon: () => <SunIcon {...props} />,
    evening: () => <MoonAndStarsIcon {...props} />,
  });
}
