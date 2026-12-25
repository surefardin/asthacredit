interface LogoProps {
  size?: number;
  light?: boolean;
}

export function Logo({ size = 34, light = false }: LogoProps) {
  const bg = light ? '#FFFFFF' : '#102B50';
  const stroke = light ? '#102B50' : '#FFFFFF';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="36" height="36" rx="10" fill={bg} />
      <path
        d="M18 7.5L27 11.2V17.4C27 23.1 23.1 27.6 18 29C12.9 27.6 9 23.1 9 17.4V11.2L18 7.5Z"
        stroke={stroke}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M14.2 18.4L16.9 21.1L22.2 15.3"
        stroke="#16A36A"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
