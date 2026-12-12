import type { IconName } from '#/library/icon-name';
import { Cell, getActiveRenderer, If } from 'retend';
import type { JSX } from 'retend/jsx-runtime';
import type { IconProps } from '../icons/props';

type IconComponent = (props: IconProps) => JSX.Template;
interface IconModule {
  default: IconComponent;
}

const iconModules = import.meta.glob<IconModule>('../icons/*.tsx');

function loadIcon(name: IconName) {
  const load = iconModules[`../icons/${name}.tsx`];
  if (!load) {
    console.warn(`Unknown icon "${name}".`);
    return Promise.resolve(null);
  }
  return load().then((module) => module.default);
}

export type DynamicIconProps = IconProps & {
  name: IconName;
  /** Accessible label. Icons without one are hidden from assistive tech. */
  title?: string;
  /** Kept for compatibility; icons always render as inline SVG now. */
  inline?: boolean;
};

/**
 * Loads the icon called `name` on demand and renders it as inline SVG.
 */
export function Icon(props: DynamicIconProps) {
  const { name, title, inline: _inline, ...rest } = props;
  const component = Cell.derivedAsync(() => loadIcon(name));
  const label = title
    ? { role: 'img', 'aria-label': title }
    : { 'aria-hidden': 'true' };

  return If(component, (Component) => <Component {...rest} {...label} />);
}

/**
 * Renders an icon component to an SVG data URL, for places that need an
 * image URL (CSS backgrounds, notification icons). Browser only.
 */
export function iconToDataUrl(
  IconComponent: IconComponent | null | undefined,
  props: IconProps = {}
) {
  if (!IconComponent || typeof document === 'undefined') return '';
  const renderer = getActiveRenderer();
  const rendered = [renderer.render(() => <IconComponent {...props} />)].flat(
    Number.POSITIVE_INFINITY
  ) as unknown[];
  const svg = rendered.find((node) => node instanceof SVGElement);
  if (!(svg instanceof SVGElement)) return '';
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.outerHTML)}`;
}

/** Loads the icon called `name` and renders it to an SVG data URL. */
export async function loadIconDataUrl(name: IconName, props: IconProps = {}) {
  return iconToDataUrl(await loadIcon(name), props);
}
