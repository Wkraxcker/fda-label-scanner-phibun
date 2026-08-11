import { ERROR_MESSAGES, type AnalyzeErrorCode } from "@/types/scan";

interface ErrorStateProps {
  code: AnalyzeErrorCode;
  onRetry: () => void;
}

export default function ErrorState({ code, onRetry }: ErrorStateProps) {
  const copy = ERROR_MESSAGES[code];

  return (
    <div className="flex flex-col items-center gap-4 rounded-xl border border-fail/30 bg-fail-soft px-6 py-10 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-fail text-fail">
        <WarningIcon />
      </span>
      <div>
        <p className="text-base font-semibold text-ink">{copy.title}</p>
        <p className="mt-1 max-w-xs text-sm text-ink-soft">{copy.description}</p>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-ink/90"
      >
        ลองอีกครั้ง
      </button>
    </div>
  );
}

function WarningIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M12 9V13.5M12 17H12.01M10.29 3.86L1.82 18C1.64 18.32 1.55 18.68 1.56 19.05C1.57 19.42 1.68 19.77 1.87 20.08C2.06 20.39 2.34 20.65 2.66 20.83C2.99 21 3.35 21.09 3.72 21.09H20.28C20.65 21.09 21.01 21 21.34 20.83C21.66 20.65 21.94 20.39 22.13 20.08C22.32 19.77 22.43 19.42 22.44 19.05C22.45 18.68 22.36 18.32 22.18 18L13.71 3.86C13.53 3.56 13.27 3.32 12.97 3.15C12.67 2.98 12.34 2.89 12 2.89C11.66 2.89 11.33 2.98 11.03 3.15C10.73 3.32 10.47 3.56 10.29 3.86Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
