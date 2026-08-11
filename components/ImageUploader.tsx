"use client";

import { useRef, useState } from "react";
import ViewfinderFrame from "./ViewfinderFrame";
import { compressImage } from "@/lib/image-compress";

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE_MB = 20; // pre-compression cap — the actual upload gets downscaled well below this

interface ImageUploaderProps {
  label: string;
  hint?: string;
  file: File | null;
  previewUrl: string | null;
  onSelect: (file: File, previewUrl: string) => void;
  onClear: () => void;
  disabled?: boolean;
}

export default function ImageUploader({
  label,
  hint,
  file,
  previewUrl,
  onSelect,
  onClear,
  disabled = false,
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);

  async function handleFiles(fileList: FileList | null) {
    setLocalError(null);
    const selected = fileList?.[0];
    if (!selected) return;

    if (!ACCEPTED_TYPES.includes(selected.type)) {
      setLocalError("รองรับเฉพาะไฟล์ JPG, PNG หรือ WEBP");
      return;
    }
    if (selected.size > MAX_SIZE_MB * 1024 * 1024) {
      setLocalError(`ไฟล์ต้องมีขนาดไม่เกิน ${MAX_SIZE_MB}MB`);
      return;
    }
    if (selected.size === 0) {
      setLocalError("ไฟล์ว่างเปล่าหรือเสียหาย");
      return;
    }

    setIsCompressing(true);
    try {
      // Downscale/re-encode before upload — keeps requests well under
      // hosting-platform body-size limits (e.g. Vercel's 4.5MB) without
      // asking the user to manually resize their photos.
      const optimized = await compressImage(selected);
      const url = URL.createObjectURL(optimized);
      onSelect(optimized, url);
    } finally {
      setIsCompressing(false);
    }
  }

  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between">
        <span className="text-sm font-semibold text-ink">{label}</span>
        {hint && <span className="text-xs text-ink-soft">{hint}</span>}
      </div>

      <div
        className={`relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-lg border border-line bg-surface ${
          disabled ? "opacity-50" : ""
        }`}
      >
        {isCompressing ? (
          <p className="eyebrow animate-pulse">กำลังเตรียมภาพ...</p>
        ) : previewUrl ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={previewUrl} alt={`ตัวอย่าง ${label}`} className="h-full w-full object-cover" />
            <ViewfinderFrame active />
            {!disabled && (
              <button
                type="button"
                onClick={onClear}
                className="absolute right-2 top-2 rounded-full bg-ink/70 px-2.5 py-1 text-xs font-medium text-white backdrop-blur transition hover:bg-ink"
              >
                ลบ
              </button>
            )}
          </>
        ) : (
          <>
            <ViewfinderFrame />
            <button
              type="button"
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
              className="z-10 flex flex-col items-center gap-2 px-4 text-center text-ink-soft transition hover:text-scan disabled:cursor-not-allowed"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full border border-ink-soft/40">
                <CameraIcon />
              </span>
              <span className="text-sm font-medium">ถ่ายรูป / อัปโหลด</span>
            </button>
          </>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        className="hidden"
        disabled={disabled || isCompressing}
        onChange={(e) => handleFiles(e.target.files)}
      />

      {localError && <p className="mt-1.5 text-xs font-medium text-fail">{localError}</p>}
      {file && !localError && (
        <p className="mt-1.5 truncate font-mono text-xs text-ink-soft">
          {file.name} · {(file.size / 1024).toFixed(0)} KB
        </p>
      )}
    </div>
  );
}

function CameraIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M4 8.5C4 7.67157 4.67157 7 5.5 7H7.5L8.5 5H15.5L16.5 7H18.5C19.3284 7 20 7.67157 20 8.5V17.5C20 18.3284 19.3284 19 18.5 19H5.5C4.67157 19 4 18.3284 4 17.5V8.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="13" r="3.25" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}
