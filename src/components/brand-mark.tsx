export function DropletIcon({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path
        d="M24 4c0 0 14 14.2 14 23.2a14 14 0 1 1-28 0C10 18.2 24 4 24 4z"
        fill="#FF4D8D"
        stroke="#1B1530"
        strokeWidth="3"
      />
      <path d="M17 26c1.6-3.2 4.2-5.2 6.4-6.8" fill="none" stroke="#FFF3D6" strokeWidth="3" strokeLinecap="round" />
      <circle cx="31" cy="30" r="3.2" fill="#FFD23F" stroke="#1B1530" strokeWidth="2" />
    </svg>
  );
}

export function Wordmark({
  className = "text-[1.35rem] sm:text-[1.7rem]",
  invert = false,
}: {
  className?: string;
  invert?: boolean;
}) {
  return <span className={`${invert ? "wordmark wordmark-invert" : "wordmark"} ${className}`}>PLAYDROP</span>;
}
