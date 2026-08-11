"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import ScanCard from "@/components/ScanCard";
import ImageUploader from "@/components/ImageUploader";
import LoadingState from "@/components/LoadingState";
import ErrorState from "@/components/ErrorState";
import type { AnalyzeApiResponse, AnalyzeErrorCode, ImageSlotKey, ScanUIState } from "@/types/scan";
import { SCAN_RESULT_STORAGE_KEY } from "@/lib/client-storage";

interface SlotState {
  file: File | null;
  previewUrl: string | null;
}

const EMPTY_SLOTS: Record<ImageSlotKey, SlotState> = {
  product: { file: null, previewUrl: null },
  label: { file: null, previewUrl: null },
  registrationNumber: { file: null, previewUrl: null },
};

export default function ScanPage() {
  const router = useRouter();
  const [slots, setSlots] = useState<Record<ImageSlotKey, SlotState>>(EMPTY_SLOTS);
  const [uiState, setUiState] = useState<ScanUIState>("IDLE");
  const [errorCode, setErrorCode] = useState<AnalyzeErrorCode | null>(null);

  const hasAnyImage = Object.values(slots).some((s) => s.file !== null);
  const firstPreview = Object.values(slots).find((s) => s.previewUrl)?.previewUrl ?? null;
  const isBusy = uiState === "UPLOADING" || uiState === "ANALYZING" || uiState === "VALIDATING";

  function setSlot(key: ImageSlotKey, file: File, previewUrl: string) {
    setSlots((prev) => ({ ...prev, [key]: { file, previewUrl } }));
  }

  function clearSlot(key: ImageSlotKey) {
    setSlots((prev) => {
      if (prev[key].previewUrl) URL.revokeObjectURL(prev[key].previewUrl!);
      return { ...prev, [key]: { file: null, previewUrl: null } };
    });
  }

  async function handleAnalyze() {
    if (!hasAnyImage || isBusy) return;
    setErrorCode(null);
    setUiState("UPLOADING");

    const formData = new FormData();
    (Object.keys(slots) as ImageSlotKey[]).forEach((key) => {
      const file = slots[key].file;
      if (file) formData.append(key, file);
    });

    try {
      setUiState("ANALYZING");
      const res = await fetch("/api/analyze", { method: "POST", body: formData });

      setUiState("VALIDATING");
      const json: AnalyzeApiResponse = await res.json();

      if (json.status === "error") {
        setErrorCode(json.code);
        setUiState("ERROR");
        return;
      }

      sessionStorage.setItem(SCAN_RESULT_STORAGE_KEY, JSON.stringify(json.result));
      setUiState("SUCCESS");
      router.push("/result");
    } catch {
      setErrorCode("API_ERROR");
      setUiState("ERROR");
    }
  }

  function handleRetry() {
    setErrorCode(null);
    setUiState("IDLE");
  }

  return (
    <main className="mx-auto min-h-screen max-w-md px-6 py-8">
      <div className="mb-6 flex items-center gap-3">
        <Link href="/" className="text-ink-soft transition hover:text-ink" aria-label="กลับหน้าแรก">
          <BackIcon />
        </Link>
        <h1 className="text-lg font-semibold text-ink">ถ่ายภาพเพื่อตรวจสอบ</h1>
      </div>

      {uiState === "ERROR" && errorCode ? (
        <ErrorState code={errorCode} onRetry={handleRetry} />
      ) : isBusy ? (
        <LoadingState state={uiState} previewUrl={firstPreview} />
      ) : (
        <>
          <p className="mb-5 text-sm leading-relaxed text-ink-soft">
            รองรับอาหาร ยา เครื่องสำอาง ผลิตภัณฑ์ใช้กับร่างกาย และอุปกรณ์ทางการแพทย์ — ระบบจะจำแนกประเภทให้อัตโนมัติ
            ถ่ายอย่างน้อย 1 ภาพ หากภาพเดียวมีข้อมูลครบก็ใช้ภาพเดียวได้
            กรุณาถ่ายภาพของ<strong className="text-ink">สินค้าชิ้นเดียวกันทั้งหมด</strong> ระบบจะตรวจสอบว่าภาพที่ส่งมาตรงกันหรือไม่
          </p>

          <div className="flex flex-col gap-4">
            <ScanCard index="01" title="รูปผลิตภัณฑ์">
              <ImageUploader
                label="รูปผลิตภัณฑ์"
                file={slots.product.file}
                previewUrl={slots.product.previewUrl}
                onSelect={(f, u) => setSlot("product", f, u)}
                onClear={() => clearSlot("product")}
              />
            </ScanCard>

            <ScanCard index="02" title="รูปฉลาก" optional>
              <ImageUploader
                label="รูปฉลาก"
                file={slots.label.file}
                previewUrl={slots.label.previewUrl}
                onSelect={(f, u) => setSlot("label", f, u)}
                onClear={() => clearSlot("label")}
              />
            </ScanCard>

            <ScanCard
              index="03"
              title="รูปเลขทะเบียน/เลข อย."
              optional
              description="ควรถ่ายให้เห็นตัวเลขชัดเจน"
            >
              <ImageUploader
                label="รูปเลขทะเบียน/เลข อย."
                file={slots.registrationNumber.file}
                previewUrl={slots.registrationNumber.previewUrl}
                onSelect={(f, u) => setSlot("registrationNumber", f, u)}
                onClear={() => clearSlot("registrationNumber")}
              />
            </ScanCard>
          </div>

          <button
            type="button"
            disabled={!hasAnyImage}
            onClick={handleAnalyze}
            className="mt-6 w-full rounded-full bg-ink px-6 py-4 text-sm font-semibold text-white transition hover:bg-ink/90 disabled:cursor-not-allowed disabled:bg-ink-soft/30 disabled:text-ink-soft"
          >
            วิเคราะห์
          </button>
        </>
      )}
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
