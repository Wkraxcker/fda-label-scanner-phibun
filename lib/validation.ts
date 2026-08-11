import type { GeminiLabelData } from "@/types/scan";

/** ---- File validation ------------------------------------------------- */

export const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024; // 4MB per image after client-side compression
export const MIN_FILE_SIZE_BYTES = 100; // guards against empty / zero-byte files

/**
 * Combined cap across all images in one request. Set with headroom below
 * Vercel's hard 4.5MB Serverless Function request-body limit — if you deploy
 * elsewhere without that constraint, this can be raised freely.
 */
export const MAX_TOTAL_REQUEST_BYTES = 4 * 1024 * 1024; // 4MB total

export interface FileValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Validates a single uploaded image file: type, size, and "is this actually
 * a file at all" (empty / corrupted uploads). Runs on the server, where
 * `file` is a Web File/Blob obtained from FormData.
 */
export function validateImageFile(file: File): FileValidationResult {
  if (!file || file.size === 0) {
    return { valid: false, error: "ไม่พบไฟล์ภาพ หรือไฟล์ว่างเปล่า" };
  }
  if (file.size < MIN_FILE_SIZE_BYTES) {
    return { valid: false, error: "ไฟล์มีขนาดเล็กผิดปกติ อาจเป็นไฟล์เสียหาย" };
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return { valid: false, error: "ไฟล์มีขนาดใหญ่เกินไป (จำกัดไม่เกิน 4MB ต่อภาพ)" };
  }
  if (!ALLOWED_MIME_TYPES.includes(file.type as (typeof ALLOWED_MIME_TYPES)[number])) {
    return { valid: false, error: "รองรับเฉพาะไฟล์ภาพ JPG, PNG หรือ WEBP เท่านั้น" };
  }
  return { valid: true };
}

/**
 * Lightweight "is this really an image" check using magic-byte signatures.
 * This catches files that have an image extension/mime-type but are not
 * actually decodable images (renamed or corrupted files).
 */
export function hasValidImageSignature(bytes: Uint8Array): boolean {
  if (bytes.length < 12) return false;
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return true;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return true;
  // WEBP: "RIFF"...."WEBP"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  )
    return true;
  return false;
}

/** ---- Business validation ---------------------------------------------- */

/**
 * Below this confidence, we treat Gemini's registration-number read as
 * unverifiable — even if a string is present — and the registration
 * criterion scores 0 (see the per-category scoring engines in lib/scoring/).
 */
export const REGISTRATION_CONFIDENCE_THRESHOLD = 0.6;

/** A generic floor below which Gemini's own read of the image is untrustworthy. */
export const IMAGE_QUALITY_THRESHOLD = 0.35;

/**
 * Below this, we don't trust the classifier enough to run ANY category-
 * specific analysis — the API returns LOW_CONFIDENCE_CATEGORY and asks for a
 * retake rather than guessing which scoring rules to apply.
 */
export const CATEGORY_CONFIDENCE_THRESHOLD = 0.55;

/**
 * A very loose shape check for a registration/notification number (เลข อย. /
 * เลขทะเบียน / เลขที่จดแจ้ง), e.g. "10-1-12345-5" or "13-1-05678-1-0001". We
 * deliberately keep this loose: its only job is to reject obvious
 * non-numbers (sentences, empty strings), not to be an authoritative format
 * validator for any specific category's real numbering scheme.
 */
const REGISTRATION_NUMBER_PATTERN = /\d[\d-]{5,20}\d/;

export function isRegistrationNumberShapeValid(value: string): boolean {
  return REGISTRATION_NUMBER_PATTERN.test(value.trim());
}

/**
 * Decides whether the registration number Gemini reported can actually be
 * trusted and used for scoring. This function — not Gemini — has final
 * authority over that decision.
 */
export function isRegistrationNumberUsable(data: GeminiLabelData): boolean {
  const trimmed = data.registrationNumber.trim();
  if (trimmed.length === 0) return false;
  if (!isRegistrationNumberShapeValid(trimmed)) return false;
  if (data.registrationNumberConfidence < REGISTRATION_CONFIDENCE_THRESHOLD) return false;
  return true;
}

export function isImageQualityUsable(data: GeminiLabelData): boolean {
  return data.imageQuality.isReadable && data.imageQuality.confidence >= IMAGE_QUALITY_THRESHOLD;
}

/**
 * Is the product classification trustworthy enough to route into a
 * category-specific scoring engine? UNKNOWN never passes regardless of
 * confidence — there is no scoring engine for "we don't know what this is".
 */
export function isCategoryConfident(data: GeminiLabelData): boolean {
  if (data.classification.category === "UNKNOWN") return false;
  return data.classification.confidence >= CATEGORY_CONFIDENCE_THRESHOLD;
}

/**
 * Below this confidence, we do not trust a "sameProduct: false" verdict enough
 * to hard-fail the scan on it (avoids false positives from bad angles/lighting).
 */
export const PRODUCT_MISMATCH_CONFIDENCE_THRESHOLD = 0.5;

/**
 * Cross-image consistency gate: when more than one image was submitted, do
 * the product photo and the label/registration-number photo actually appear
 * to be the SAME physical product? If Gemini is reasonably confident they
 * are not, the scan is untrustworthy regardless of how complete the
 * individual fields look — a real registration number photographed next to
 * an unrelated product must NOT score as if it verified that product.
 */
export function isProductConsistent(data: GeminiLabelData, imageCount: number): boolean {
  if (imageCount <= 1) return true; // nothing to cross-check against
  const { sameProduct, confidence } = data.productConsistency;
  if (sameProduct) return true;
  return confidence < PRODUCT_MISMATCH_CONFIDENCE_THRESHOLD;
}

/** Does the label appear to have any usable Nutrition Facts data at all? */
export function isNutritionDataUsable(data: GeminiLabelData): boolean {
  return data.nutritionFacts.found;
}
