import type { JSX } from 'retend/jsx-runtime';
import { ShadowRoot } from 'retend-web';
import cuboidStyles from './cuboid.css?inline';
import classes from './phone-mockup.module.css';

type DivProps = Omit<JSX.IntrinsicElements['div'], 'style' | 'children'>;

export interface PhoneMockupProps extends DivProps {
  /** Width of the phone; height and depth follow from it. */
  phoneWidth?: string;
  notchColor?: string;
  phoneColor?: string;
  contentClasses?: JSX.ValueOrCell<string>;
  children?: JSX.Children;
}

/**
 * A 3D phone (a rounded cuboid drawn in a shadow root) with content on its
 * screen.
 */
export function PhoneMockup(props: PhoneMockupProps) {
  const {
    children,
    notchColor = 'black',
    phoneColor = 'black',
    phoneWidth = '200px',
    contentClasses,
    ...rest
  } = props;
  const size = 'var(--phone-size)';
  const style = {
    '--phone-size': phoneWidth,
    '--notch-color': notchColor,
    '--cuboid-length': size,
    '--cuboid-height': `calc(${size} * 2)`,
    '--cuboid-breadth': `calc(${size} * 0.075)`,
    '--cuboid-fill': phoneColor,
    '--cuboid-stroke-width': `calc(${size} * 0.03)`,
    '--cuboid-stroke-style': 'solid',
    '--cuboid-stroke-color': phoneColor,
    '--cuboid-curve': `calc(${size} * 0.18)`,
  };

  return (
    <div {...rest} data-curved style={style}>
      <ShadowRoot>
        <style>{cuboidStyles}</style>
        <div part="back-face" class="cuboid-face cuboid-back">
          <slot name="back" />
        </div>
        <div part="left-face" class="cuboid-face cuboid-left">
          <slot name="left" />
        </div>
        <div part="right-face" class="cuboid-face cuboid-right">
          <slot name="right" />
        </div>
        <div part="bottom-face" class="cuboid-face cuboid-bottom">
          <slot name="bottom" />
        </div>
        <div part="top-face" class="cuboid-face cuboid-top">
          <slot name="top" />
        </div>
        <div part="front-face" class="cuboid-face cuboid-front">
          <slot name="front" />
        </div>
      </ShadowRoot>
      <div slot="front" class={classes.phoneFront}>
        <div class={[classes.content, contentClasses]}>{children}</div>
      </div>
    </div>
  );
}
