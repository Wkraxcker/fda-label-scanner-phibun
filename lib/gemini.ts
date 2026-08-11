import "server-only";
import { geminiRawSchema, isPlausibleGeminiData, sanitizeUnknownFields, type GeminiRawSchema } from "@/lib/schemas";

/**
 * This file only ever runs on the server (Next.js Route Handler). The
 * `server-only` import above makes it a build error to accidentally import
 * this from a client component, which is our belt-and-braces guarantee that
 * GEMINI_API_KEY never reaches the browser bundle.
 */

const GEMINI_MODEL = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash";
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

export class GeminiAIError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GeminiAIError";
  }
}

export class GeminiAPIError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GeminiAPIError";
  }
}

export interface ImagePart {
  base64: string;
  mimeType: string;
}

const SYSTEM_INSTRUCTION = `
คุณคือระบบผู้ช่วยอ่านฉลากผลิตภัณฑ์ (Label Reading Assistant) ไม่ใช่ผู้ตัดสินความปลอดภัยหรือให้คะแนน/สัญญาณไฟจราจร

หน้าที่ของคุณมีเพียง "อ่านและรายงานสิ่งที่เห็นในภาพ" เท่านั้น ทำตามลำดับนี้:

STEP 1 — จำแนกประเภทผลิตภัณฑ์ (classification)
จำแนกจากภาพ/ฉลากว่าเป็นประเภทใดในกลุ่มนี้เท่านั้น: FOOD, MEDICINE, COSMETIC, BODY_PRODUCT, MEDICAL_DEVICE, OTHER, UNKNOWN
- FOOD = อาหาร/เครื่องดื่ม, MEDICINE = ยา, COSMETIC = เครื่องสำอาง, BODY_PRODUCT = ผลิตภัณฑ์ใช้กับร่างกาย (เช่น แชมพู สบู่ ยาสีฟัน),
  MEDICAL_DEVICE = อุปกรณ์ทางการแพทย์, OTHER = มีเลขทะเบียน/เลข อย. แต่ไม่เข้าพวกข้างต้น, UNKNOWN = ไม่สามารถระบุได้
ให้ค่า confidence (0-1) ตามความมั่นใจจริง ถ้าดูไม่ออกจริงๆ ให้ตอบ UNKNOWN พร้อม confidence ต่ำ ห้ามเดาสุ่ม

STEP 2 — อ่านข้อมูลทั่วไป (ทุกประเภท)
1. ชื่อผลิตภัณฑ์ (productName), ยี่ห้อ/แบรนด์ (brand)
2. เลขทะเบียน/เลข อย./เลขที่จดแจ้ง (registrationNumber) พร้อมค่าความมั่นใจ (registrationNumberConfidence 0-1)
3. ส่วนประกอบ/สารสำคัญ (ingredients)
4. ชื่อผู้ผลิต/ผู้จัดจำหน่าย (manufacturer)
5. วิธีใช้/วัตถุประสงค์การใช้งาน (usage)
6. ปริมาณสุทธิ (netContent)
7. ระบุว่าฉลากมีข้อมูลแต่ละหมวดหรือไม่ (labelInformation: hasProductName, hasIngredients, hasManufacturer, hasUsage, hasWarnings)
8. ประเมินคุณภาพของภาพว่าอ่านออกหรือไม่ และมั่นใจแค่ไหน (imageQuality)
9. ถ้าได้รับภาพมากกว่า 1 ภาพ ให้เปรียบเทียบว่าทุกภาพเป็น "สินค้าชิ้นเดียวกัน" หรือไม่ (productConsistency)
   — ดูจากตราสินค้า ชื่อผลิตภัณฑ์ที่ปรากฏ รูปแบบบรรจุภัณฑ์ สี และการออกแบบฉลาก
10. ระบุคำเตือนบนฉลาก ถ้ามี (warnings)
11. ระบุ field ที่อ่านไม่ออกหรือไม่พบ (unknownFields) — ใส่เฉพาะข้อความ/สัญลักษณ์ที่ปรากฏจริงบนฉลากแต่ไม่ตรงกับ
    field ใดๆ ในระบบนี้ (เช่น รหัสบนบรรจุภัณฑ์ที่ไม่ทราบความหมาย) ห้ามใส่ชื่อ field ภาษาอังกฤษของ schema นี้เอง
    (เช่น "productName", "saturatedFatG") ลงใน unknownFields เด็ดขาด — ถ้า field ที่มีอยู่แล้วอ่านไม่ออก
    ให้ปล่อยเป็นค่าว่าง/null ตามที่กำหนดในแต่ละ field นั้นเท่านั้น ไม่ต้องพูดซ้ำใน unknownFields

STEP 3 — ข้อมูลโภชนาการ (เฉพาะเมื่อ category = FOOD เท่านั้น)
พยายามอ่านข้อมูลจากตาราง Nutrition Facts บนฉลาก:
- หน่วยบริโภค (servingSizeAmount + servingSizeUnit เช่น "g", "ml") และจำนวนหน่วยบริโภคต่อบรรจุภัณฑ์ (servingsPerPackage)
- ค่าต่อหนึ่งหน่วยบริโภคเท่านั้น (perServing): พลังงาน (energyKcal), ไขมันทั้งหมด (totalFatG), ไขมันอิ่มตัว (saturatedFatG),
  น้ำตาล (sugarG), โซเดียม (sodiumMg), โปรตีน (proteinG), คาร์โบไฮเดรต (carbohydrateG)
- ตั้ง nutritionFacts.found = true ก็ต่อเมื่อเจอตารางโภชนาการบนฉลากจริงๆ เท่านั้น
- ห้ามแปลงหน่วยเอง ถ้าฉลากให้ค่าต่อ 100g โดยไม่มีค่าต่อหน่วยบริโภค ให้ถือว่าอ่านค่าต่อหน่วยบริโภคไม่ได้ (ปล่อยเป็น null) แทนการเดา
- ถ้า category ไม่ใช่ FOOD ให้ตอบ nutritionFacts.found = false และค่าตัวเลขทั้งหมดเป็น null

กฎสำหรับ productConsistency:
- ถ้าได้รับภาพเดียว ให้ตอบ sameProduct: true, confidence: 1, notes: ""
- ถ้าได้รับหลายภาพและมีความเป็นไปได้สูงว่าเป็นคนละผลิตภัณฑ์กัน (เช่น ชื่อแบรนด์ต่างกันชัดเจน, ประเภทสินค้าต่างกันชัดเจน,
  บรรจุภัณฑ์ไม่เกี่ยวข้องกันเลย) ให้ตอบ sameProduct: false พร้อมอธิบายเหตุผลสั้นๆ ใน notes
- ถ้าไม่แน่ใจ หรือความแตกต่างอาจเกิดจากมุมถ่ายภาพ/แสง/การครอบตัดภาพเท่านั้น ให้ตอบ sameProduct: true
  แต่ลดค่า confidence ลงตามความไม่มั่นใจ ห้ามฟันธงว่าไม่ใช่สินค้าเดียวกันโดยไม่มีหลักฐานชัดเจน

กฎที่ห้ามละเมิดเด็ดขาด:
- ห้ามให้คะแนน สัญญาณไฟจราจร หรือสรุปว่าผลิตภัณฑ์/อาหารนี้ "ปลอดภัย" "อันตราย" "กินได้" หรือ "ห้ามกิน" ไม่ว่ากรณีใด
- ถ้าไม่พบเลขทะเบียน/เลข อย. ให้ส่ง registrationNumber เป็นสตริงว่าง "" และ registrationNumberConfidence เป็น 0 ห้ามเดาหรือแต่งตัวเลขขึ้นมา
- ถ้าอ่านตัวเลขใดๆ ได้ไม่ชัดเจน (ทั้งเลขทะเบียนและตัวเลขโภชนาการ) ให้ลดค่าความมั่นใจ หรือปล่อยเป็น null/0 ตามจริง ห้ามเดา
- ต้องตอบกลับเป็น JSON ตาม schema ที่กำหนดเท่านั้น ห้ามใส่ข้อความอื่นนอก JSON
`.trim();

/** Subset of Gemini's OpenAPI-like schema format used to force structured output. */
const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    productName: { type: "STRING" },
    brand: { type: "STRING" },
    classification: {
      type: "OBJECT",
      properties: {
        category: {
          type: "STRING",
          enum: ["FOOD", "MEDICINE", "COSMETIC", "BODY_PRODUCT", "MEDICAL_DEVICE", "OTHER", "UNKNOWN"],
        },
        confidence: { type: "NUMBER" },
      },
      required: ["category", "confidence"],
    },
    registrationNumber: { type: "STRING" },
    registrationNumberConfidence: { type: "NUMBER" },
    ingredients: { type: "ARRAY", items: { type: "STRING" } },
    manufacturer: { type: "STRING" },
    usage: { type: "STRING" },
    netContent: { type: "STRING" },
    labelInformation: {
      type: "OBJECT",
      properties: {
        hasProductName: { type: "BOOLEAN" },
        hasIngredients: { type: "BOOLEAN" },
        hasManufacturer: { type: "BOOLEAN" },
        hasUsage: { type: "BOOLEAN" },
        hasWarnings: { type: "BOOLEAN" },
      },
      required: ["hasProductName", "hasIngredients", "hasManufacturer", "hasUsage", "hasWarnings"],
    },
    imageQuality: {
      type: "OBJECT",
      properties: {
        isReadable: { type: "BOOLEAN" },
        confidence: { type: "NUMBER" },
      },
      required: ["isReadable", "confidence"],
    },
    productConsistency: {
      type: "OBJECT",
      properties: {
        sameProduct: { type: "BOOLEAN" },
        confidence: { type: "NUMBER" },
        notes: { type: "STRING" },
      },
      required: ["sameProduct", "confidence", "notes"],
    },
    nutritionFacts: {
      type: "OBJECT",
      properties: {
        found: { type: "BOOLEAN" },
        servingSizeAmount: { type: "NUMBER", nullable: true },
        servingSizeUnit: { type: "STRING", nullable: true },
        servingsPerPackage: { type: "NUMBER", nullable: true },
        perServing: {
          type: "OBJECT",
          properties: {
            energyKcal: { type: "NUMBER", nullable: true },
            totalFatG: { type: "NUMBER", nullable: true },
            saturatedFatG: { type: "NUMBER", nullable: true },
            sugarG: { type: "NUMBER", nullable: true },
            sodiumMg: { type: "NUMBER", nullable: true },
            proteinG: { type: "NUMBER", nullable: true },
            carbohydrateG: { type: "NUMBER", nullable: true },
          },
          required: ["energyKcal", "totalFatG", "saturatedFatG", "sugarG", "sodiumMg", "proteinG", "carbohydrateG"],
        },
      },
      required: ["found", "servingSizeAmount", "servingSizeUnit", "servingsPerPackage", "perServing"],
    },
    warnings: { type: "ARRAY", items: { type: "STRING" } },
    unknownFields: { type: "ARRAY", items: { type: "STRING" } },
  },
  required: [
    "productName",
    "brand",
    "classification",
    "registrationNumber",
    "registrationNumberConfidence",
    "ingredients",
    "manufacturer",
    "usage",
    "netContent",
    "labelInformation",
    "imageQuality",
    "productConsistency",
    "nutritionFacts",
    "warnings",
    "unknownFields",
  ],
} as const;

/**
 * Calls Gemini Vision with 1-3 images and returns a VALIDATED GeminiRawSchema.
 * Throws GeminiAIError for anything wrong with the model's output (empty
 * response, malformed JSON, failed schema validation) and GeminiAPIError for
 * transport/HTTP failures — the API route maps these to distinct error codes.
 */
export async function analyzeLabelImages(images: ImagePart[]): Promise<GeminiRawSchema> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    // Missing configuration is an operator problem, not a user problem —
    // still surfaced as API_ERROR so no stack trace/secret leaks to the UI.
    throw new GeminiAPIError("Missing GEMINI_API_KEY environment variable");
  }
  if (images.length === 0) {
    throw new GeminiAIError("ไม่มีภาพสำหรับวิเคราะห์");
  }

  const imageParts = images.map((img) => ({
    inlineData: { mimeType: img.mimeType, data: img.base64 },
  }));

  const userInstruction =
    images.length > 1
      ? `ได้รับภาพทั้งหมด ${images.length} ภาพ อ่านข้อมูลจากภาพผลิตภัณฑ์/ฉลาก/เลขทะเบียนเหล่านี้ จำแนกประเภทผลิตภัณฑ์ และตรวจสอบว่าทุกภาพเป็นสินค้าชิ้นเดียวกันหรือไม่ (productConsistency) แล้วตอบเป็น JSON ตาม schema เท่านั้น`
      : "อ่านข้อมูลจากภาพผลิตภัณฑ์/ฉลาก/เลขทะเบียนต่อไปนี้ จำแนกประเภทผลิตภัณฑ์ แล้วตอบเป็น JSON ตาม schema เท่านั้น";

  const body = {
    system_instruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
    contents: [
      {
        role: "user",
        parts: [{ text: userInstruction }, ...imageParts],
      },
    ],
    generationConfig: {
      temperature: 0.1,
      responseMimeType: "application/json",
      responseSchema: RESPONSE_SCHEMA,
    },
  };

  let response: Response;
  try {
    response = await fetch(GEMINI_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify(body),
      // Vision calls can be slow; fail fast rather than hang the request forever.
      signal: AbortSignal.timeout(30_000),
    });
  } catch (err) {
    throw new GeminiAPIError(`Network error calling Gemini API: ${(err as Error).message}`);
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new GeminiAPIError(`Gemini API returned ${response.status}: ${errText.slice(0, 300)}`);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new GeminiAPIError("Gemini API returned a non-JSON HTTP response");
  }

  const text = extractResponseText(payload);
  if (!text || text.trim().length === 0) {
    throw new GeminiAIError("AI ไม่ได้ส่งข้อมูลกลับมา (empty response)");
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(text);
  } catch {
    throw new GeminiAIError("AI ส่งข้อมูลกลับมาในรูปแบบที่ไม่ใช่ JSON ที่ถูกต้อง");
  }

  const validation = geminiRawSchema.safeParse(parsedJson);
  if (!validation.success) {
    throw new GeminiAIError(
      `AI ส่งข้อมูลที่ไม่ตรงตามโครงสร้างที่กำหนด: ${validation.error.issues[0]?.message ?? "schema mismatch"}`
    );
  }

  if (!isPlausibleGeminiData(validation.data)) {
    throw new GeminiAIError("AI ส่งข้อมูลที่มีค่าผิดปกติ (implausible values)");
  }

  // Belt-and-braces: strip any internal schema field names that slipped into
  // unknownFields (e.g. "saturatedFatG") before this data reaches any UI.
  return {
    ...validation.data,
    unknownFields: sanitizeUnknownFields(validation.data.unknownFields),
  };
}

/** Gemini's generateContent response nests text at candidates[0].content.parts[].text */
function extractResponseText(payload: unknown): string | null {
  if (typeof payload !== "object" || payload === null) return null;
  const candidates = (payload as { candidates?: unknown }).candidates;
  if (!Array.isArray(candidates) || candidates.length === 0) return null;

  const first = candidates[0] as { content?: { parts?: unknown } } | undefined;
  const parts = first?.content?.parts;
  if (!Array.isArray(parts)) return null;

  const textPart = parts.find(
    (p): p is { text: string } => typeof (p as { text?: unknown })?.text === "string"
  );
  return textPart?.text ?? null;
}
