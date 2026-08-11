import type { GeminiLabelData, ScanResult, ScoreLevel, ScoreTier, TrafficLight } from "@/types/scan";
import { isProductConsistent } from "@/lib/validation";

/** Shared score tiers used by every category — one consistent vocabulary app-wide. */
export function levelFromScore(score: number): ScoreTier {
  if (score >= 80) return "good";
  if (score >= 60) return "moderate";
  return "review";
}

export function trafficLightFromLevel(level: ScoreLevel): TrafficLight {
  if (level === "good") return "green";
  if (level === "moderate") return "yellow";
  return "red"; // "review" or "product_mismatch"
}

/** The extracted-data fields common to every category's result. */
export function extractCommonData(data: GeminiLabelData) {
  return {
    productName: data.productName.trim() || null,
    brand: data.brand.trim() || null,
    registrationNumber: data.registrationNumber.trim() || null,
    manufacturer: data.manufacturer.trim() || null,
    ingredients: data.ingredients.filter((i) => i.trim().length > 0),
    usage: data.usage.trim() || null,
    netContent: data.netContent.trim() || null,
  };
}

/**
 * Product-consistency gate shared by every category. Returns a finished
 * ScanResult when the submitted images don't appear to be the same physical
 * product (hard override — score 0, no further scoring), or null when they
 * do match and the caller should proceed to category-specific scoring.
 *
 * This runs BEFORE category-specific scoring for every category, including
 * FOOD — a mismatched pair of images is untrustworthy regardless of how
 * complete any individual field looks.
 */
export function checkProductConsistency(data: GeminiLabelData, imageCount: number): ScanResult | null {
  if (isProductConsistent(data, imageCount)) return null;

  return {
    category: data.classification.category,
    categoryConfidence: data.classification.confidence,
    score: 0,
    level: "product_mismatch",
    levelLabel: "ภาพอาจไม่ใช่สินค้าเดียวกัน",
    trafficLight: "red",
    reasons: [
      {
        label: "ภาพผลิตภัณฑ์และภาพฉลาก/เลขทะเบียน เป็นสินค้าเดียวกัน",
        status: "fail",
        points: 0,
        maxPoints: 100,
      },
    ],
    data: extractCommonData(data),
    nutrition: null,
    advice: null,
    registrationWarningMessage: null,
    warnings: data.productConsistency.notes ? [data.productConsistency.notes] : [],
    insufficientData: false,
  };
}
