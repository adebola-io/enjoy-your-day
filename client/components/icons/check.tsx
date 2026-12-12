import type { IconProps } from './props';

export function CheckIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 29 29"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <rect
        xmlns="http://www.w3.org/2000/svg"
        x="1.5"
        y="1.5"
        width="26"
        height="26"
        rx="13"
        stroke="currentColor"
        stroke-width="3"
      />
      <path
        xmlns="http://www.w3.org/2000/svg"
        d="M11.0309 15.3673L12.7654 17.1018L17.9691 11.8982"
        stroke="currentColor"
        stroke-width="3.46913"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  );
}

export default CheckIcon;
