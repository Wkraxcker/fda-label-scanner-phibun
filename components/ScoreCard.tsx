import type { TrafficLight } from "@/types/scan";

interface ScoreCardProps {
  score: number;
  trafficLight: TrafficLight;
  levelLabel: string;
  /** Short disclaimer under the badge — differs for FOOD (nutrition) vs. other categories. */
  subtitle: string;
}

const TRAFFIC_STYLES: Record<TrafficLight, { ring: string; text: string; soft: string; dot: string }> = {
  green: { ring: "stroke-verify", text: "text-verify", soft: "bg-verify-soft", dot: "bg-verify" },
  yellow: { ring: "stroke-warn", text: "text-warn", soft: "bg-warn-soft", dot: "bg-warn" },
  red: { ring: "stroke-fail", text: "text-fail", soft: "bg-fail-soft", dot: "bg-fail" },
};

const RADIUS = 70;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function ScoreCard({ score, trafficLight, levelLabel, subtitle }: ScoreCardProps) {
  const styles = TRAFFIC_STYLES[trafficLight];
  const progress = Math.max(0, Math.min(100, score)) / 100;
  const dashOffset = CIRCUMFERENCE * (1 - progress);

  return (
    <div className="flex flex-col items-center gap-4 py-2">
      <div className="relative h-44 w-44 shrink-0 -rotate-3">
        <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
          <circle cx="80" cy="80" r={RADIUS} strokeWidth="10" className="fill-none stroke-line" />
          <circle
            cx="80"
            cy="80"
            r={RADIUS}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
            className={`fill-none transition-[stroke-dashoffset] duration-700 ease-out ${styles.ring}`}
          />
        </svg>
        <div className="absolute inset-0 flex rotate-3 flex-col items-center justify-center">
          <span className="font-mono text-4xl font-semibold text-ink">{score}</span>
          <span className="font-mono text-xs text-ink-soft">/ 100</span>
        </div>
      </div>

      <span className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold ${styles.soft} ${styles.text}`}>
        <span className={`h-2 w-2 rounded-full ${styles.dot}`} aria-hidden="true" />
        {levelLabel}
      </span>

      <p className="max-w-xs text-center text-xs leading-relaxed text-ink-soft">{subtitle}</p>
    </div>
  );
}
