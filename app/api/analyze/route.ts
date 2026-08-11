import { NextRequest, NextResponse } from "next/server";
import { analyzeLabelImages, GeminiAIError, GeminiAPIError, type ImagePart } from "@/lib/gemini";
import { computeScanResult } from "@/lib/scoring";
import { hasValidImageSignature, validateImageFile, isCategoryConfident, MAX_TOTAL_REQUEST_BYTES } from "@/lib/validation";
import type { AnalyzeApiResponse, AnalyzeErrorCode, GeminiLabelData } from "@/types/scan";

export const runtime = "nodejs";
export const maxDuration = 60; // Gemini vision calls can take longer than the 10s platform default

const SLOT_KEYS = ["product", "label", "registrationNumber"] as const;

function errorResponse(code: AnalyzeErrorCode, message: string, httpStatus: number) {
  const body: AnalyzeApiResponse = { status: "error", code, message };
  return NextResponse.json(body, { status: httpStatus });
}

export async function POST(req: NextRequest) {
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return errorResponse("VALIDATION_ERROR", "ไม่สามารถอ่านข้อมูลที่ส่งมาได้", 400);
  }

  // ---- 1. Collect + validate whichever image slots were actually sent ----
  const files: File[] = [];
  for (const key of SLOT_KEYS) {
    const value = formData.get(key);
    if (value instanceof File && value.size > 0) {
      files.push(value);
    }
  }

  if (files.length === 0) {
    return errorResponse("FILE_INVALID", "กรุณาอัปโหลดภาพอย่างน้อย 1 รูป", 400);
  }

  const totalBytes = files.reduce((sum, f) => sum + f.size, 0);
  if (totalBytes > MAX_TOTAL_REQUEST_BYTES) {
    return errorResponse(
      "FILE_INVALID",
      "ขนาดรวมของภาพทั้งหมดใหญ่เกินไป กรุณาลดจำนวนภาพหรือใช้ภาพที่มีขนาดเล็กลง",
      413
    );
  }

  const imageParts: ImagePart[] = [];
  for (const file of files) {
    const fileCheck = validateImageFile(file);
    if (!fileCheck.valid) {
      return errorResponse("FILE_INVALID", fileCheck.error ?? "ไฟล์ไม่ถูกต้อง", 400);
    }

    let arrayBuffer: ArrayBuffer;
    try {
      arrayBuffer = await file.arrayBuffer();
    } catch {
      return errorResponse("FILE_INVALID", "ไม่สามารถอ่านไฟล์ภาพได้ ไฟล์อาจเสียหาย", 400);
    }

    const bytes = new Uint8Array(arrayBuffer);
    if (!hasValidImageSignature(bytes)) {
      return errorResponse("FILE_INVALID", "ไฟล์นี้ไม่ใช่ไฟล์ภาพที่ถูกต้อง หรือไฟล์เสียหาย", 400);
    }

    imageParts.push({
      base64: Buffer.from(bytes).toString("base64"),
      mimeType: file.type,
    });
  }

  // ---- 2. Ask Gemini to read the images (structured data + classification, no score) --
  let geminiData: Awaited<ReturnType<typeof analyzeLabelImages>>;
  try {
    geminiData = await analyzeLabelImages(imageParts);
  } catch (err) {
    if (err instanceof GeminiAIError) {
      return errorResponse("AI_ERROR", "ไม่สามารถวิเคราะห์ภาพได้ กรุณาลองถ่ายภาพใหม่ให้ชัดขึ้น", 502);
    }
    if (err instanceof GeminiAPIError) {
      return errorResponse("API_ERROR", "ระบบวิเคราะห์ขัดข้องชั่วคราว กรุณาลองใหม่อีกครั้ง", 502);
    }
    return errorResponse("API_ERROR", "เกิดข้อผิดพลาดที่ไม่คาดคิด กรุณาลองใหม่อีกครั้ง", 500);
  }

  // ---- 3. If the image was essentially unreadable, ask for a retake -------
  const nothingExtracted =
    geminiData.productName.trim() === "" &&
    geminiData.registrationNumber.trim() === "" &&
    geminiData.manufacturer.trim() === "" &&
    geminiData.ingredients.length === 0;

  if (!geminiData.imageQuality.isReadable && nothingExtracted) {
    return errorResponse("IMAGE_UNREADABLE", "ภาพไม่ชัดพอ กรุณาถ่ายภาพฉลากใหม่", 422);
  }

  // ---- 4. If we can't confidently classify the product, don't guess a ------
  //         scoring engine to run — ask the user to retake/clarify instead.
  const labelData: GeminiLabelData = geminiData;
  if (!isCategoryConfident(labelData)) {
    return errorResponse(
      "LOW_CONFIDENCE_CATEGORY",
      "ไม่สามารถระบุประเภทผลิตภัณฑ์ได้อย่างมั่นใจ กรุณาตรวจสอบหรือถ่ายภาพใหม่",
      422
    );
  }

  // ---- 5. Score. This is deterministic application code, not the AI. ------
  const result = computeScanResult(labelData, imageParts.length);

  const body: AnalyzeApiResponse = { status: "success", result };
  return NextResponse.json(body, { status: 200 });
}
