/** Thin neon shapes in the page's corners, behind the wheel. */
export function Backdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <Arcs className="top-0 left-0" />
      <Arcs className="right-0 bottom-0 rotate-180" />
      <Angles className="top-0 right-0" />
      <Angles className="bottom-0 left-0 rotate-180" />
    </div>
  );
}

const CORNER = "absolute w-[clamp(9rem,26vw,28rem)]";

/** Drawn for the top left corner. */
function Arcs({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 400 400"
      fill="none"
      strokeWidth="2"
      className={`${CORNER} ${className}`}
    >
      <path d="M0 0H170A170 170 0 0 1 0 170Z" fill="#120e24" />
      <path d="M170 0A170 170 0 0 1 0 170" stroke="#00f5d4" opacity="0.7" />
      <path d="M205 0A205 205 0 0 1 0 205" stroke="#00f5d4" opacity="0.25" />
      <path d="M0 0H85A85 85 0 0 1 0 85Z" fill="#9b5de5" opacity="0.35" />
      {/* On phones, these would be behind the text at the bottom. */}
      <g className="max-sm:hidden">
        <path d="m262 34 26 45h-52Z" stroke="#fee440" opacity="0.7" />
        <path d="M340 24v20M330 34h20" stroke="#00bbf9" />
      </g>
      <circle cx="46" cy="268" r="16" stroke="#ff007f" opacity="0.8" />
      <path d="M24 340v20M14 350h20" stroke="#00bbf9" />
    </svg>
  );
}

/** Drawn for the top right corner. */
function Angles({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 400 400"
      fill="none"
      strokeWidth="2"
      className={`${CORNER} ${className}`}
    >
      <path d="M210 0H400V190Z" fill="#120e24" />
      <path d="M210 0 400 190" stroke="#ff007f" opacity="0.7" />
      <path d="M170 0 400 230" stroke="#ff007f" opacity="0.25" />
      <path d="M310 0H400V90Z" fill="#00bbf9" opacity="0.3" />
      <path
        d="m120 28 18 18-18 18-18-18Z"
        stroke="#00f5d4"
        opacity="0.7"
        className="max-sm:hidden"
      />
      <path
        d="M350 280h.01M374 280h.01M350 304h.01M374 304h.01M350 328h.01M374 328h.01"
        stroke="#fee440"
        strokeWidth="5"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  );
}
