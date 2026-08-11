import type {
  GeminiLabelData,
  ScanResult,
  ScoreReason,
  NutritionInfoView,
  NutritionNutrientView,
  TrafficLight,
} from "@/types/scan";
import { isRegistrationNumberUsable, isImageQualityUsable } from "@/lib/validation";
import { levelFromScore, trafficLightFromLevel, extractCommonData } from "./shared";

/** Points available per criterion for FOOD. Must sum to 100. */
export const FOOD_MAX_POINTS = {
  registration: 20,
  fat: 12,
  saturatedFat: 8,
  sugar: 15,
  sodium: 15,
  labelCompleteness: 15,
  imageQuality: 15,
} as const;

/**
 * Simplified, illustrative PER-SERVING thresholds used only for this
 * educational project. Loosely adapted from the general idea behind common
 * front-of-pack "traffic light" nutrition labelling schemes (which
 * typically color-code fat, saturated fat, sugar, and sodium/salt — the
 * nutrients most guidelines suggest limiting). These are NOT Thailand's
 * official Nutrition Labelling Guideline thresholds, are not derived from
 * any specific regulation, and must not be presented to users as regulatory
 * or medical guidance. Energy, protein, and carbohydrate are shown as plain
 * informational values with no traffic light, since there is no similarly
 * simple, broadly-agreed "limit" logic for them at the per-serving level.
 */
const NUTRIENT_THRESHOLDS = {
  fat: { green: 3, red: 10 }, // grams per serving
  saturatedFat: { green: 1.5, red: 5 }, // grams per serving
  sugar: { green: 5, red: 15 }, // grams per serving
  sodium: { green: 120, red: 400 }, // mg per serving
} as const;

function classifyNutrient(value: number | null, green: number, red: number): TrafficLight | null {
  if (value === null) return null;
  if (value <= green) return "green";
  if (value > red) return "red";
  return "yellow";
}

/** Human-readable reference range shown next to each nutrient, e.g. "เขียว ≤3g · เหลือง 3–10g · แดง >10g" */
function formatThresholdLabel(green: number, red: number, unit: string): string {
  return `เขียว ≤${green}${unit} · เหลือง ${green}–${red}${unit} · แดง >${red}${unit}`;
}

function pointsForLight(light: TrafficLight | null, max: number): number {
  if (light === "green") return max;
  if (light === "yellow") return Math.round(max * 0.5);
  return 0; // red, or unknown (we never guess a nutrient is "fine" when unread)
}

function nutrientReason(label: string, light: TrafficLight | null, points: number, max: number): ScoreReason {
  if (light === null) {
    return { label: `${label} (ไม่พบข้อมูลบนฉลาก)`, status: "warn", points, maxPoints: max };
  }
  const status: ScoreReason["status"] = light === "green" ? "pass" : light === "yellow" ? "warn" : "fail";
  return { label, status, points, maxPoints: max };
}

function buildAdvice(
  fatLight: TrafficLight | null,
  satFatLight: TrafficLight | null,
  sugarLight: TrafficLight | null,
  sodiumLight: TrafficLight | null,
  level: "good" | "moderate" | "review"
): string {
  const highs: string[] = [];
  if (fatLight === "red") highs.push("ไขมัน");
  if (satFatLight === "red") highs.push("ไขมันอิ่มตัว");
  if (sugarLight === "red") highs.push("น้ำตาล");
  if (sodiumLight === "red") highs.push("โซเดียม");

  if (highs.length > 0) {
    return `ผลิตภัณฑ์นี้มี${highs.join(" ")}ค่อนข้างสูง ควรบริโภคในปริมาณที่เหมาะสม`;
  }
  if (level === "good") {
    return "ปริมาณสารอาหารที่ควรจำกัด (ไขมัน ไขมันอิ่มตัว น้ำตาล โซเดียม) อยู่ในระดับต่ำตามเกณฑ์ที่ระบบนี้ใช้ประเมิน";
  }
  return "ควรพิจารณาข้อมูลโภชนาการที่แสดงประกอบการบริโภคตามความเหมาะสม";
}

/**
 * Nutrition Traffic Light scoring engine for category === "FOOD".
 *
 * Gemini's job stops at reading numbers off the label (see lib/gemini.ts) —
 * this function, not the AI, decides every traffic light color, every
 * point value, and the overall score, using the fixed thresholds above.
 */
export function scoreFood(data: GeminiLabelData): ScanResult {
  const extracted = extractCommonData(data);
  const nf = data.nutritionFacts;
  const reasons: ScoreReason[] = [];
  let total = 0;

  // Registration number (เลข อย. อาหาร) — reduced, not a hard zero-out.
  const regUsable = isRegistrationNumberUsable(data);
  const regPoints = regUsable ? FOOD_MAX_POINTS.registration : 0;
  reasons.push({
    label: "พบเลข อย. อาหารที่ยืนยันได้",
    status: regUsable ? "pass" : "fail",
    points: regPoints,
    maxPoints: FOOD_MAX_POINTS.registration,
  });
  total += regPoints;

  // The 4 nutrients that get a traffic light.
  const fatLight = classifyNutrient(nf.perServing.totalFatG, NUTRIENT_THRESHOLDS.fat.green, NUTRIENT_THRESHOLDS.fat.red);
  const satFatLight = classifyNutrient(
    nf.perServing.saturatedFatG,
    NUTRIENT_THRESHOLDS.saturatedFat.green,
    NUTRIENT_THRESHOLDS.saturatedFat.red
  );
  const sugarLight = classifyNutrient(nf.perServing.sugarG, NUTRIENT_THRESHOLDS.sugar.green, NUTRIENT_THRESHOLDS.sugar.red);
  const sodiumLight = classifyNutrient(
    nf.perServing.sodiumMg,
    NUTRIENT_THRESHOLDS.sodium.green,
    NUTRIENT_THRESHOLDS.sodium.red
  );

  const fatPoints = pointsForLight(fatLight, FOOD_MAX_POINTS.fat);
  const satFatPoints = pointsForLight(satFatLight, FOOD_MAX_POINTS.saturatedFat);
  const sugarPoints = pointsForLight(sugarLight, FOOD_MAX_POINTS.sugar);
  const sodiumPoints = pointsForLight(sodiumLight, FOOD_MAX_POINTS.sodium);

  reasons.push(nutrientReason("ไขมันทั้งหมด", fatLight, fatPoints, FOOD_MAX_POINTS.fat));
  reasons.push(nutrientReason("ไขมันอิ่มตัว", satFatLight, satFatPoints, FOOD_MAX_POINTS.saturatedFat));
  reasons.push(nutrientReason("น้ำตาล", sugarLight, sugarPoints, FOOD_MAX_POINTS.sugar));
  reasons.push(nutrientReason("โซเดียม", sodiumLight, sodiumPoints, FOOD_MAX_POINTS.sodium));
  total += fatPoints + satFatPoints + sugarPoints + sodiumPoints;

  // Label completeness — product name, manufacturer, a readable nutrition panel, and registration.
  const hasProductName = data.labelInformation.hasProductName && extracted.productName !== null;
  const hasManufacturer = data.labelInformation.hasManufacturer && extracted.manufacturer !== null;
  const completenessFlags = [hasProductName, hasManufacturer, nf.found, regUsable];
  const completenessRatio = completenessFlags.filter(Boolean).length / completenessFlags.length;
  const completenessPoints = Math.round(completenessRatio * FOOD_MAX_POINTS.labelCompleteness);
  reasons.push({
    label: "ข้อมูลฉลากครบถ้วน",
    status: completenessRatio === 1 ? "pass" : completenessRatio > 0 ? "warn" : "fail",
    points: completenessPoints,
    maxPoints: FOOD_MAX_POINTS.labelCompleteness,
  });
  total += completenessPoints;

  // Image / read quality
  const imageUsable = isImageQualityUsable(data);
  const imageQualityPoints = imageUsable
    ? Math.round(data.imageQuality.confidence * FOOD_MAX_POINTS.imageQuality)
    : 0;
  reasons.push({
    label: "คุณภาพข้อมูลที่อ่านได้",
    status:
      data.imageQuality.confidence >= 0.8 && data.imageQuality.isReadable
        ? "pass"
        : imageQualityPoints > 0
          ? "warn"
          : "fail",
    points: imageQualityPoints,
    maxPoints: FOOD_MAX_POINTS.imageQuality,
  });
  total += imageQualityPoints;

  const score = Math.max(0, Math.min(100, total));
  const level = levelFromScore(score);
  const trafficLight = trafficLightFromLevel(level);
  const levelLabel = {
    good: "อยู่ในเกณฑ์ดี ทานได้ตามปกติ",
    moderate: "ควรทานแต่พอเหมาะ",
    review: "มีสารอาหารที่ควรจำกัดในระดับสูง ควรทานแต่น้อยหรือไม่บ่อย",
  }[level];

  const warnings = [...data.warnings];
  // Per project rule: never fabricate a nutrition result from guessing —
  // if no nutrition panel was readable, say so explicitly rather than
  // silently scoring every nutrient as if it were simply "fine".
  if (!nf.found) {
    warnings.push("ไม่พบข้อมูลโภชนาการที่สามารถอ่านได้จากฉลากนี้ คะแนนด้านโภชนาการจึงประเมินได้ไม่สมบูรณ์");
  }
  if (!imageUsable) warnings.push("ข้อมูลบางส่วนอ่านได้ไม่ชัด กรุณาตรวจสอบภาพต้นฉบับเพิ่มเติม");
  if (data.unknownFields.length > 0) warnings.push(`มีข้อมูลที่ระบบอ่านไม่ออก: ${data.unknownFields.join(", ")}`);

  const nutrientViews: NutritionNutrientView[] = [
    {
      key: "fat",
      label: "ไขมันทั้งหมด",
      value: nf.perServing.totalFatG,
      unit: "g",
      light: fatLight,
      thresholdLabel: formatThresholdLabel(NUTRIENT_THRESHOLDS.fat.green, NUTRIENT_THRESHOLDS.fat.red, "g"),
    },
    {
      key: "saturatedFat",
      label: "ไขมันอิ่มตัว",
      value: nf.perServing.saturatedFatG,
      unit: "g",
      light: satFatLight,
      thresholdLabel: formatThresholdLabel(
        NUTRIENT_THRESHOLDS.saturatedFat.green,
        NUTRIENT_THRESHOLDS.saturatedFat.red,
        "g"
      ),
    },
    {
      key: "sugar",
      label: "น้ำตาล",
      value: nf.perServing.sugarG,
      unit: "g",
      light: sugarLight,
      thresholdLabel: formatThresholdLabel(NUTRIENT_THRESHOLDS.sugar.green, NUTRIENT_THRESHOLDS.sugar.red, "g"),
    },
    {
      key: "sodium",
      label: "โซเดียม",
      value: nf.perServing.sodiumMg,
      unit: "mg",
      light: sodiumLight,
      thresholdLabel: formatThresholdLabel(NUTRIENT_THRESHOLDS.sodium.green, NUTRIENT_THRESHOLDS.sodium.red, "mg"),
    },
  ];

  const servingSizeLabel =
    nf.servingSizeAmount !== null && nf.servingSizeUnit ? `${nf.servingSizeAmount} ${nf.servingSizeUnit}` : null;

  // Optional whole-package reference — deliberately separate from the
  // per-serving traffic-light values above, and never itself colour-coded,
  // per the "don't blend serving vs. package data" requirement.
  let packageTotalNote: string | null = null;
  if (nf.servingsPerPackage && nf.servingsPerPackage > 0 && nf.perServing.energyKcal !== null) {
    const totalKcal = Math.round(nf.perServing.energyKcal * nf.servingsPerPackage);
    packageTotalNote = `พลังงานรวมทั้งบรรจุภัณฑ์ (โดยประมาณ): ${totalKcal} kcal จาก ${nf.servingsPerPackage} หน่วยบริโภค`;
  }

  const nutrition: NutritionInfoView = {
    found: nf.found,
    servingSizeLabel,
    servingsPerPackage: nf.servingsPerPackage,
    nutrients: nutrientViews,
    energyKcal: nf.perServing.energyKcal,
    proteinG: nf.perServing.proteinG,
    carbohydrateG: nf.perServing.carbohydrateG,
    packageTotalNote,
  };

  const insufficientData = !nf.found && !hasProductName && !hasManufacturer;

  return {
    category: "FOOD",
    categoryConfidence: data.classification.confidence,
    score,
    level,
    levelLabel,
    trafficLight,
    reasons,
    data: extracted,
    nutrition,
    advice: buildAdvice(fatLight, satFatLight, sugarLight, sodiumLight, level),
    registrationWarningMessage: regUsable
      ? null
      : "ไม่พบเลขทะเบียน/เลข อย. ที่สามารถยืนยันได้จากภาพ",
    warnings,
    insufficientData,
  };
}
