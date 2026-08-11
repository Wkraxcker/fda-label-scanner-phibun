/**
 * Shared types for the FDA/Registration Label Scanner flow.
 *
 * Flow: Image -> Gemini (raw JSON: classification + structured data) ->
 *       validated GeminiLabelData -> category-specific Scoring Engine ->
 *       ScanResult (what the UI renders)
 */

/** The three image slots a user can fill. A single image may satisfy all three. */
export type ImageSlotKey = "product" | "label" | "registrationNumber";

export interface ImageSlot {
  key: ImageSlotKey;
  label: string;
  file: File | null;
  previewUrl: string | null;
}

/**
 * Every product category the classifier can assign. UNKNOWN means Gemini
 * genuinely could not tell — it is never used to attempt scoring.
 */
export type ProductCategory =
  | "FOOD"
  | "MEDICINE"
  | "COSMETIC"
  | "BODY_PRODUCT"
  | "MEDICAL_DEVICE"
  | "OTHER"
  | "UNKNOWN";

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  FOOD: "อาหาร",
  MEDICINE: "ยา",
  COSMETIC: "เครื่องสำอาง",
  BODY_PRODUCT: "ผลิตภัณฑ์ที่ใช้กับร่างกาย",
  MEDICAL_DEVICE: "อุปกรณ์ทางการแพทย์",
  OTHER: "ผลิตภัณฑ์อื่นๆ ที่มีเลขทะเบียน/เลข อย.",
  UNKNOWN: "ไม่ทราบประเภท",
};

export interface ClassificationResult {
  category: ProductCategory;
  confidence: number; // 0..1
}

/** Nutrition Facts values, always reported PER SERVING (never per package). */
export interface NutritionPerServing {
  energyKcal: number | null;
  totalFatG: number | null;
  saturatedFatG: number | null;
  sugarG: number | null;
  sodiumMg: number | null;
  proteinG: number | null;
  carbohydrateG: number | null;
}

export interface NutritionFacts {
  /** Did the label appear to have a readable Nutrition Facts panel at all? */
  found: boolean;
  servingSizeAmount: number | null;
  servingSizeUnit: string | null; // e.g. "g", "ml"
  servingsPerPackage: number | null;
  perServing: NutritionPerServing;
}

/**
 * The strict shape we require from Gemini after JSON parsing + schema validation.
 * Gemini NEVER supplies a final score, traffic light, or safety verdict —
 * only structured observations about the image(s).
 */
export interface GeminiLabelData {
  productName: string;
  brand: string;
  classification: ClassificationResult;
  registrationNumber: string; // เลข อย. / เลขทะเบียน / เลขที่จดแจ้ง — generalized across categories
  registrationNumberConfidence: number; // 0..1
  ingredients: string[];
  manufacturer: string;
  usage: string; // วิธีใช้ / intended use
  netContent: string; // ปริมาณสุทธิ
  labelInformation: {
    hasProductName: boolean;
    hasIngredients: boolean;
    hasManufacturer: boolean;
    hasUsage: boolean;
    hasWarnings: boolean;
  };
  imageQuality: {
    isReadable: boolean;
    confidence: number; // 0..1
  };
  /**
   * Cross-image check: when more than one image is submitted, does the
   * product photo appear to be the SAME physical product as the label /
   * registration-number photo? For a single-image scan this is not
   * applicable and Gemini is instructed to report sameProduct=true.
   */
  productConsistency: {
    sameProduct: boolean;
    confidence: number; // 0..1
    notes: string;
  };
  /** Only meaningfully populated when classification.category === "FOOD". */
  nutritionFacts: NutritionFacts;
  warnings: string[];
  unknownFields: string[];
}

/** One line item in the "why this score" breakdown shown on the result page. */
export interface ScoreReason {
  label: string;
  status: "pass" | "warn" | "fail";
  points: number;
  maxPoints: number;
}

/**
 * Score tiers are shared across every category (same 80/60 cutoffs) so the
 * whole app has one consistent vocabulary. `product_mismatch` is a hard gate
 * that bypasses tiering entirely — it is never produced by levelFromScore(),
 * only by the product-consistency check itself.
 */
export type ScoreTier = "good" | "moderate" | "review";
export type ScoreLevel = ScoreTier | "product_mismatch";

export type TrafficLight = "green" | "yellow" | "red";

export interface NutritionNutrientView {
  key: "fat" | "saturatedFat" | "sugar" | "sodium";
  label: string;
  value: number | null;
  unit: string;
  light: TrafficLight | null; // null = could not be read/evaluated
  /** Human-readable reference range for this nutrient, e.g. "เขียว ≤3g · เหลือง 3–10g · แดง >10g" */
  thresholdLabel: string;
}

export interface NutritionInfoView {
  found: boolean;
  servingSizeLabel: string | null; // e.g. "30 g" — always PER SERVING, labeled as such in the UI
  servingsPerPackage: number | null;
  nutrients: NutritionNutrientView[]; // fat / saturated fat / sugar / sodium — the 4 traffic-lit nutrients
  energyKcal: number | null; // informational only, no traffic light
  proteinG: number | null; // informational only, no traffic light
  carbohydrateG: number | null; // informational only, no traffic light
  packageTotalNote: string | null; // optional "whole package" reference, clearly separate from per-serving values
}

export interface ScanResult {
  category: ProductCategory;
  categoryConfidence: number;
  score: number; // 0..100
  level: ScoreLevel;
  levelLabel: string;
  trafficLight: TrafficLight;
  reasons: ScoreReason[];
  data: {
    productName: string | null;
    brand: string | null;
    registrationNumber: string | null;
    manufacturer: string | null;
    ingredients: string[];
    usage: string | null;
    netContent: string | null;
  };
  /** Populated only for category === "FOOD"; null for every other category. */
  nutrition: NutritionInfoView | null;
  /** General, non-personalized guidance text (never medical advice for an individual). */
  advice: string | null;
  /** Category-specific "no registration number found" message, or null if one was found and verified. */
  registrationWarningMessage: string | null;
  warnings: string[];
  insufficientData: boolean;
}

/** Discriminated union describing every state the analyze API can return. */
export type AnalyzeApiResponse =
  | { status: "success"; result: ScanResult }
  | { status: "error"; code: AnalyzeErrorCode; message: string };

export type AnalyzeErrorCode =
  | "FILE_INVALID"
  | "IMAGE_UNREADABLE"
  | "LOW_CONFIDENCE_CATEGORY"
  | "AI_ERROR"
  | "API_ERROR"
  | "VALIDATION_ERROR";

/** Human-readable Thai copy for each error code, used by ErrorState. */
export const ERROR_MESSAGES: Record<AnalyzeErrorCode, { title: string; description: string }> = {
  FILE_INVALID: {
    title: "ไฟล์ไม่ถูกต้อง",
    description: "กรุณาตรวจสอบว่าไฟล์เป็นภาพ JPG, PNG หรือ WEBP และไม่เสียหาย",
  },
  IMAGE_UNREADABLE: {
    title: "ภาพไม่ชัดพอ",
    description: "กรุณาถ่ายภาพฉลากใหม่ให้ชัดเจนขึ้น ในที่ที่มีแสงเพียงพอ",
  },
  LOW_CONFIDENCE_CATEGORY: {
    title: "ไม่สามารถระบุประเภทผลิตภัณฑ์ได้อย่างมั่นใจ",
    description: "กรุณาถ่ายภาพให้เห็นฉลากและรายละเอียดผลิตภัณฑ์ชัดเจนขึ้น แล้วลองใหม่อีกครั้ง",
  },
  AI_ERROR: {
    title: "ไม่สามารถวิเคราะห์ภาพได้",
    description: "กรุณาลองถ่ายภาพใหม่ให้ชัดขึ้น แล้วลองอีกครั้ง",
  },
  API_ERROR: {
    title: "ระบบขัดข้องชั่วคราว",
    description: "ระบบวิเคราะห์ขัดข้องชั่วคราว กรุณาลองใหม่อีกครั้งในอีกสักครู่",
  },
  VALIDATION_ERROR: {
    title: "ข้อมูลไม่ถูกต้อง",
    description: "กรุณาตรวจสอบข้อมูลที่ส่งแล้วลองใหม่อีกครั้ง",
  },
};

/** UI-level state machine used on the scan page. */
export type ScanUIState =
  | "IDLE"
  | "UPLOADING"
  | "ANALYZING"
  | "VALIDATING"
  | "SUCCESS"
  | "WARNING"
  | "ERROR";
