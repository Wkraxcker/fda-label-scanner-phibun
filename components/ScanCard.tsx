import type { ReactNode } from "react";

interface ScanCardProps {
  index: string; // e.g. "01"
  title: string;
  description?: string;
  optional?: boolean;
  children: ReactNode;
}

export default function ScanCard({ index, title, description, optional, children }: ScanCardProps) {
  return (
    <div className="rounded-xl border border-line bg-surface p-4 shadow-sm sm:p-5">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <div className="eyebrow flex items-center gap-2">
            <span>{index}</span>
            <span className="h-px w-4 bg-ink-soft/30" />
            <span>{title}</span>
          </div>
          {description && <p className="mt-1 text-xs text-ink-soft">{description}</p>}
        </div>
        {optional && (
          <span className="shrink-0 rounded-full bg-paper px-2 py-0.5 text-[11px] font-medium text-ink-soft">
            ไม่บังคับ
          </span>
        )}
      </div>
      {children}
    </div>
  );
}
