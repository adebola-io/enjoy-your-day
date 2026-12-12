import svg from './svg/hut.svg?raw';
import type { IconProps } from './props';

// The drawing is long and static, so it lives in its own SVG file.
const markup = { __html: svg.replace(/^<svg[^>]*>|<\/svg>\s*$/g, '') };

export function HutIcon(props: IconProps) {
  return (
    <svg
      width="50"
      height="52"
      viewBox="0 0 50 52"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
      dangerouslySetInnerHTML={markup}
    />
  );
}

export default HutIcon;
