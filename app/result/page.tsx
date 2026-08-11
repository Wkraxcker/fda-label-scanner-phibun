"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import ScoreCard from "@/components/ScoreCard";
import ResultDetails from "@/components/ResultDetails";
import type { ScanResult } from "@/types/scan";
import { CATEGORY_LABELS } from "@/types/scan";
import { SCAN_RESULT_STORAGE_KEY } from "@/lib/client-storage";

const FOOD_SUBTITLE = "คะแนนโภชนาการโดยรวมจากข้อมูลบนฉลากที่อ่านได้ — ไม่ใช่คำแนะนำทางการแพทย์เฉพาะบุคคล";
const GENERIC_SUBTITLE = "คะแนนความสมบูรณ์และความน่าเชื่อถือของข้อมูลฉลาก — ไม่ใช่คะแนนความปลอดภัยของผลิตภัณฑ์";

export default function ResultPage() {
  const [result, setResult] = useState<ScanResult | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const raw = sessionStorage.getItem(SCAN_RESULT_STORAGE_KEY);
    if (raw) {
      try {
        setResult(JSON.parse(raw) as ScanResult);
      } catch {
        setResult(null);
      }
    }
    setLoaded(true);
  }, []);

  if (loaded && !result) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-sm text-ink-soft">ไม่พบผลการตรวจสอบ กรุณาเริ่มการตรวจสอบใหม่</p>
        <Link href="/scan" className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white">
          เริ่มตรวจสอบ
        </Link>
      </main>
    );
  }

  if (!result) {
    return null; // brief hydration flash while sessionStorage is read
  }

  const subtitle = result.category === "FOOD" ? FOOD_SUBTITLE : GENERIC_SUBTITLE;

  return (
    <main className="mx-auto min-h-screen max-w-md px-6 py-8">
      <div className="mb-4 flex items-center gap-3">
        <Link href="/scan" className="text-ink-soft transition hover:text-ink" aria-label="ตรวจสอบใหม่">
          <BackIcon />
        </Link>
        <h1 className="text-lg font-semibold text-ink">ผลการตรวจสอบ</h1>
      </div>

      {result.level !== "product_mismatch" && (
        <div className="mb-3 flex items-center gap-2">
          <span className="eyebrow rounded-full border border-line bg-surface px-2.5 py-1 text-scan">
            {CATEGORY_LABELS[result.category]}
          </span>
        </div>
      )}

      <div className="animate-fade-up rounded-xl border border-line bg-surface p-6">
        <ScoreCard score={result.score} trafficLight={result.trafficLight} levelLabel={result.levelLabel} subtitle={subtitle} />
      </div>

      <div className="animate-fade-up mt-4">
        <ResultDetails result={result} />
      </div>

      <div className="mt-6 flex flex-col gap-2 pb-8">
        <Link
          href="/scan"
          className="flex items-center justify-center rounded-full bg-ink px-6 py-4 text-sm font-semibold text-white transition hover:bg-ink/90"
        >
          ตรวจสอบผลิตภัณฑ์อื่น
        </Link>
        <p className="mt-2 text-center text-[11px] leading-relaxed text-ink-soft">
          ผลลัพธ์นี้เป็นการประเมินข้อมูลบนฉลากด้วย AI เพื่อการศึกษาเท่านั้น ไม่ใช่การรับรองความปลอดภัยของผลิตภัณฑ์
          ไม่ใช่คำแนะนำทางการแพทย์ และไม่ใช่การรับรองจากสำนักงานคณะกรรมการอาหารและยา
        </p>
      </div>
    </main>
  );
}

function BackIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M15 18L9 12L15 6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
