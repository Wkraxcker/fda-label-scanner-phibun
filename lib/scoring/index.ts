import type { GeminiLabelData, ScanResult, ProductCategory } from "@/types/scan";
import { checkProductConsistency } from "./shared";
import { scoreFood } from "./food";
import { scoreRegistrationBased } from "./registration";

/**
 * The single entry point the API route calls. Gemini never sees or sets a
 * score — it only supplies the structured observations these functions
 * score. `imageCount` is passed in separately (not inferred from Gemini's
 * output) so a hallucinated or defaulted productConsistency value can never
 * fake its way past the cross-image gate.
 *
 * Routing:
 *   Image -> Gemini -> Product Classification -> Extract Structured Data ->
 *   Validation -> Category-specific Analysis -> Scoring Engine -> Result
 *
 * UNKNOWN category never reaches this function — the API route rejects it
 * with LOW_CONFIDENCE_CATEGORY before scoring is attempted at all (see
 * app/api/analyze/route.ts), since there is no scoring engine for
 * "we don't know what this product is."
 */
export function computeScanResult(data: GeminiLabelData, imageCount: number): ScanResult {
  const mismatch = checkProductConsistency(data, imageCount);
  if (mismatch) return mismatch;

  if (data.classification.category === "FOOD") {
    return scoreFood(data);
  }

  return scoreRegistrationBased(data, data.classification.category as Exclude<ProductCategory, "FOOD" | "UNKNOWN">);
}
