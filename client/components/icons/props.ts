import type { JSX } from 'retend/jsx-runtime';

export type IconProps = JSX.IntrinsicElements['svg'] & {
  secondaryColor?: string;
};
