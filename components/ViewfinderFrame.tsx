interface ViewfinderFrameProps {
  active?: boolean; // teal + slightly thicker while this slot has an image / is being analyzed
  className?: string;
}

const CORNER_BASE = "absolute h-5 w-5 border-ink-soft/40 transition-colors";

/**
 * Four independent L-shaped corner brackets, like a camera/scanner viewfinder.
 * Purely decorative — sits absolutely inside a `relative` parent.
 */
export default function ViewfinderFrame({ active = false, className = "" }: ViewfinderFrameProps) {
  const color = active ? "border-scan" : "border-ink-soft/40";
  return (
    <div className={`pointer-events-none absolute inset-2 ${className}`} aria-hidden="true">
      <div className={`${CORNER_BASE} ${color} left-0 top-0 border-l-2 border-t-2`} />
      <div className={`${CORNER_BASE} ${color} right-0 top-0 border-r-2 border-t-2`} />
      <div className={`${CORNER_BASE} ${color} bottom-0 left-0 border-b-2 border-l-2`} />
      <div className={`${CORNER_BASE} ${color} bottom-0 right-0 border-b-2 border-r-2`} />
    </div>
  );
}
