import DigitalDesignIcon from '#/components/icons/digital-design';
import MoonAndStarsIcon from '#/components/icons/moon-and-starts';
import type { IconProps } from '#/components/icons/props';
import SunIcon from '#/components/icons/sun';
import type { PillTemplateProps } from '#/components/pill-radio-list';
import type { FontFamily, ThemeColor } from '#/data/state';
import type { JSX } from 'retend/jsx-runtime';
import classes from './appearance.module.css';

const themeIcons: Record<ThemeColor, (props: IconProps) => JSX.Template> = {
  System: DigitalDesignIcon,
  Light: SunIcon,
  Dark: MoonAndStarsIcon,
};

const fontNames: Record<FontFamily, string> = {
  System: 'System',
  Inter: 'Default',
  Cursive: 'Cursive',
  SchibstedGrotesk: 'Relaxed',
};

export function ThemePillItem(props: PillTemplateProps<ThemeColor>) {
  const { item } = props;
  const Icon = themeIcons[item];
  return (
    <div class={classes.theme}>
      <Icon class={classes.icon} />
      <span>{item}</span>
    </div>
  );
}

export function FontPillItem(props: PillTemplateProps<FontFamily>) {
  const { item } = props;
  return (
    <div data-font={item} class={classes.font}>
      <span>{fontNames[item]}</span>
    </div>
  );
}
