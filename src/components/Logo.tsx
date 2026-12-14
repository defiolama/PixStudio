export default function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden>
      <circle cx="18" cy="18" r="18" fill="#ffffff" />
      <path d="M18 4C21.5 4 25 5.5 27.5 8L18 18V4Z" fill="#c4b5fd" />
      <path d="M27.5 8C30.5 11 32 14.5 32 18H18L27.5 8Z" fill="#a78bfa" />
      <path d="M32 18C32 21.5 30.5 25 27.5 27.5L18 18H32Z" fill="#8b5cf6" />
      <path d="M27.5 27.5C25 30.5 21.5 32 18 32V18L27.5 27.5Z" fill="#7c3aed" />
      <path d="M18 32C14.5 32 11 30.5 8.5 28L18 18V32Z" fill="#9333ea" />
      <path d="M8.5 28C5.5 25 4 21.5 4 18H18L8.5 28Z" fill="#a855f7" />
      <path d="M4 18C4 14.5 5.5 11 8.5 8.5L18 18H4Z" fill="#c084fc" />
      <path d="M8.5 8.5C11 5.5 14.5 4 18 4V18L8.5 8.5Z" fill="#d8b4fe" />
      <circle cx="18" cy="18" r="5" fill="#ffffff" />
    </svg>
  );
}
