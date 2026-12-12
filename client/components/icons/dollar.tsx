import type { IconProps } from './props';

export function DollarIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 50 50"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path
        xmlns="http://www.w3.org/2000/svg"
        d="M25 45.8333C36.5059 45.8333 45.8333 36.5059 45.8333 25C45.8333 13.4941 36.5059 4.16667 25 4.16667C13.494 4.16667 4.16663 13.4941 4.16663 25C4.16663 36.5059 13.494 45.8333 25 45.8333Z"
        stroke="currentColor"
        stroke-width="4.16667"
      />
      <path
        xmlns="http://www.w3.org/2000/svg"
        d="M31.25 20.7235C30.2083 19.375 28.75 17.7083 25 17.7083C21.25 17.7083 18.75 19.8207 18.75 20.7235C18.75 21.6262 18.8914 22.766 20.8333 23.9583C22.4004 24.9204 26.3925 25.0915 28.125 26.0417C30.5812 27.389 30.9369 28.7921 30.9369 29.2754C30.9369 30.591 27.9531 32.2608 25 32.2917C21.95 32.3235 19.7917 30.625 18.75 29.2754"
        stroke="currentColor"
        stroke-width="4.16667"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <path
        xmlns="http://www.w3.org/2000/svg"
        d="M25 14.5833V35.4167"
        stroke="currentColor"
        stroke-width="3.125"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  );
}

export default DollarIcon;
