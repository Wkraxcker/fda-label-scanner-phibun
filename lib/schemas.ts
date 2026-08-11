import { z } from "zod";

/**
 * Schema for the RAW JSON we ask Gemini to return.
 *
 * This is intentionally permissive on string fields (Gemini may return "" for
 * anything it could not read) but strict on types and value ranges —
 * anything that fails this parse is treated as AI_ERROR and is NEVER used
 * for scoring or displayed as if it were real data.
 */

export const productCategorySchema = z.enum([
  "FOOD",
  "MEDICINE",
  "COSMETIC",
  "BODY_PRODUCT",
  "MEDICAL_DEVICE",
  "OTHER",
  "UNKNOWN",
]);

const nutritionPerServingSchema = z
  .object({
    // Ranges are generous upper bounds per SERVING (not per 100g/package) —
    // wide enough for any real food, tight enough to catch garbage/hallucinated values.
    energyKcal: z.number().min(0).max(3000).nullable().default(null),
    totalFatG: z.number().min(0).max(300).nullable().default(null),
    saturatedFatG: z.number().min(0).max(300).nullable().default(null),
    sugarG: z.number().min(0).max(300).nullable().default(null),
    sodiumMg: z.number().min(0).max(20000).nullable().default(null),
    proteinG: z.number().min(0).max(300).nullable().default(null),
    carbohydrateG: z.number().min(0).max(500).nullable().default(null),
  })
  .default({
    energyKcal: null,
    totalFatG: null,
    saturatedFatG: null,
    sugarG: null,
    sodiumMg: null,
    proteinG: null,
    carbohydrateG: null,
  });

const nutritionFactsSchema = z
  .object({
    found: z.boolean().default(false),
    servingSizeAmount: z.number().min(0).max(5000).nullable().default(null),
    servingSizeUnit: z.string().max(20).nullable().default(null),
    servingsPerPackage: z.number().min(0).max(1000).nullable().default(null),
    perServing: nutritionPerServingSchema,
  })
  .default({
    found: false,
    servingSizeAmount: null,
    servingSizeUnit: null,
    servingsPerPackage: null,
    perServing: {
      energyKcal: null,
      totalFatG: null,
      saturatedFatG: null,
      sugarG: null,
      sodiumMg: null,
      proteinG: null,
      carbohydrateG: null,
    },
  });

export const geminiRawSchema = z.object({
  productName: z.string().default(""),
  brand: z.string().default(""),
  classification: z
    .object({
      category: productCategorySchema.default("UNKNOWN"),
      confidence: z.number().min(0).max(1).default(0),
    })
    .default({ category: "UNKNOWN", confidence: 0 }),
  registrationNumber: z.string().default(""),
  registrationNumberConfidence: z
    .number()
    .min(0, "confidence ต่ำกว่า 0")
    .max(1, "confidence สูงกว่า 1")
    .default(0),
  ingredients: z.array(z.string()).default([]),
  manufacturer: z.string().default(""),
  usage: z.string().default(""),
  netContent: z.string().default(""),
  labelInformation: z
    .object({
      hasProductName: z.boolean().default(false),
      hasIngredients: z.boolean().default(false),
      hasManufacturer: z.boolean().default(false),
      hasUsage: z.boolean().default(false),
      hasWarnings: z.boolean().default(false),
    })
    .default({
      hasProductName: false,
      hasIngredients: false,
      hasManufacturer: false,
      hasUsage: false,
      hasWarnings: false,
    }),
  imageQuality: z
    .object({
      isReadable: z.boolean().default(true),
      confidence: z.number().min(0).max(1).default(0),
    })
    .default({ isReadable: true, confidence: 0 }),
  productConsistency: z
    .object({
      sameProduct: z.boolean().default(true),
      confidence: z.number().min(0).max(1).default(1),
      notes: z.string().default(""),
    })
    .default({ sameProduct: true, confidence: 1, notes: "" }),
  nutritionFacts: nutritionFactsSchema,
  warnings: z.array(z.string()).default([]),
  unknownFields: z.array(z.string()).default([]),
});

export type GeminiRawSchema = z.infer<typeof geminiRawSchema>;

/**
 * Extra sanity checks beyond "does the type match" — catches values that are
 * technically well-typed but nonsensical (e.g. a registration number that is
 * really a sentence, or a confidence value that snuck outside range via
 * NaN/Infinity, which z.number().min/max lets through since those checks
 * don't reject NaN).
 */
export function isPlausibleGeminiData(data: GeminiRawSchema): boolean {
  if (!Number.isFinite(data.registrationNumberConfidence)) return false;
  if (!Number.isFinite(data.imageQuality.confidence)) return false;
  if (!Number.isFinite(data.productConsistency.confidence)) return false;
  if (!Number.isFinite(data.classification.confidence)) return false;
  if (data.registrationNumber.length > 40) return false; // a registration number is short; a paragraph is not
  if (data.productName.length > 300) return false;
  if (data.brand.length > 200) return false;
  if (data.ingredients.length > 200) return false;
  if (data.usage.length > 1000) return false;

  const n = data.nutritionFacts.perServing;
  for (const value of [n.energyKcal, n.totalFatG, n.saturatedFatG, n.sugarG, n.sodiumMg, n.proteinG, n.carbohydrateG]) {
    if (value !== null && !Number.isFinite(value)) return false;
  }
  return true;
}

/**
 * Every internal schema field/key name, used to strip technical leakage out
 * of `unknownFields`. Gemini is instructed never to put these in
 * unknownFields (see SYSTEM_INSTRUCTION in lib/gemini.ts) — this is the
 * defense-in-depth layer for when it does anyway, so a raw identifier like
 * "saturatedFatG" can never reach the UI as if it were a real explanation.
 */
const INTERNAL_FIELD_NAMES = [
  "productName",
  "brand",
  "classification",
  "category",
  "confidence",
  "registrationNumber",
  "registrationNumberConfidence",
  "ingredients",
  "manufacturer",
  "usage",
  "netContent",
  "labelInformation",
  "hasProductName",
  "hasIngredients",
  "hasManufacturer",
  "hasUsage",
  "hasWarnings",
  "imageQuality",
  "isReadable",
  "productConsistency",
  "sameProduct",
  "notes",
  "nutritionFacts",
  "found",
  "servingSizeAmount",
  "servingSizeUnit",
  "servingsPerPackage",
  "perServing",
  "energyKcal",
  "totalFatG",
  "saturatedFatG",
  "sugarG",
  "sodiumMg",
  "proteinG",
  "carbohydrateG",
  "warnings",
  "unknownFields",
];

function normalizeFieldToken(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

const NORMALIZED_INTERNAL_FIELDS = new Set(INTERNAL_FIELD_NAMES.map(normalizeFieldToken));

/**
 * Removes any `unknownFields` entry that is (or mostly consists of) an
 * internal schema field name rather than a genuine human-readable note.
 * Legitimate Thai-language notes are untouched — normalizing strips Thai
 * characters entirely, so a real note never accidentally collides with a
 * field name.
 */
export function sanitizeUnknownFields(unknownFields: string[]): string[] {
  return unknownFields
    .map((f) => f.trim())
    .filter((f) => f.length > 0)
    .filter((f) => !NORMALIZED_INTERNAL_FIELDS.has(normalizeFieldToken(f)));
}
