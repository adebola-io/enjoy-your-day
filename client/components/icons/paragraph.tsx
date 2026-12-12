import type { IconProps } from './props';

export function ParagraphIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 50 50"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M6.25 10.4166H43.75M20.8333 20.8333H43.75M20.8333 29.1666H43.75M6.25 39.5833H43.75M6.25 18.75L12.5 25L6.25 31.25"
        stroke="currentColor"
        stroke-width="4.16667"
        stroke-linecap="round"
        stroke-linejoin="round"
        xmlns="http://www.w3.org/2000/svg"
      />
    </svg>
  );
}

export default ParagraphIcon;
