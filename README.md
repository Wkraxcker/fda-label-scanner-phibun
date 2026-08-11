# 🔎 FDA Label Scanner

> **AI-Powered Product Label Analysis for Education**

ระบบวิเคราะห์ฉลากผลิตภัณฑ์ด้วย AI สำหรับโครงงานการศึกษา ผู้ใช้สามารถ **ถ่ายภาพหรืออัปโหลดรูปผลิตภัณฑ์และฉลาก** จากนั้นระบบจะใช้ **Google Gemini Vision** เพื่ออ่านและจำแนกข้อมูลบนฉลาก พร้อมประเมินความครบถ้วนของข้อมูลตามเกณฑ์ที่แตกต่างกันในแต่ละประเภทผลิตภัณฑ์

ระบบรองรับการจำแนกผลิตภัณฑ์เป็น

* 🍱 อาหาร
* 💊 ยา
* 🧴 เครื่องสำอาง
* 🧼 ผลิตภัณฑ์ที่ใช้กับร่างกาย
* 🩺 อุปกรณ์ทางการแพทย์
* 📦 อื่น ๆ

พร้อมแสดง **คะแนน, ระดับผลการประเมิน, ข้อมูลที่อ่านได้ และเหตุผลของคะแนน** อย่างชัดเจน

> [!IMPORTANT]
> **FDA Label Scanner ไม่ใช่ระบบรับรองความปลอดภัยของผลิตภัณฑ์**
>
> ระบบไม่ได้ตรวจสอบข้อมูลกับฐานข้อมูลของสำนักงานคณะกรรมการอาหารและยา (อย.) โดยตรง และไม่ใช่คำแนะนำทางการแพทย์หรือการรับรองผลิตภัณฑ์
>
> คะแนนที่แสดงเป็นการประเมิน **ความครบถ้วน ความชัดเจน และความน่าเชื่อถือของข้อมูลที่ปรากฏบนฉลากจากภาพ** โดยใช้ AI ช่วยอ่านข้อมูลเท่านั้น

---

## ✨ Highlights

* 🤖 **AI Vision Analysis** — ใช้ Gemini Vision อ่านข้อมูลจากภาพ
* 🏷️ **Automatic Classification** — จำแนกประเภทผลิตภัณฑ์อัตโนมัติ
* 🔢 **Registration Number Detection** — ตรวจหาเลขทะเบียน / เลข อย.
* 🍎 **Nutrition Traffic Light** — วิเคราะห์ข้อมูลโภชนาการสำหรับอาหาร
* 📊 **Deterministic Scoring** — คะแนนคำนวณด้วยกฎของระบบ ไม่ให้ AI ตัดสินคะแนนเอง
* 🧩 **Category-specific Evaluation** — ใช้เกณฑ์ที่เหมาะสมกับแต่ละประเภท
* 🔍 **Product Consistency Check** — ตรวจสอบว่าภาพหลายใบเป็นผลิตภัณฑ์เดียวกัน
* 🛡️ **Server-side API Protection** — API Key ไม่ถูกส่งไปยัง Client
* 📱 **Responsive UI** — รองรับมือถือ แท็บเล็ต และ Desktop
* ⚡ **Stateless Architecture** — ไม่ต้องมี Account หรือ Database

---

# 🏗️ Tech Stack

| Layer          | Technology               |
| -------------- | ------------------------ |
| Framework      | Next.js 16 — App Router  |
| Language       | TypeScript — Strict Mode |
| Styling        | Tailwind CSS             |
| AI Vision      | Google Gemini API        |
| Validation     | Zod                      |
| Storage        | `sessionStorage`         |
| Database       | None                     |
| Authentication | None                     |
| Deployment     | Vercel                   |

โปรเจกต์นี้ตั้งใจออกแบบให้เป็น **Single-flow, Stateless Application**

ไม่มี:

* ❌ Authentication
* ❌ User Accounts
* ❌ Admin Panel
* ❌ Database
* ❌ ORM
* ❌ Payment System

แนวคิดคือให้ผู้ใช้เปิดเว็บไซต์ → สแกน → วิเคราะห์ → ดูผลลัพธ์ โดยไม่ต้องสร้างบัญชีหรือเก็บข้อมูลผู้ใช้ไว้บน Server

---

# 🚀 Getting Started

## 1. Clone Repository

```bash
git clone <your-repository-url>
cd fda-label-scanner
```

## 2. Install Dependencies

```bash
npm install
```

## 3. Configure Environment Variables

สร้างไฟล์ `.env.local`

```bash
cp .env.example .env.local
```

จากนั้นเพิ่ม Gemini API Key

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash
```

สามารถสร้าง API Key ได้จาก Google AI Studio

[Google AI Studio API Keys](https://aistudio.google.com/apikey?utm_source=chatgpt.com)

## 4. Start Development Server

```bash
npm run dev
```

เปิดเว็บไซต์ที่

```text
http://localhost:3000
```

---

# 🔐 Environment Variables

| Variable         | Required | Description                                      |
| ---------------- | -------: | ------------------------------------------------ |
| `GEMINI_API_KEY` |        ✅ | API Key สำหรับเรียก Gemini — ใช้เฉพาะฝั่ง Server |
| `GEMINI_MODEL`   |        ❌ | ชื่อ Gemini Model — หากไม่กำหนดจะใช้ค่า Default  |

### Security

`GEMINI_API_KEY` ถูกอ่านจาก `lib/gemini.ts` ซึ่งเป็น Server-only module

```ts
import "server-only";
```

ดังนั้น API Key จะไม่ถูกส่งไปยัง Client Component

นอกจากนี้ `.env.local` ยังถูกเพิ่มไว้ใน `.gitignore` เพื่อป้องกันการ Commit API Key ขึ้น Git Repository

> **ห้ามใส่ `GEMINI_API_KEY` ใน Client Component หรือ `NEXT_PUBLIC_*`**

---

# 🧠 System Architecture

ระบบแบ่งการทำงานออกเป็นหลายขั้นตอนเพื่อแยกหน้าที่ของ **AI**, **Validation** และ **Scoring** ออกจากกัน

```text
                         ┌─────────────────┐
                         │      User       │
                         └────────┬────────┘
                                  │
                                  ▼
                    ┌─────────────────────────┐
                    │ Upload / Capture Images │
                    └────────────┬────────────┘
                                 │
                                 ▼
                 ┌──────────────────────────────┐
                 │        Client / Next.js       │
                 │                              │
                 │ IDLE                         │
                 │   ↓                          │
                 │ UPLOADING                    │
                 │   ↓                          │
                 │ ANALYZING                    │
                 │   ↓                          │
                 │ VALIDATING                   │
                 │   ↓                          │
                 │ SUCCESS / ERROR              │
                 └──────────────┬───────────────┘
                                │
                                ▼
                  ┌───────────────────────────┐
                  │     /api/analyze          │
                  │      Server Route         │
                  └────────────┬──────────────┘
                               │
             ┌─────────────────┼─────────────────┐
             ▼                 ▼                 ▼
      File Validation    Gemini Vision      Zod Schema
             │                 │                 │
             └─────────────────┼─────────────────┘
                               ▼
                     Business Validation
                               │
                               ▼
                     Category Classification
                               │
                               ▼
                       Scoring Engine
                               │
                               ▼
                         Final Result
                               │
                               ▼
                    sessionStorage
                               │
                               ▼
                         /result
```

---

# 🤖 AI Philosophy

หัวใจสำคัญของระบบคือ

> **Gemini เป็น Reader & Classifier ไม่ใช่ Judge**

Gemini มีหน้าที่ **อ่านและจัดโครงสร้างข้อมูลจากภาพ** เท่านั้น

ตัวอย่างข้อมูลที่ Gemini สามารถส่งกลับมา ได้แก่

```text
productName
brand
classification
registrationNumber
registrationNumberConfidence
ingredients
manufacturer
usage
netContent
labelInformation
imageQuality
productConsistency
nutritionFacts
warnings
unknownFields
```

Gemini **จะไม่ถูกขอให้คำนวณคะแนนสุดท้าย**

และระบบไม่อนุญาตให้ AI ส่งผลลัพธ์ประเภท

```text
score
traffic-light color
safety verdict
```

กลับมาโดยตรง

คะแนนทั้งหมดถูกคำนวณโดย **Deterministic Scoring Engine** ภายใน

```text
lib/scoring/
```

แนวคิดนี้ช่วยให้ระบบ

* อธิบายคะแนนได้
* ตรวจสอบ Logic ได้
* ทำซ้ำผลลัพธ์ได้ง่ายกว่า
* ลดความเสี่ยงจากการให้ AI ตัดสินแบบอิสระ

---

# 🏷️ Product Classification

ทุกการสแกนจะเริ่มต้นด้วยการจำแนกประเภทผลิตภัณฑ์

```text
FOOD
MEDICINE
COSMETIC
BODY_PRODUCT
MEDICAL_DEVICE
OTHER
UNKNOWN
```

Gemini จะส่ง Classification พร้อม Confidence

ตัวอย่าง

```json
{
  "classification": "FOOD",
  "confidence": 0.91
}
```

ระบบกำหนดค่า

```text
CATEGORY_CONFIDENCE_THRESHOLD = 0.55
```

หาก

```text
classification === UNKNOWN
```

หรือ

```text
confidence < 0.55
```

ระบบจะหยุดการประเมินและส่ง

```text
LOW_CONFIDENCE_CATEGORY
```

แทนการเดาว่าควรใช้เกณฑ์ของหมวดใด

> หลักการเดียวกับภาพที่อ่านไม่ได้ — **ระบบจะไม่สร้างผลลัพธ์จากข้อมูลที่ไม่เพียงพอ**

---

# 📊 Scoring Engine

ระบบใช้ Scoring Engine แยกออกจาก AI โดยเฉพาะ

```text
lib/scoring/
├── index.ts
├── shared.ts
├── food.ts
└── registration.ts
```

### `index.ts`

ทำหน้าที่เป็น Dispatcher

```text
FOOD
   ↓
food.ts

MEDICINE
COSMETIC
BODY_PRODUCT
MEDICAL_DEVICE
OTHER
   ↓
registration.ts
```

### `shared.ts`

เก็บ Logic ที่ใช้ร่วมกัน เช่น

* Score tiers
* Traffic-light mapping
* Product consistency gate

### `food.ts`

ใช้เฉพาะกับผลิตภัณฑ์ประเภทอาหาร

โดยเน้นการวิเคราะห์ข้อมูลโภชนาการ

### `registration.ts`

ใช้ร่วมกันสำหรับ

* MEDICINE
* COSMETIC
* BODY_PRODUCT
* MEDICAL_DEVICE
* OTHER

เนื่องจากทั้ง 5 หมวดมีโครงสร้างการประเมินพื้นฐานคล้ายกัน คือ

> มีเลขทะเบียนที่ตรวจสอบได้หรือไม่ และข้อมูลสำคัญบนฉลากครบถ้วนหรือไม่

จะแตกต่างกันเพียง **ข้อมูลสำคัญของแต่ละประเภท**

ตัวอย่าง

```text
MEDICINE
→ สารออกฤทธิ์

MEDICAL_DEVICE
→ วัตถุประสงค์การใช้งาน

COSMETIC
→ ส่วนประกอบ
```

จึงเลือกใช้ Scoring Engine แบบ Parameterized แทนการสร้างไฟล์ซ้ำกัน 5 ไฟล์

---

# 🔢 Registration Number Rule

ระบบไม่ได้ใช้กฎแบบ

```text
ไม่มีเลขทะเบียน = คะแนนทั้งหมด 0
```

แต่ใช้แนวทางที่ละเอียดกว่า

```text
ไม่มี / ยืนยันเลขทะเบียนไม่ได้
            ↓
Criterion ของเลขทะเบียน = 0 คะแนน
            ↓
Criterion อื่นยังสามารถประเมินได้ตามปกติ
```

เหตุผลคือ

> **การไม่มีเลขทะเบียนที่อ่านได้จากภาพ ไม่ได้แปลว่าผลิตภัณฑ์นั้นเป็นอันตรายโดยอัตโนมัติ**

ดังนั้นระบบจะลดคะแนนเฉพาะส่วนที่เกี่ยวข้อง

### Registration-based categories

เลขทะเบียนมีน้ำหนัก

```text
30 / 100 คะแนน
```

### FOOD

เลข อย. อาหารมีน้ำหนัก

```text
20 / 100 คะแนน
```

ระบบจะแสดงข้อความแจ้งเตือนเกี่ยวกับเลขทะเบียนแยกออกจากคะแนนเสมอ

```text
result.registrationWarningMessage
```

---

# 🍎 Nutrition Traffic Light

อาหารใช้ Scoring Engine คนละรูปแบบกับหมวดอื่น

```text
Image
  ↓
Gemini อ่าน Nutrition Facts
  ↓
Structured JSON
  ↓
analyzeNutrition()
  ↓
calculateNutritionScore()
  ↓
calculateTrafficLight()
  ↓
Result
```

Gemini มีหน้าที่อ่าน **ตัวเลขจากฉลาก**

เช่น

* พลังงาน
* ไขมันทั้งหมด
* ไขมันอิ่มตัว
* น้ำตาล
* โซเดียม
* โปรตีน
* คาร์โบไฮเดรต
* ขนาดหนึ่งหน่วยบริโภค
* จำนวนหน่วยบริโภคต่อบรรจุภัณฑ์

แต่ Gemini จะไม่เป็นผู้ตัดสินสีหรือคะแนน

---

## 🚦 Traffic Light

ระบบใช้สีเฉพาะกับ

* ไขมันทั้งหมด
* ไขมันอิ่มตัว
* น้ำตาล
* โซเดียม

ส่วน

* พลังงาน
* โปรตีน
* คาร์โบไฮเดรต

จะแสดงเป็นข้อมูลประกอบโดยไม่มี Traffic Light

---

## ⚠️ Nutrition Data Integrity

หากระบบอ่านค่าบางรายการไม่ได้

```text
light = null
```

และแสดง

```text
ไม่พบข้อมูล
```

แทนการเดาว่าเป็นสีเขียวหรือสีแดง

หากไม่มี Nutrition Facts Panel ที่อ่านได้เลย

```text
nutritionFacts.found === false
```

ระบบจะไม่สร้างผลลัพธ์ทางโภชนาการจากการคาดเดา

> **ห้ามสร้างผลลัพธ์ทางโภชนาการจากการเดา**

---

## 🥣 Serving Size

ค่าทางโภชนาการทั้งหมดใน Traffic Light จะอ้างอิง

```text
ต่อ 1 หน่วยบริโภค
```

หากระบบทราบจำนวนหน่วยบริโภคต่อบรรจุภัณฑ์ จะสามารถแสดงข้อมูลเพิ่มเติม

```text
พลังงานรวมทั้งบรรจุภัณฑ์ (โดยประมาณ)
```

โดยคำนวณจาก

```text
ค่าต่อหนึ่งหน่วยบริโภค
×
จำนวนหน่วยบริโภค
```

ข้อมูลนี้เป็นเพียง Reference และไม่ถูกนำไปปนกับ Traffic Light แบบต่อหนึ่งหน่วยบริโภค

---

# 📐 Scoring Rubrics

## Registration-based Products

ใช้กับ

```text
MEDICINE
COSMETIC
BODY_PRODUCT
MEDICAL_DEVICE
OTHER
```

| เกณฑ์                             |   คะแนน |
| --------------------------------- | ------: |
| เลขทะเบียน / เลข อย. ที่ยืนยันได้ |      30 |
| เนื้อหาสำคัญของหมวด               |      20 |
| ผู้ผลิต / ผู้จัดจำหน่าย           |      15 |
| วิธีใช้ / คำเตือน                 |      15 |
| ความครบถ้วนของข้อมูลฉลาก          |      10 |
| คุณภาพข้อมูลที่อ่านได้            |      10 |
| **รวม**                           | **100** |

---

## FOOD

| เกณฑ์                     |   คะแนน |
| ------------------------- | ------: |
| เลข อย. อาหารที่ยืนยันได้ |      20 |
| ไขมันทั้งหมด              |      12 |
| ไขมันอิ่มตัว              |       8 |
| น้ำตาล                    |      15 |
| โซเดียม                   |      15 |
| ความครบถ้วนของข้อมูลฉลาก  |      15 |
| คุณภาพข้อมูลที่อ่านได้    |      15 |
| **รวม**                   | **100** |

---

# 🟢🟡🔴 Score Levels

ระบบใช้เกณฑ์กลางร่วมกันทุกประเภท

|  คะแนน | ระดับ          | สี |
| -----: | -------------- | -- |
| 80–100 | **ดี**         | 🟢 |
|  60–79 | **ปานกลาง**    | 🟡 |
|   0–59 | **ควรตรวจสอบ** | 🔴 |

ข้อความที่แสดงสามารถแตกต่างกันตามประเภทผลิตภัณฑ์ได้

---

# 🚫 No "100% Safe" Badge

ระบบจะไม่แสดงข้อความ เช่น

```text
ปลอดภัย 100%
ปลอดภัย
เชื่อถือได้
ผ่าน อย.
```

แม้ว่าคะแนนจะสูงก็ตาม

เหตุผลคือระบบไม่ได้เชื่อมต่อกับฐานข้อมูลรัฐบาลเพื่อยืนยันว่าเลขทะเบียนนั้นเป็นของจริง และไม่สามารถตรวจสอบได้ว่าผลิตภัณฑ์ในภาพเป็นของแท้หรือไม่

ดังนั้น

```text
พบเลขทะเบียน
≠
ยืนยันว่าผลิตภัณฑ์ปลอดภัย
```

หากผลลัพธ์อยู่ในระดับ `good` และพบเลขทะเบียนที่อ่านได้ ระบบจะใช้ข้อความที่แคบและตรวจสอบได้มากกว่า เช่น

> **พบเลขทะเบียน/เลข อย. ที่ยืนยันได้ และข้อมูลบนฉลากครบถ้วน**

ข้อความนี้อธิบายเฉพาะสิ่งที่ระบบตรวจพบจากภาพ ไม่ใช่การรับรองความปลอดภัยของผลิตภัณฑ์

---

# 🔗 Product Consistency Gate

เมื่อผู้ใช้อัปโหลดมากกว่า 1 ภาพ ระบบจะตรวจสอบว่าภาพทั้งหมดเป็น **ผลิตภัณฑ์เดียวกัน** หรือไม่

Gemini จะเปรียบเทียบข้อมูล เช่น

* Brand
* Packaging
* Label design
* Product appearance

หากระบบประเมินว่าเป็นคนละผลิตภัณฑ์และ

```text
confidence ≥ 0.5
```

ระบบจะ

```text
score = 0
```

และหยุดกระบวนการก่อนเข้าสู่การตรวจสอบเลขทะเบียน

ตัวอย่าง

```text
รูปผลิตภัณฑ์ A
        +
เลขทะเบียนของผลิตภัณฑ์ B
        ↓
PRODUCT MISMATCH
        ↓
Score = 0
```

เพื่อป้องกันไม่ให้ผู้ใช้จับคู่ภาพของคนละผลิตภัณฑ์แล้วได้ผลลัพธ์ที่ดูเหมือนถูกต้อง

สำหรับการสแกนเพียงภาพเดียว จะข้ามขั้นตอนนี้

---

# 📁 Project Structure

```text
app/
├── page.tsx
│   └── Home / Hero
│
├── scan/
│   └── page.tsx
│       └── Scan flow + Client state machine
│
├── result/
│   └── page.tsx
│       └── Result page
│
└── api/
    └── analyze/
        └── route.ts
            └── Server-side AI analysis endpoint


components/
├── ImageUploader.tsx
│   └── Image capture / upload + validation + compression
│
├── ScanCard.tsx
│   └── Scan step wrapper
│
├── ScoreCard.tsx
│   └── Score + traffic light
│
├── NutritionPanel.tsx
│   └── Nutrition breakdown
│
├── ResultDetails.tsx
│   └── Extracted data + reasoning + warnings
│
├── LoadingState.tsx
│   └── Upload / Analyze / Validate state
│
├── ErrorState.tsx
│   └── Error message + retry
│
└── ViewfinderFrame.tsx
    └── Camera / scanning visual


lib/
├── gemini.ts
│   └── Server-only Gemini client
│
├── scoring/
│   ├── index.ts
│   ├── shared.ts
│   ├── food.ts
│   └── registration.ts
│
├── validation.ts
│   └── File + business validation
│
├── schemas.ts
│   └── Zod schemas
│
├── image-compress.ts
│   └── Client-side image compression
│
└── client-storage.ts
    └── sessionStorage utilities


types/
└── scan.ts
    └── Shared TypeScript types
```

---

# 🛡️ Validation & Error Handling

ระบบมี Validation หลายระดับก่อนที่จะอนุญาตให้ข้อมูลเข้าสู่ Scoring Engine

### File Validation

รองรับ

```text
JPG
PNG
WEBP
```

พร้อมตรวจสอบ

* File size
* MIME type
* Magic bytes
* Corrupted / renamed files

---

### Image Validation

ระบบใช้ `imageQuality` จาก Gemini เพื่อตรวจสอบความสามารถในการอ่านภาพ

หากไม่สามารถอ่านข้อมูลได้ ระบบจะส่ง

```text
IMAGE_UNREADABLE
```

แทนการสร้างคะแนน

---

### AI Response Validation

ผลลัพธ์จาก Gemini จะผ่าน Zod Schema ก่อน

ตรวจสอบ เช่น

* JSON ว่าง
* JSON ไม่ถูกต้อง
* Field หาย
* Type ไม่ถูกต้อง
* Confidence อยู่นอกช่วง `0–1`
* Registration number ผิดรูปแบบอย่างชัดเจน
* Nutrition value ผิดช่วงที่สมเหตุสมผล

---

### Classification Validation

```text
UNKNOWN
        ↓
LOW_CONFIDENCE_CATEGORY
```

ระบบจะไม่เดาหมวดผลิตภัณฑ์เพื่อเลือก Scoring Engine

---

### Nutrition Validation

ค่าที่เป็นไปไม่ได้ เช่นค่าติดลบหรือเกินช่วงที่กำหนด จะถูก Reject

```text
AI_ERROR
```

แทนการแก้ค่าอัตโนมัติหรือเดาค่า

---

### Registration Validation

หากเลขทะเบียน

* ไม่มี
* อ่านไม่ได้
* Confidence ต่ำ
* รูปแบบผิดอย่างชัดเจน

จะได้

```text
Registration criterion = 0
```

พร้อมแสดงคำเตือนแยกต่างหาก

---

# 🧪 Manual Test Scenarios

|  # | Test Case              | Expected Result                           |
| -: | ---------------------- | ----------------------------------------- |
|  1 | Gemini API พื้นฐาน     | ได้ Category + Score                      |
|  2 | FOOD + Nutrition Facts | แสดง Nutrition Traffic Light              |
|  3 | MEDICINE               | แสดงทะเบียน + สารออกฤทธิ์ + คำแนะนำทั่วไป |
|  4 | COSMETIC               | แสดงฉลาก + ส่วนประกอบ                     |
|  5 | MEDICAL DEVICE         | แสดงทะเบียน + วัตถุประสงค์                |
|  6 | ไม่มีเลขทะเบียน        | เฉพาะ Criterion ทะเบียนได้ 0              |
|  7 | ไม่มี Nutrition Facts  | ไม่สร้าง Traffic Light                    |
|  8 | Gemini JSON ผิด        | `AI_ERROR`                                |
|  9 | ภาพเบลอ / มืด          | `IMAGE_UNREADABLE`                        |
| 10 | จำแนกประเภทไม่ได้      | `LOW_CONFIDENCE_CATEGORY`                 |
| 11 | ภาพคนละสินค้า          | `score = 0`                               |
| 12 | Responsive UI          | ใช้งานได้ทุกขนาดหน้าจอ                    |

---

# ⚠️ Known Limitations

โปรเจกต์นี้มีข้อจำกัดที่ควรทราบ

### 1. Image Quality

การตรวจสอบภาพเบลอ มืด หรืออ่านไม่ได้ อาศัยการประเมินของ Gemini เป็นหลัก

ไม่ได้ใช้ระบบ Image Processing แบบ Pixel-level

---

### 2. Registration Number

`REGISTRATION_NUMBER_PATTERN` เป็นเพียง Sanity Check

ไม่ได้เป็น Validator อย่างเป็นทางการสำหรับรูปแบบเลขทะเบียนของทุกหมวดผลิตภัณฑ์

---

### 3. Nutrition Thresholds

เกณฑ์ Nutrition Traffic Light เป็นเกณฑ์แบบ

> **Simplified & Illustrative**

ไม่ได้เป็นเกณฑ์ Nutrition Labelling Guideline อย่างเป็นทางการของประเทศไทย

จึงเหมาะสำหรับ

* การศึกษา
* การสาธิต
* โครงงาน
* การทดลองระบบ

ไม่ควรนำไปใช้แทนคำแนะนำด้านโภชนาการหรือการแพทย์

---

### 4. Shared Scoring Rubric

MEDICINE, COSMETIC, BODY_PRODUCT, MEDICAL_DEVICE และ OTHER ใช้น้ำหนักคะแนนพื้นฐานร่วมกัน

นี่เป็น Design Decision เพื่อให้ระบบ

* เข้าใจง่าย
* อธิบายได้
* ดูแลรักษาง่าย

แทนการสร้าง Weight เฉพาะแต่ละหมวดที่ต้องอาศัยข้อมูลและผู้เชี่ยวชาญเฉพาะด้านเพิ่มเติม

---

### 5. No Persistent Storage

ระบบไม่ได้เก็บผลลัพธ์ลง Database

ผลลัพธ์จะอยู่ใน

```text
sessionStorage
```

ของ Browser Session ปัจจุบัน

ดังนั้นหากเปิด `/result` โดยตรงหลังจาก Session ไม่มีข้อมูล ระบบจะแสดง

```text
ไม่พบผลการตรวจสอบ
```

---

### 6. No Government Registry Verification

ระบบไม่ได้เชื่อมต่อกับฐานข้อมูลจริงของหน่วยงานรัฐ

ดังนั้น

```text
พบเลขทะเบียนจากภาพ
```

ไม่ได้หมายความว่า

```text
เลขทะเบียนถูกต้องในฐานข้อมูลจริง
```

ระบบประเมินเฉพาะข้อมูลที่ปรากฏบนฉลากจากภาพ

---

### 7. Product Consistency

การตรวจสอบว่าภาพเป็นผลิตภัณฑ์เดียวกันอาศัย Visual Reasoning ของ Gemini

สามารถช่วยตรวจจับความแตกต่างที่เห็นได้ชัด แต่ไม่สามารถรับประกันการตรวจจับของปลอมหรือความแตกต่างที่ละเอียดมากได้

---

# ☁️ Deployment

โปรเจกต์สามารถ Deploy บน Vercel ได้โดยตรง

## 1. Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin <your-repository-url>
git push -u origin main
```

ตรวจสอบให้แน่ใจว่า `.gitignore` มี

```text
node_modules
.env.local
```

เพื่อป้องกัน API Key ถูก Commit

---

## 2. Deploy with Vercel

[Deploy with Vercel](https://vercel.com/new?utm_source=chatgpt.com)

เลือก Repository จาก GitHub

Vercel จะตรวจจับ Next.js โดยอัตโนมัติ

โดยทั่วไปไม่จำเป็นต้องเปลี่ยน Build Configuration

---

## 3. Environment Variables

ใน

```text
Project Settings
→ Environment Variables
```

เพิ่ม

| Key              | Value              |
| ---------------- | ------------------ |
| `GEMINI_API_KEY` | Gemini API Key     |
| `GEMINI_MODEL`   | `gemini-3.5-flash` |

เปิดใช้งานสำหรับ

```text
Production
Preview
Development
```

หากเพิ่ม Environment Variables หลังจาก Deploy แล้ว ให้ Redeploy อีกครั้งเพื่อให้ Build ใหม่ได้รับค่าเหล่านั้น

---

# ⚙️ Vercel Considerations

โปรเจกต์นี้มีการเตรียมการสำหรับข้อจำกัดของ Serverless Function ไว้แล้ว

## Function Timeout

Gemini Vision อาจใช้เวลานานกว่า Default Function Timeout

ดังนั้นใน

```text
app/api/analyze/route.ts
```

มีการกำหนด

```ts
export const maxDuration = 60;
```

---

## Request Body Size

รูปจาก Smartphone อาจมีขนาดใหญ่ โดยเฉพาะเมื่ออัปโหลดหลายภาพพร้อมกัน

ระบบจึงทำ Client-side compression ก่อนส่งไปยัง Server

```text
Image
 ↓
Resize
 ↓
JPEG Compression
 ↓
Upload
```

โดย `lib/image-compress.ts` จะลดขนาดภาพให้เหมาะสมก่อน Upload

Server ยังมีการตรวจสอบ

```text
MAX_TOTAL_REQUEST_BYTES
```

อีกชั้นหนึ่งเพื่อป้องกัน Request ที่มีขนาดใหญ่เกินไป

---

# 🔍 Production Checklist

ก่อนเปิดใช้งานจริง แนะนำตรวจสอบ

```text
[ ] GEMINI_API_KEY ตั้งค่าแล้ว
[ ] GEMINI_MODEL ถูกต้อง
[ ] .env.local ไม่ถูก Commit
[ ] /api/analyze ทำงาน
[ ] Gemini สามารถอ่านภาพได้
[ ] FOOD scoring ทำงาน
[ ] Registration scoring ทำงาน
[ ] Product consistency ทำงาน
[ ] IMAGE_UNREADABLE ทำงาน
[ ] LOW_CONFIDENCE_CATEGORY ทำงาน
[ ] AI_ERROR ทำงาน
[ ] Mobile UI ทำงาน
[ ] Desktop UI ทำงาน
[ ] Production logs ไม่มี Error
```

---

# 🎯 Project Philosophy

FDA Label Scanner ถูกออกแบบโดยยึดหลักสำคัญ 4 ข้อ

### 01 — AI Reads, Code Decides

ให้ AI ทำสิ่งที่ AI เหมาะที่สุด

```text
Image → Understanding → Structured Data
```

และให้ Application Logic เป็นผู้คำนวณผลลัพธ์

```text
Structured Data → Rules → Score
```

---

### 02 — Never Guess Missing Data

หากข้อมูลอ่านไม่ได้

```text
ไม่เดา
ไม่เติม
ไม่สร้างข้อมูลขึ้นมาเอง
```

---

### 03 — Score ≠ Safety

คะแนนของระบบหมายถึง

> **ระดับความครบถ้วนและคุณภาพของข้อมูลที่อ่านได้จากฉลาก**

ไม่ใช่

> **ระดับความปลอดภัยของผลิตภัณฑ์**

---

### 04 — Explainable by Design

ทุกคะแนนควรสามารถตอบได้ว่า

```text
คะแนนนี้มาจากอะไร?
หักคะแนนเพราะอะไร?
ระบบอ่านข้อมูลอะไรได้บ้าง?
ข้อมูลส่วนไหนไม่พบ?
```

เป้าหมายของระบบจึงไม่ใช่แค่

> **"AI บอกว่าดีหรือไม่ดี"**

แต่เป็น

> **"ระบบแสดงให้เห็นว่าทำไมจึงได้ผลลัพธ์นี้"**

---

# 📄 License

This project is developed for **educational and demonstration purposes**.

รายละเอียด License สามารถกำหนดเพิ่มเติมตามรูปแบบการเผยแพร่ของโครงงาน
