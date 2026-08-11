# FDA Label Scanner

โครงงานเพื่อการศึกษา — ผู้ใช้ถ่าย/อัปโหลดรูปผลิตภัณฑ์และฉลาก ระบบใช้ AI (Gemini Vision) **จำแนกประเภทผลิตภัณฑ์**
(อาหาร / ยา / เครื่องสำอาง / ผลิตภัณฑ์ใช้กับร่างกาย / อุปกรณ์ทางการแพทย์ / อื่นๆ) แล้วอ่านข้อมูลบนฉลาก
ตรวจสอบเลขทะเบียน/เลข อย. และประเมินผลด้วยเกณฑ์ที่เหมาะกับแต่ละประเภท พร้อมเหตุผลประกอบทุกคะแนน

> ⚠️ นี่ไม่ใช่ระบบรับรองความปลอดภัยของผลิตภัณฑ์ ไม่ใช่คำแนะนำทางการแพทย์เฉพาะบุคคล
> และไม่ใช่การรับรองจากสำนักงานคณะกรรมการอาหารและยา (อย.)
> เป็นเพียงการประเมินความครบถ้วน/ความน่าเชื่อถือของข้อมูลที่ปรากฏบนฉลากด้วยความช่วยเหลือของ AI

---

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript (strict mode) |
| Styling | Tailwind CSS |
| AI Vision | Google Gemini API (`gemini-3.5-flash` by default) |
| Schema validation | Zod |
| Database | **None** — by design (see project philosophy) |

No authentication, user accounts, admin panel, database, ORM, or payment system — this is intentionally
a single-flow, stateless tool.

---

## Setup

```bash
npm install
cp .env.example .env.local
# edit .env.local and paste your Gemini API key from https://aistudio.google.com/apikey
npm run dev
```

Open http://localhost:3000

### Environment variables

| Variable | Required | Description |
|---|---|---|
| `GEMINI_API_KEY` | Yes | Server-only. Never referenced by any client component. |
| `GEMINI_MODEL` | No | Defaults to `gemini-3.5-flash`. |

`GEMINI_API_KEY` is read exactly once, inside `lib/gemini.ts`, which is marked `import "server-only"` —
importing it from a client component is a **build error**, not just a lint warning. The key is also
excluded from git via `.gitignore` (`.env.local` is never committed).

---

## Architecture

```
User
 ↓
Upload / Capture Images (product / label / เลขทะเบียน — at least 1 required)
 ↓
[Client] app/scan/page.tsx  — state machine: IDLE → UPLOADING → ANALYZING → VALIDATING → SUCCESS/ERROR
 ↓
[Server] app/api/analyze/route.ts
   ├─ 1. File validation           (lib/validation.ts)   — type, size, corruption (magic bytes)
   ├─ 2. Gemini Vision call        (lib/gemini.ts)        — classification + structured data, NEVER a score
   ├─ 3. Schema validation         (lib/schemas.ts)        — Zod: types, required fields, plausibility
   ├─ 4. Business validation       (lib/validation.ts)    — registration confidence, image quality,
   │                                                          classification confidence
   └─ 5. Category-specific Scoring (lib/scoring/)          — the ONLY place a final score is computed
 ↓
Result (sessionStorage → /result page, rendered per category)
```

Gemini is a **reader and classifier**, not a **judge**. It returns structured observations
(`productName`, `brand`, `classification`, `registrationNumber`, `registrationNumberConfidence`,
`ingredients`, `manufacturer`, `usage`, `netContent`, `labelInformation`, `imageQuality`,
`productConsistency`, `nutritionFacts`, `warnings`, `unknownFields`) — it is never asked for and never
permitted to return a final score, traffic light color, or safety verdict. The scoring engines in
`lib/scoring/` are deterministic application code that consume that data.

### Product classification (Step 1)

Gemini classifies every scan into one of: `FOOD`, `MEDICINE`, `COSMETIC`, `BODY_PRODUCT`,
`MEDICAL_DEVICE`, `OTHER`, `UNKNOWN`, with a confidence score. If the category is `UNKNOWN` or
confidence is below `CATEGORY_CONFIDENCE_THRESHOLD` (0.55, in `lib/validation.ts`), the API returns
`LOW_CONFIDENCE_CATEGORY` instead of attempting to score — the app never guesses which scoring rubric
to apply. This mirrors how `IMAGE_UNREADABLE` is handled: it's a request to retake the photo, not a result.

### Scoring engines (`lib/scoring/`)

```
lib/scoring/
├── index.ts        dispatcher — routes to food.ts or registration.ts by category
├── shared.ts        score tiers, traffic-light mapping, the product-consistency gate
├── food.ts           Nutrition Traffic Light engine (category === "FOOD")
└── registration.ts   completeness-based engine (MEDICINE / COSMETIC / BODY_PRODUCT / MEDICAL_DEVICE / OTHER)
```

**Why one shared `registration.ts` instead of 5 near-identical files:** the underlying question for
MEDICINE, COSMETIC, BODY_PRODUCT, MEDICAL_DEVICE, and OTHER is structurally the same — "is there a
verifiable registration number, and is the label's key information present?" Only the *field labels*
and which field counts as "key content" differ (e.g. "active ingredient" for medicine vs. "intended use"
for a medical device — see the `CATEGORY_COPY` table in that file). Five files that only swap variable
names would be harder to keep consistent and harder to explain to a committee than one parameterized
scorer. FOOD is intentionally **not** part of this, since nutrition-based scoring is a fundamentally
different kind of analysis — it lives in its own file.

### The registration-number rule — changed from this project's earlier version

An earlier version of this project used an absolute rule: no registration number → score is hard-set to
`0` and no other criterion is evaluated at all. Based on the current project brief's explicit wording
("**ลดคะแนนส่วนที่เกี่ยวข้องอย่างชัดเจน**" — *clearly reduce the score of the related portion* — rather
than "set to zero and stop"), this version uses a **softer rule**: a missing/unverifiable registration
number reduces just that criterion to `0` points (the largest single weight in every rubric — 30/100 for
registration-based categories, 20/100 for FOOD), while every other criterion is still evaluated normally.
This is deliberately less blunt than the old rule, in line with the brief's explicit instruction not to
conflate "no registration number" with "dangerous product." The missing-number message is still always
shown prominently (`result.registrationWarningMessage`), separately from the numeric score.

**If you specifically want the old hard-zero behavior back for FOOD/registration categories, that's a
one-line change** — replace the "reduce to 0 points" logic at the top of `scoreFood()` /
`scoreRegistrationBased()` with an early return, the same pattern still used for the product-mismatch
gate in `lib/scoring/shared.ts`.

### Nutrition Traffic Light algorithm (`lib/scoring/food.ts`)

```
Image → Gemini reads Nutrition Facts numbers (per serving only) → JSON
      → analyzeNutrition (classifyNutrient per nutrient)
      → calculateNutritionScore (deterministic point table)
      → calculateTrafficLight (score → green/yellow/red)
```

- Gemini reads **numbers only** — per-serving values for energy, total fat, saturated fat, sugar,
  sodium, protein, and carbohydrate, plus serving size and servings-per-package. It never colors,
  scores, or judges these numbers.
- Only **fat, saturated fat, sugar, and sodium** get a traffic-light color — these are the nutrients
  most front-of-pack labelling schemes suggest limiting. Energy, protein, and carbohydrate are shown as
  plain informational values with no light, since there's no similarly simple, broadly-agreed "limit"
  logic for them at the per-serving level.
- **Thresholds are simplified and illustrative, per serving** (`NUTRIENT_THRESHOLDS` in `food.ts`) —
  loosely adapted from the general idea behind common front-of-pack schemes. **These are NOT Thailand's
  official Nutrition Labelling Guideline thresholds** and must not be presented as regulatory or medical
  guidance. This is stated in the UI itself, under the nutrition panel.
- If a nutrient value wasn't readable, its light is `null` ("ไม่พบข้อมูล") and it scores 0 points —
  never guessed as green or red. If the label had **no readable Nutrition Facts panel at all**
  (`nutritionFacts.found === false`), every nutrient is treated this way and a dedicated warning is
  shown, per the brief's explicit rule: *"ห้ามสร้างผลลัพธ์ทางโภชนาการจากการเดา"* (never fabricate a
  nutrition result by guessing).
- **Serving vs. package**: all nutrient values and their colors are always **per serving**, and the UI
  labels them as such explicitly ("โภชนาการต่อ 1 หน่วยบริโภค"). A separate, non-color-coded reference
  line ("พลังงานรวมทั้งบรรจุภัณฑ์ (โดยประมาณ)") is shown only when `servingsPerPackage` is known, computed
  as `perServing × servingsPerPackage`, and is never blended into the per-serving traffic-light values.

### Scoring tables

**Registration-based categories** (`lib/scoring/registration.ts` → `REGISTRATION_MAX_POINTS`), used by
MEDICINE, COSMETIC, BODY_PRODUCT, MEDICAL_DEVICE, OTHER:

| Criteria | Points |
|---|---|
| เลขทะเบียน/เลข อย. ที่ยืนยันได้ | 30 |
| "เนื้อหาสำคัญ" ของหมวดนั้น (สารออกฤทธิ์ / ส่วนประกอบ / วัตถุประสงค์การใช้งาน) | 20 |
| ผู้ผลิต/ผู้จัดจำหน่าย | 15 |
| วิธีใช้/คำเตือน | 15 |
| ข้อมูลฉลากครบถ้วน (proportional) | 10 |
| คุณภาพข้อมูลที่อ่านได้ (proportional to Gemini's own confidence) | 10 |
| **รวม** | **100** |

**FOOD** (`lib/scoring/food.ts` → `FOOD_MAX_POINTS`):

| Criteria | Points |
|---|---|
| เลข อย. อาหารที่ยืนยันได้ | 20 |
| ไขมันทั้งหมด (traffic light) | 12 |
| ไขมันอิ่มตัว (traffic light) | 8 |
| น้ำตาล (traffic light) | 15 |
| โซเดียม (traffic light) | 15 |
| ข้อมูลฉลากครบถ้วน (proportional) | 15 |
| คุณภาพข้อมูลที่อ่านได้ (proportional) | 15 |
| **รวม** | **100** |

Score tiers (shared across every category, via `levelFromScore` in `lib/scoring/shared.ts`):
- 80–100 → green / "ดี" (category-specific label text)
- 60–79 → yellow / "ปานกลาง" (category-specific label text)
- 0–59 → red / "ควรตรวจสอบ" (category-specific label text)

`product_mismatch` (see below) always overrides tiering entirely with `score = 0`.

### Why there's no "ปลอดภัย / เชื่อถือได้" badge

A natural request when a score is high is to show something like "ปลอดภัย มี อย. เชื่อถือได้" (safe, has
a verified FDA number, trustworthy). This project deliberately does **not** do that, for the same reason
stated repeatedly in the original brief itself ("ห้ามใช้ข้อความ ปลอดภัย 100%", "อย่าอ้างว่าระบบสามารถยืนยัน
ว่าผลิตภัณฑ์ปลอดภัย"): the system only reads text off a photo — it never checks a real government
registry — so it has no way to know whether a registration number is genuine or copied from somewhere
else. Labelling a result "ปลอดภัย/เชื่อถือได้" would present that limitation as a certification, which is
the exact failure mode the brief was written to prevent (e.g. a photographed counterfeit with a real-
looking number copied onto it would pass as "verified").

Instead, when `level === "good"` and a registration number was verified, `ResultDetails.tsx` shows a
narrower, factual badge: *"พบเลขทะเบียน/เลข อย. ที่ยืนยันได้ และข้อมูลบนฉลากครบถ้วน"* — a claim about what
the system actually checked (the label's data), not a claim about the product's real-world safety.

### The product-consistency gate (unchanged, applies to every category)

When more than one image is submitted, the product photo and the label/registration-number photo must
appear to be the **same physical product** (Gemini compares brand, packaging, and label design). If
Gemini is reasonably confident (`confidence ≥ 0.5`) they do **not** match, the system sets `score = 0`
and stops before even checking the registration number — pairing a genuine registration number with an
unrelated product photo must never produce a clean score. This check is skipped for single-image scans.

---

## Project structure

```
app/
├── page.tsx              home / hero
├── scan/page.tsx          3-slot capture flow + client state machine
├── result/page.tsx        reads result from sessionStorage, renders category badge + score + breakdown
└── api/analyze/route.ts   the only place GEMINI_API_KEY is read

components/
├── ImageUploader.tsx       single capture/upload slot with client-side validation + compression
├── ScanCard.tsx            step card wrapper (used on /scan)
├── ScoreCard.tsx           circular traffic-light score badge (used on /result)
├── NutritionPanel.tsx      per-serving nutrient breakdown with traffic lights (FOOD only)
├── ResultDetails.tsx       extracted data + score reasoning + advice + warnings
├── LoadingState.tsx        UPLOADING / ANALYZING / VALIDATING visual
├── ErrorState.tsx          plain-language error + retry
└── ViewfinderFrame.tsx     shared corner-bracket visual (design signature)

lib/
├── gemini.ts          server-only Gemini Vision client (classification + extraction)
├── scoring/            category-specific scoring engines — see "Scoring engines" above
├── validation.ts       file validation + registration/image-quality/classification/consistency rules
├── schemas.ts           Zod schema for Gemini's raw JSON response
├── image-compress.ts    client-side image downscaling before upload
└── client-storage.ts    sessionStorage key used to pass results between pages (no DB)

types/
└── scan.ts   shared TypeScript types, category labels, and error-code copy
```

---

## Validation coverage

- **File**: JPG/PNG/WEBP only, size limits, magic-byte signature check to catch corrupted/renamed files.
- **Image**: quality/readability comes from Gemini's own `imageQuality` self-report; if nothing could be
  read at all, the API returns `IMAGE_UNREADABLE` instead of a score.
- **AI response**: empty response, malformed JSON, missing/mistyped fields, implausible values (e.g.
  confidence outside 0–1, a registration number that's actually a paragraph, a nutrition number outside
  a sane per-serving range) are all caught before any of that data reaches a scoring engine — see
  `lib/schemas.ts` and `analyzeLabelImages` in `lib/gemini.ts`.
- **Classification**: `UNKNOWN` category or confidence below threshold → `LOW_CONFIDENCE_CATEGORY`,
  never a guessed scoring path.
- **Nutrition**: negative/impossible numbers are rejected by the Zod schema range checks (AI_ERROR,
  forces a retry) rather than silently clamped; missing serving size or a missing panel entirely is
  handled explicitly (see "Nutrition Traffic Light algorithm" above), never guessed.
- **Registration**: missing number, low confidence, or a malformed shape → that criterion scores 0 and
  a dedicated message is shown (see "The registration-number rule" above).
- **Product consistency**: multi-image scans of apparently different products are hard-gated to score 0.

---

## Manual test scenarios

| # | Scenario | How to test | Expected |
|---|---|---|---|
| 1 | Gemini API พื้นฐาน | สแกนสินค้าจริงที่มีฉลากชัดเจน | วิเคราะห์สำเร็จ, ได้ category + score |
| 2 | FOOD | สแกนอาหาร/เครื่องดื่มที่มีตารางโภชนาการ | แสดง Nutrition Traffic Light, ค่าต่อหน่วยบริโภคถูกระบุชัดเจน |
| 3 | MEDICINE | สแกนกล่องยาที่มีเลขทะเบียน | แสดงข้อมูลทะเบียน + สารออกฤทธิ์ + advice ไม่แนะนำขนาดยา |
| 4 | COSMETIC | สแกนเครื่องสำอางที่มีเลขที่จดแจ้ง | แสดงข้อมูลฉลาก + ส่วนประกอบ, ไม่มีคำว่า "ปลอดภัย 100%" |
| 5 | MEDICAL_DEVICE | สแกนอุปกรณ์การแพทย์ | แสดงข้อมูลทะเบียน + วัตถุประสงค์การใช้งาน |
| 6 | ไม่มีเลขทะเบียน/เลข อย. | ใช้สินค้าที่ไม่มีเลขทะเบียนบนฉลาก | เกณฑ์เลขทะเบียนได้ 0 คะแนน, ข้อความแจ้งชัดเจน, **คะแนนรวมไม่ใช่ 0 เสมอไป** (ดู "The registration-number rule") |
| 7 | ไม่มีข้อมูลโภชนาการ (FOOD) | สแกนอาหารที่ไม่มีตารางโภชนาการ | ไม่มี traffic light ปลอม, ขึ้นข้อความ "ไม่พบข้อมูลโภชนาการ..." |
| 8 | Gemini ตอบ JSON ผิด/ค่าผิดปกติ | ค่าตัวเลขนอกช่วงที่กำหนดใน schema | `AI_ERROR` |
| 9 | ภาพเบลอ/มืดสนิท | อัปโหลดภาพเบลอจนอ่านอะไรไม่ได้เลย | `IMAGE_UNREADABLE` |
| 10 | จำแนกประเภทไม่ได้ | ถ่ายภาพที่ไม่มีข้อมูลผลิตภัณฑ์ชัดเจน | `LOW_CONFIDENCE_CATEGORY` |
| 11 | ภาพคนละสินค้า | ถ่ายรูปผลิตภัณฑ์ A คู่กับฉลาก/เลขทะเบียนของสินค้า B | `score = 0`, สถานะ "ภาพอาจไม่ใช่สินค้าเดียวกัน" |
| 12 | Responsive UI | เปิดบนมือถือ/แท็บเล็ต/เดสก์ท็อป | Layout ใช้งานได้ปกติทุกขนาดจอ |

---

## Known limitations

- Blur/darkness/"is this even a label" detection relies entirely on Gemini's own self-reported
  `imageQuality`, not independent pixel-level analysis (no image-processing library is used, to keep
  the architecture simple and explainable).
- The registration-number-shape check (`REGISTRATION_NUMBER_PATTERN` in `lib/validation.ts`) is a loose
  sanity check, not an authoritative format validator against any specific category's real numbering
  scheme — it exists only to reject obvious non-numbers.
- **Nutrition thresholds are simplified and illustrative**, not Thailand's official Nutrition Labelling
  Guideline (see "Nutrition Traffic Light algorithm" above) — appropriate for a school project
  demonstration, not for real dietary decisions.
- The registration-based scoring rubric uses **the same point weights across MEDICINE / COSMETIC /
  BODY_PRODUCT / MEDICAL_DEVICE / OTHER** — only field labels differ per category. This is a deliberate
  simplicity trade-off (see "Scoring engines" above) rather than category-specific weight tuning that
  would need real domain expertise to justify.
- No persistence: refreshing `/result` directly (without going through `/scan`) shows "ไม่พบผลการตรวจสอบ"
  because results live only in `sessionStorage` for the current tab, by design (no database).
- This tool cannot verify a product against any real government registry — it only assesses whether the
  label *itself* presents plausible, complete, legible information.
- Product-consistency detection relies on Gemini's own visual judgement (brand, packaging, design) rather
  than any registry — it catches obviously mismatched photos, not subtle counterfeits.

---

## Deploying to Vercel

### 1. Push to GitHub

```bash
git init
git add .
git commit -m "FDA Label Scanner"
git branch -M main
git remote add origin <your-repo-url>
git push -u origin main
```

`.gitignore` already excludes `node_modules` and `.env.local`, so your Gemini API key is never committed.

### 2. Import the project into Vercel

Go to [vercel.com/new](https://vercel.com/new), import the GitHub repo. Vercel auto-detects Next.js —
no build command changes needed (`next build` / `.next` output are the defaults).

### 3. Set environment variables

In **Project Settings → Environment Variables**, add:

| Key | Value | Environments |
|---|---|---|
| `GEMINI_API_KEY` | your key from [aistudio.google.com/apikey](https://aistudio.google.com/apikey) | Production, Preview, Development |
| `GEMINI_MODEL` | `gemini-3.5-flash` (optional — this is already the default) | all |

Redeploy after adding env vars if you added them after the first deploy (Vercel only injects env vars
into new builds, not already-built ones).

### 4. Two Vercel-specific constraints already handled in this codebase

These aren't optional tuning — without them, `/api/analyze` will fail in production even though it
works fine locally:

- **Function timeout**: Vercel Serverless Functions default to a 10-second timeout on the Hobby plan,
  but a Gemini vision call can take longer than that. `app/api/analyze/route.ts` already exports
  `export const maxDuration = 60;` to raise this to 60 seconds (the Hobby-plan ceiling without Fluid
  Compute). If you're still seeing `504 FUNCTION_INVOCATION_TIMEOUT`, check that this line is present.
- **Request body size**: Vercel hard-caps Serverless Function request bodies at **4.5MB** — this cannot
  be raised via config on any plan. A single uncompressed phone photo is often 3-10MB, so uploading 3
  photos would blow this limit immediately. To handle this, `ImageUploader.tsx` downscales/re-encodes
  every image client-side (`lib/image-compress.ts`, max 1600px, JPEG quality 0.82) before it's added to
  the upload — and the server independently enforces `MAX_TOTAL_REQUEST_BYTES` (4MB combined) in
  `app/api/analyze/route.ts` as a second line of defense. If you deploy somewhere without this body-size
  ceiling, both limits can be raised freely.

### 5. Verify after deploy

- Open the deployed `/scan` page, run a real scan, and confirm you land on `/result` with a score.
- If something fails, check **Vercel Dashboard → your project → Functions → Logs** for the `/api/analyze`
  invocation — errors there (missing API key, Gemini quota, etc.) are not shown to the end user by
  design (see ERROR STATES), so the logs are where you'll actually see what went wrong.
