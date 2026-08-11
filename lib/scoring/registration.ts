import type { GeminiLabelData, ScanResult, ScoreReason, ProductCategory } from "@/types/scan";
import { isRegistrationNumberUsable, isImageQualityUsable } from "@/lib/validation";
import { levelFromScore, trafficLightFromLevel, extractCommonData } from "./shared";

/**
 * Shared scoring rubric for every "registration-based" category — MEDICINE,
 * COSMETIC, BODY_PRODUCT, MEDICAL_DEVICE, and OTHER.
 *
 * Why one shared scorer instead of 5 separate ones: the underlying question
 * for all of these categories is structurally identical — "is there a
 * verifiable registration number, and is the label's key information
 * present?" — only the FIELD LABELS and which field counts as "key content"
 * differ per category (e.g. "active ingredient" for medicine vs. "intended
 * use" for a medical device). Five near-duplicate files that only swap
 * variable names would be harder to keep consistent and harder to explain
 * than one parameterized scorer with a small per-category config table
 * below. FOOD is intentionally NOT part of this — its scoring is nutrition-
 * based and lives in food.ts.
 */
export const REGISTRATION_MAX_POINTS = {
  registration: 30,
  keyContent: 20,
  manufacturer: 15,
  usageWarnings: 15,
  labelCompleteness: 10,
  imageQuality: 10,
} as const; // sums to 100

type RegistrationCategory = Exclude<ProductCategory, "FOOD" | "UNKNOWN">;

interface CategoryCopy {
  registrationLabel: string;
  keyContentLabel: string;
  keyContentField: "ingredients" | "usage";
  levelLabels: { good: string; moderate: string; review: string };
  missingRegistrationMessage: string;
  advice: string;
}

const CATEGORY_COPY: Record<RegistrationCategory, CategoryCopy> = {
  MEDICINE: {
    registrationLabel: "พบเลขทะเบียนยา/เลข อย. ที่ยืนยันได้",
    keyContentLabel: "พบสารออกฤทธิ์สำคัญ",
    keyContentField: "ingredients",
    levelLabels: {
      good: "ข้อมูลครบถ้วน/ตรวจพบข้อมูลทะเบียน",
      moderate: "ข้อมูลบางส่วนไม่ครบหรือควรตรวจสอบ",
      review: "ไม่สามารถยืนยันข้อมูลสำคัญได้",
    },
    missingRegistrationMessage: "ไม่พบเลขทะเบียนยา/เลข อย. ที่สามารถยืนยันได้จากภาพ",
    advice:
      "ระบบนี้วิเคราะห์เฉพาะความครบถ้วนของข้อมูลบนฉลากเพื่อการศึกษา ไม่ใช่คำแนะนำการใช้ยาสำหรับผู้ใช้เฉพาะราย และไม่ใช่การรับรองว่ายานี้ปลอดภัยสำหรับคุณ ควรปรึกษาเภสัชกรหรือแพทย์ก่อนใช้ยาเสมอ",
  },
  COSMETIC: {
    registrationLabel: "พบเลขที่จดแจ้งเครื่องสำอางที่ยืนยันได้",
    keyContentLabel: "พบส่วนประกอบ",
    keyContentField: "ingredients",
    levelLabels: {
      good: "ข้อมูลฉลากครบถ้วนและสามารถอ่านข้อมูลสำคัญได้",
      moderate: "ข้อมูลบางส่วนไม่ครบ/ไม่ชัด",
      review: "ไม่สามารถยืนยันข้อมูลสำคัญได้",
    },
    missingRegistrationMessage: "ไม่พบเลขที่จดแจ้งเครื่องสำอางที่สามารถยืนยันได้จากภาพ",
    advice:
      "ผลการประเมินนี้คือความครบถ้วนของข้อมูลบนฉลากเพื่อการศึกษาเท่านั้น ไม่ใช่การรับรองว่าใช้แล้วปลอดภัย 100%",
  },
  BODY_PRODUCT: {
    registrationLabel: "พบเลขที่จดแจ้งผลิตภัณฑ์ที่ยืนยันได้",
    keyContentLabel: "พบส่วนประกอบ",
    keyContentField: "ingredients",
    levelLabels: {
      good: "ข้อมูลฉลากครบถ้วนและสามารถอ่านข้อมูลสำคัญได้",
      moderate: "ข้อมูลบางส่วนไม่ครบ/ไม่ชัด",
      review: "ไม่สามารถยืนยันข้อมูลสำคัญได้",
    },
    missingRegistrationMessage: "ไม่พบเลขที่จดแจ้งผลิตภัณฑ์ที่สามารถยืนยันได้จากภาพ",
    advice:
      "ผลการประเมินนี้คือความครบถ้วนของข้อมูลบนฉลากเพื่อการศึกษาเท่านั้น ไม่ใช่การรับรองว่าใช้แล้วปลอดภัย 100%",
  },
  MEDICAL_DEVICE: {
    registrationLabel: "พบเลขทะเบียนเครื่องมือแพทย์ที่ยืนยันได้",
    keyContentLabel: "พบวัตถุประสงค์การใช้งาน",
    keyContentField: "usage",
    levelLabels: {
      good: "ข้อมูลสำคัญครบถ้วน",
      moderate: "ข้อมูลบางส่วนควรตรวจสอบ",
      review: "ไม่สามารถยืนยันข้อมูลสำคัญได้",
    },
    missingRegistrationMessage: "ไม่พบเลขทะเบียนเครื่องมือแพทย์ที่สามารถยืนยันได้จากภาพ",
    advice:
      "ผลการประเมินนี้คือความครบถ้วนของข้อมูลบนฉลากเพื่อการศึกษาเท่านั้น ไม่ใช่คำแนะนำทางการแพทย์หรือการรับรองความปลอดภัยในการใช้งาน",
  },
  OTHER: {
    registrationLabel: "พบเลขทะเบียน/เลข อย. ที่ยืนยันได้",
    keyContentLabel: "พบส่วนประกอบ/รายละเอียดผลิตภัณฑ์",
    keyContentField: "ingredients",
    levelLabels: {
      good: "ข้อมูลฉลากครบถ้วนและสามารถอ่านข้อมูลสำคัญได้",
      moderate: "ข้อมูลบางส่วนไม่ครบ/ไม่ชัด",
      review: "ไม่สามารถยืนยันข้อมูลสำคัญได้",
    },
    missingRegistrationMessage: "ไม่พบเลขทะเบียน/เลข อย. ที่สามารถยืนยันได้จากภาพ",
    advice: "ผลการประเมินนี้คือความครบถ้วนของข้อมูลบนฉลากเพื่อการศึกษาเท่านั้น",
  },
};

export function scoreRegistrationBased(data: GeminiLabelData, category: RegistrationCategory): ScanResult {
  const copy = CATEGORY_COPY[category];
  const extracted = extractCommonData(data);
  const reasons: ScoreReason[] = [];
  let total = 0;

  // 1. Registration number — reduced to 0 when unverifiable, NOT a hard
  //    zero-out of the whole result (see README "The registration-number
  //    rule" for why this differs from this project's earlier single-
  //    category version).
  const regUsable = isRegistrationNumberUsable(data);
  const regPoints = regUsable ? REGISTRATION_MAX_POINTS.registration : 0;
  reasons.push({
    label: copy.registrationLabel,
    status: regUsable ? "pass" : "fail",
    points: regPoints,
    maxPoints: REGISTRATION_MAX_POINTS.registration,
  });
  total += regPoints;

  // 2. Category-specific "key content" (active ingredient / ingredients / intended use)
  const hasKeyContent =
    copy.keyContentField === "ingredients"
      ? data.labelInformation.hasIngredients && extracted.ingredients.length > 0
      : data.labelInformation.hasUsage && extracted.usage !== null;
  const keyContentPoints = hasKeyContent ? REGISTRATION_MAX_POINTS.keyContent : 0;
  reasons.push({
    label: copy.keyContentLabel,
    status: hasKeyContent ? "pass" : "fail",
    points: keyContentPoints,
    maxPoints: REGISTRATION_MAX_POINTS.keyContent,
  });
  total += keyContentPoints;

  // 3. Manufacturer
  const hasManufacturer = data.labelInformation.hasManufacturer && extracted.manufacturer !== null;
  const manufacturerPoints = hasManufacturer ? REGISTRATION_MAX_POINTS.manufacturer : 0;
  reasons.push({
    label: "พบข้อมูลผู้ผลิต/ผู้จัดจำหน่าย",
    status: hasManufacturer ? "pass" : "fail",
    points: manufacturerPoints,
    maxPoints: REGISTRATION_MAX_POINTS.manufacturer,
  });
  total += manufacturerPoints;

  // 4. Usage instructions / warnings
  const hasUsageOrWarnings = data.labelInformation.hasUsage || data.labelInformation.hasWarnings;
  const usageWarningsPoints = hasUsageOrWarnings ? REGISTRATION_MAX_POINTS.usageWarnings : 0;
  reasons.push({
    label: "พบวิธีใช้/คำเตือน",
    status: hasUsageOrWarnings ? "pass" : "fail",
    points: usageWarningsPoints,
    maxPoints: REGISTRATION_MAX_POINTS.usageWarnings,
  });
  total += usageWarningsPoints;

  // 5. Overall label completeness — proportional across the 4 flags above.
  const completenessFlags = [data.labelInformation.hasProductName, hasKeyContent, hasManufacturer, hasUsageOrWarnings];
  const completenessRatio = completenessFlags.filter(Boolean).length / completenessFlags.length;
  const completenessPoints = Math.round(completenessRatio * REGISTRATION_MAX_POINTS.labelCompleteness);
  reasons.push({
    label: "ข้อมูลฉลากครบถ้วน",
    status: completenessRatio === 1 ? "pass" : completenessRatio > 0 ? "warn" : "fail",
    points: completenessPoints,
    maxPoints: REGISTRATION_MAX_POINTS.labelCompleteness,
  });
  total += completenessPoints;

  // 6. Image / read quality
  const imageUsable = isImageQualityUsable(data);
  const imageQualityPoints = imageUsable
    ? Math.round(data.imageQuality.confidence * REGISTRATION_MAX_POINTS.imageQuality)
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
    maxPoints: REGISTRATION_MAX_POINTS.imageQuality,
  });
  total += imageQualityPoints;

  const score = Math.max(0, Math.min(100, total));
  const level = levelFromScore(score);
  const trafficLight = trafficLightFromLevel(level);

  const warnings = [...data.warnings];
  if (!imageUsable) warnings.push("ข้อมูลบางส่วนอ่านได้ไม่ชัด กรุณาตรวจสอบภาพต้นฉบับเพิ่มเติม");
  if (data.unknownFields.length > 0) warnings.push(`มีข้อมูลที่ระบบอ่านไม่ออก: ${data.unknownFields.join(", ")}`);

  const insufficientData = !hasKeyContent && !hasManufacturer && !hasUsageOrWarnings;

  return {
    category,
    categoryConfidence: data.classification.confidence,
    score,
    level,
    levelLabel: copy.levelLabels[level],
    trafficLight,
    reasons,
    data: extracted,
    nutrition: null,
    advice: copy.advice,
    registrationWarningMessage: regUsable ? null : copy.missingRegistrationMessage,
    warnings,
    insufficientData,
  };
}
