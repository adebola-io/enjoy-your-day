import svg from './svg/suit-tie.svg?raw';
import type { IconProps } from './props';

// The drawing is long and static, so it lives in its own SVG file.
const markup = { __html: svg.replace(/^<svg[^>]*>|<\/svg>\s*$/g, '') };

export function SuitTieIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 734 1350"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
      dangerouslySetInnerHTML={markup}
    />
  );
}

export default SuitTieIcon;
