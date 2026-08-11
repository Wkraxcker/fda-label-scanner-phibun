import type { ScanUIState } from "@/types/scan";

interface LoadingStateProps {
  state: ScanUIState;
  previewUrl?: string | null;
}

const STATE_COPY: Partial<Record<ScanUIState, { title: string; sub: string }>> = {
  UPLOADING: { title: "กำลังอัปโหลดภาพ", sub: "กำลังส่งภาพไปยังระบบ..." },
  ANALYZING: { title: "AI กำลังอ่านฉลาก", sub: "กำลังอ่านชื่อผลิตภัณฑ์ เลข อย. และส่วนประกอบ..." },
  VALIDATING: { title: "กำลังตรวจสอบข้อมูล", sub: "กำลังตรวจสอบความถูกต้องของข้อมูลที่อ่านได้..." },
};

export default function LoadingState({ state, previewUrl }: LoadingStateProps) {
  const copy = STATE_COPY[state] ?? STATE_COPY.ANALYZING!;

  return (
    <div className="flex flex-col items-center gap-6 py-10 text-center" role="status" aria-live="polite">
      <div className="relative h-56 w-44 overflow-hidden rounded-lg border border-line bg-surface">
        {previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={previewUrl} alt="" className="h-full w-full object-cover opacity-90" />
        ) : (
          <div className="h-full w-full bg-paper" />
        )}
        <div className="absolute inset-0 overflow-hidden">
          <div className="animate-scanline absolute left-0 right-0 top-0 h-8 bg-gradient-to-b from-scan/0 via-scan/25 to-scan/0" />
          <div className="animate-scanline absolute left-0 right-0 top-0 h-[2px] bg-scan shadow-[0_0_8px_theme(colors.scan.DEFAULT)]" />
        </div>
      </div>

      <div>
        <p className="text-base font-semibold text-ink">{copy.title}</p>
        <p className="mt-1 text-sm text-ink-soft">{copy.sub}</p>
      </div>
    </div>
  );
}
