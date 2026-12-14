/**
 * Static positioning guide. It is a fixed overlay to help framing and does not
 * represent face detection, lip tracking or any model output.
 */
export function FaceGuide() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className="size-full">
        <ellipse
          cx="800"
          cy="430"
          rx="210"
          ry="290"
          fill="none"
          className="stroke-stage-foreground/55"
          strokeWidth="2.5"
          strokeDasharray="10 12"
        />
        <rect
          x="690"
          y="545"
          width="220"
          height="96"
          rx="48"
          fill="none"
          className="stroke-stage-foreground/80"
          strokeWidth="2.5"
        />
      </svg>
      <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-stage/70 px-2.5 py-1 text-[11px] font-medium text-stage-foreground">
        Positioning guide · keep your lips inside the lower outline
      </span>
    </div>
  );
}
