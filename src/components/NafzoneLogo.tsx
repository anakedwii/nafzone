"use client";

export function NafzoneLogo({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="nafzone logo"
    >
      <rect x="3" y="4" width="6.5" height="24" rx="3.25" fill="currentColor" />
      <rect x="22.5" y="4" width="6.5" height="24" rx="3.25" fill="#0e9b8b" />
      <path
        d="M6.5 7.5L25.5 24.5"
        stroke="#0e9b8b"
        strokeWidth="6.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
