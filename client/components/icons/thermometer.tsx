import type { IconProps } from './props';

export function ThermometerIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 50 50"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M25 33.3329C23.8493 33.3329 22.9166 34.2656 22.9166 35.4162C22.9166 36.5669 23.8493 37.4996 25 37.4996C26.1506 37.4996 27.0833 36.5669 27.0833 35.4162C27.0833 34.2656 26.1506 33.3329 25 33.3329ZM25 33.3329V12.5M25 35.4162L25.0148 35.431M33.3333 35.4162C33.3333 40.0187 29.6023 43.7496 25 43.7496C20.3976 43.7496 16.6666 40.0187 16.6666 35.4162C16.6666 33.3029 17.4534 31.3731 18.75 29.9042V12.5C18.75 9.04823 21.5481 6.25 25 6.25C28.4518 6.25 31.25 9.04823 31.25 12.5V29.9042C32.5466 31.3731 33.3333 33.3029 33.3333 35.4162Z"
        stroke="currentColor"
        stroke-width="4.16667"
        stroke-linecap="round"
        stroke-linejoin="round"
        xmlns="http://www.w3.org/2000/svg"
      />
    </svg>
  );
}

export default ThermometerIcon;
