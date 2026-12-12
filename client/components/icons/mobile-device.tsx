import type { IconProps } from './props';

export function MobileDeviceIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 50 50"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M25 41.6667C26.7258 41.6667 28.125 40.2675 28.125 38.5417C28.125 36.8158 26.7258 35.4167 25 35.4167C23.2742 35.4167 21.875 36.8158 21.875 38.5417C21.875 40.2675 23.2742 41.6667 25 41.6667Z"
        fill="currentColor"
        xmlns="http://www.w3.org/2000/svg"
      />
      <path
        fill-rule="evenodd"
        clip-rule="evenodd"
        d="M10.4166 41.6667C10.4166 44.8056 12.6586 47.9167 16.0714 47.9167H33.9285C37.3412 47.9167 39.5833 44.8056 39.5833 41.6667V8.33334C39.5833 5.19443 37.3412 2.08334 33.9285 2.08334H16.0714C12.6586 2.08334 10.4166 5.19443 10.4166 8.33334V41.6667ZM16.0714 43.75C15.5393 43.75 14.5833 43.1302 14.5833 41.6667V8.33334C14.5833 6.86989 15.5393 6.25001 16.0714 6.25001H33.9285C34.4606 6.25001 35.4166 6.86989 35.4166 8.33334V41.6667C35.4166 43.1302 34.4606 43.75 33.9285 43.75H16.0714Z"
        fill="currentColor"
        xmlns="http://www.w3.org/2000/svg"
      />
    </svg>
  );
}

export default MobileDeviceIcon;
