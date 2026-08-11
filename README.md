# FDA Label Scanner

### AI-Powered Product Label Analysis System

ระบบวิเคราะห์ข้อมูลผลิตภัณฑ์และฉลากด้วย **Artificial Intelligence (AI)** สำหรับการศึกษาและการสาธิตเทคโนโลยี โดยใช้ **Google Gemini Vision** ในการอ่านข้อมูลจากภาพ จำแนกประเภทผลิตภัณฑ์ และสกัดข้อมูลสำคัญจากฉลาก ก่อนนำข้อมูลเข้าสู่ระบบ Validation และ Deterministic Scoring ที่ออกแบบไว้ภายในแอปพลิเคชัน

ระบบรองรับผลิตภัณฑ์หลายประเภท ได้แก่ **อาหาร, ยา, เครื่องสำอาง, ผลิตภัณฑ์ใช้กับร่างกาย, อุปกรณ์ทางการแพทย์ และผลิตภัณฑ์ประเภทอื่น ๆ**

> **Educational Project**
>
> FDA Label Scanner ไม่ใช่ระบบรับรองความปลอดภัยของผลิตภัณฑ์ ไม่ใช่คำแนะนำทางการแพทย์ และไม่ได้เชื่อมต่อกับฐานข้อมูลของสำนักงานคณะกรรมการอาหารและยา (อย.) เพื่อยืนยันเลขทะเบียนอย่างเป็นทางการ
>
> ผลลัพธ์ของระบบเป็นเพียงการประเมิน **ความครบถ้วน ความชัดเจน และคุณภาพของข้อมูลที่ปรากฏบนฉลากจากภาพ** เท่านั้น

---

## Overview

การตรวจสอบข้อมูลจากฉลากผลิตภัณฑ์ด้วยตนเองอาจใช้เวลาและต้องอาศัยการอ่านข้อมูลจำนวนมาก FDA Label Scanner จึงถูกพัฒนาขึ้นเพื่อศึกษาการประยุกต์ใช้ **Computer Vision + Large Multimodal Model + Rule-based Scoring** ในกระบวนการวิเคราะห์ฉลากผลิตภัณฑ์

ระบบทำงานตามลำดับ:

```text
Image
  ↓
AI Vision Analysis
  ↓
Product Classification
  ↓
Structured Data Extraction
  ↓
Schema Validation
  ↓
Business Validation
  ↓
Category-specific Scoring
  ↓
Explainable Result
```

จุดสำคัญของระบบคือ **AI ไม่ได้เป็นผู้ตัดสินคะแนนโดยตรง**

Gemini ทำหน้าที่เป็น **Reader & Classifier** ส่วนคะแนนสุดท้ายถูกคำนวณโดย Deterministic Scoring Engine ของระบบ

---

## Key Features

| Feature                      | Description                                                              |
| ---------------------------- | ------------------------------------------------------------------------ |
| AI Vision Analysis           | อ่านข้อมูลผลิตภัณฑ์และฉลากจากภาพด้วย Gemini Vision                       |
| Product Classification       | จำแนกประเภทผลิตภัณฑ์อัตโนมัติ                                            |
| Label Information Extraction | สกัดชื่อสินค้า แบรนด์ ผู้ผลิต ส่วนประกอบ วิธีใช้ คำเตือน และข้อมูลอื่น ๆ |
| Registration Detection       | ตรวจหาเลขทะเบียน / เลข อย. จากฉลาก                                       |
| Nutrition Analysis           | วิเคราะห์ข้อมูลโภชนาการสำหรับผลิตภัณฑ์ประเภทอาหาร                        |
| Traffic Light                | แสดงระดับสารอาหารบางประเภทในรูปแบบ Green / Yellow / Red                  |
| Deterministic Scoring        | คำนวณคะแนนด้วยกฎของระบบแทนการให้ AI ให้คะแนน                             |
| Product Consistency Check    | ตรวจสอบว่าภาพหลายใบเป็นผลิตภัณฑ์เดียวกัน                                 |
| Explainable Results          | แสดงเหตุผลและรายละเอียดที่นำไปสู่คะแนน                                   |
| Secure API Architecture      | Gemini API Key ถูกเก็บและเรียกใช้เฉพาะ Server                            |
| Responsive Interface         | รองรับ Mobile, Tablet และ Desktop                                        |
| Stateless Architecture       | ไม่ต้องใช้บัญชีผู้ใช้หรือ Database                                       |

---

## System Architecture

```text
┌──────────────────────────────────────────────────────────┐
│                         USER                             │
│                                                          │
│              Capture / Upload Product Images             │
└───────────────────────────┬──────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────┐
│                     NEXT.JS CLIENT                       │
│                                                          │
│  Image Upload → Compression → Scan State Machine        │
└───────────────────────────┬──────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────┐
│                  /api/analyze                            │
│                   SERVER ROUTE                           │
├──────────────────────────────────────────────────────────┤
│                                                          │
│  01  File Validation                                    │
│      └─ Type / Size / Magic Bytes                       │
│                                                          │
│  02  Gemini Vision                                      │
│      └─ Classification / Data Extraction                │
│                                                          │
│  03  Schema Validation                                  │
│      └─ Zod / Type / Range / Required Fields            │
│                                                          │
│  04  Business Validation                                │
│      └─ Image / Registration / Classification / Match   │
│                                                          │
│  05  Deterministic Scoring                              │
│      └─ Food / Registration-based Categories            │
│                                                          │
└───────────────────────────┬──────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────┐
│                       RESULT                             │
│                                                          │
│       Score + Category + Extracted Data + Reasoning      │
└───────────────────────────┬──────────────────────────────┘
                            │
                            ▼
                     sessionStorage
                            │
                            ▼
                       /result
```

---

# AI Architecture

## AI as a Reader, Not a Judge

แนวคิดสำคัญของระบบคือการแยก **AI Interpretation** ออกจาก **Application Decision Logic**

Gemini มีหน้าที่:

* อ่านข้อความจากภาพ
* อ่านข้อมูลตัวเลข
* จำแนกประเภทผลิตภัณฑ์
* ประเมินคุณภาพของภาพ
* จัดข้อมูลให้อยู่ใน Structured JSON
* เปรียบเทียบความสอดคล้องของผลิตภัณฑ์หลายภาพ

แต่ Gemini **ไม่มีหน้าที่คำนวณคะแนนสุดท้าย**

ข้อมูลที่ AI สามารถส่งกลับ ได้แก่:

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

ระบบจะนำข้อมูลเหล่านี้เข้าสู่ Validation และ Scoring Engine ก่อนสร้างผลลัพธ์

```text
Gemini
  │
  │ Structured Observations
  ▼
Zod Validation
  │
  ▼
Business Rules
  │
  ▼
Deterministic Scoring
  │
  ▼
Final Result
```

แนวทางนี้ช่วยให้ระบบมีความ **Predictable, Explainable และ Testable** มากกว่าการให้ AI ตัดสินคะแนนโดยตรง

---

# Product Classification

ระบบรองรับ Classification ดังต่อไปนี้:

```text
FOOD
MEDICINE
COSMETIC
BODY_PRODUCT
MEDICAL_DEVICE
OTHER
UNKNOWN
```

Gemini จะส่ง Classification พร้อม Confidence Score

ตัวอย่าง:

```json
{
  "classification": "FOOD",
  "confidence": 0.91
}
```

ระบบกำหนด Threshold:

```text
CATEGORY_CONFIDENCE_THRESHOLD = 0.55
```

หาก:

```text
classification === UNKNOWN
```

หรือ:

```text
confidence < 0.55
```

ระบบจะไม่พยายามเดาประเภทผลิตภัณฑ์ แต่ส่ง:

```text
LOW_CONFIDENCE_CATEGORY
```

แทน

หลักการนี้ถูกใช้เพื่อป้องกันไม่ให้ระบบเลือก Scoring Rubric ที่ไม่ถูกต้องจากข้อมูลที่มีความไม่แน่นอนสูง

---

# Scoring System

ระบบแยก Scoring Engine ออกจาก AI อย่างชัดเจน

```text
lib/scoring/

├── index.ts
├── shared.ts
├── food.ts
└── registration.ts
```

### `index.ts`

ทำหน้าที่เลือก Scoring Engine ตามประเภทผลิตภัณฑ์

### `shared.ts`

เก็บ Logic ที่ใช้ร่วมกัน เช่น:

* Score Tier
* Traffic Light Mapping
* Product Consistency Gate

### `food.ts`

ใช้สำหรับ `FOOD`

เน้นการวิเคราะห์ข้อมูลโภชนาการ

### `registration.ts`

ใช้สำหรับ:

```text
MEDICINE
COSMETIC
BODY_PRODUCT
MEDICAL_DEVICE
OTHER
```

ทั้ง 5 ประเภทมีโครงสร้างการประเมินพื้นฐานคล้ายกัน จึงใช้ Scoring Engine แบบ Parameterized แทนการสร้าง Logic ซ้ำกันหลายชุด

---

# Scoring Rubric

## Registration-based Categories

| Criterion                         |  Weight |
| --------------------------------- | ------: |
| เลขทะเบียน / เลข อย. ที่ยืนยันได้ |      30 |
| ข้อมูลสำคัญของผลิตภัณฑ์           |      20 |
| ผู้ผลิต / ผู้จัดจำหน่าย           |      15 |
| วิธีใช้ / คำเตือน                 |      15 |
| ความครบถ้วนของข้อมูลฉลาก          |      10 |
| คุณภาพข้อมูลที่อ่านได้            |      10 |
| **Total**                         | **100** |

ข้อมูลสำคัญจะแตกต่างกันตามประเภทผลิตภัณฑ์ เช่น:

| Category       | Key Information              |
| -------------- | ---------------------------- |
| MEDICINE       | สารออกฤทธิ์                  |
| COSMETIC       | ส่วนประกอบ                   |
| BODY_PRODUCT   | ส่วนประกอบ / ข้อมูลผลิตภัณฑ์ |
| MEDICAL_DEVICE | วัตถุประสงค์การใช้งาน        |
| OTHER          | ข้อมูลสำคัญตามประเภท         |

---

## FOOD

| Criterion                 |  Weight |
| ------------------------- | ------: |
| เลข อย. อาหารที่ยืนยันได้ |      20 |
| ไขมันทั้งหมด              |      12 |
| ไขมันอิ่มตัว              |       8 |
| น้ำตาล                    |      15 |
| โซเดียม                   |      15 |
| ความครบถ้วนของข้อมูลฉลาก  |      15 |
| คุณภาพข้อมูลที่อ่านได้    |      15 |
| **Total**                 | **100** |

---

# Score Interpretation

คะแนนทั้งหมดถูกแปลงเป็นระดับผลการประเมินด้วยกฎเดียวกัน:

|      Score | Level      |
| ---------: | ---------- |
| **80–100** | ดี         |
|  **60–79** | ปานกลาง    |
|   **0–59** | ควรตรวจสอบ |

> คะแนนนี้เป็น **Label Information Assessment Score** ไม่ใช่ Safety Score

กล่าวคือคะแนนสูงไม่ได้หมายความว่าผลิตภัณฑ์ปลอดภัยหรือผ่านการรับรองจาก อย.

---

# Nutrition Traffic Light

สำหรับ `FOOD` ระบบสามารถวิเคราะห์ข้อมูลโภชนาการที่อ่านได้จากฉลาก

```text
Nutrition Facts
      │
      ▼
Gemini Extraction
      │
      ▼
Nutrition Validation
      │
      ▼
Nutrient Classification
      │
      ▼
Deterministic Scoring
      │
      ▼
Traffic Light
```

ระบบใช้ Traffic Light กับ:

* ไขมันทั้งหมด
* ไขมันอิ่มตัว
* น้ำตาล
* โซเดียม

ส่วน:

* พลังงาน
* โปรตีน
* คาร์โบไฮเดรต

จะแสดงเป็นข้อมูลประกอบโดยไม่กำหนดสี

---

## Nutrition Data Integrity

ระบบมีหลักการสำคัญ:

> **Never Guess Missing Nutrition Data**

หากไม่สามารถอ่านค่าของสารอาหารได้:

```text
light = null
```

และแสดง:

```text
ไม่พบข้อมูล
```

หากไม่มี Nutrition Facts Panel ที่อ่านได้:

```text
nutritionFacts.found === false
```

ระบบจะไม่สร้างผลลัพธ์ทางโภชนาการจากการคาดเดา

---

## Serving Size

ค่าทางโภชนาการและ Traffic Light ทั้งหมดอ้างอิง:

> **ต่อ 1 หน่วยบริโภค**

หากสามารถอ่าน `servingsPerPackage` ได้ ระบบสามารถแสดงค่าพลังงานรวมโดยประมาณของทั้งบรรจุภัณฑ์เพิ่มเติม

โดยไม่ปะปนกับคะแนนแบบต่อหนึ่งหน่วยบริโภค

---

# Registration Number Policy

ระบบไม่ได้ใช้กฎ:

```text
No Registration Number
        ↓
Score = 0
```

แต่ใช้:

```text
No / Unverifiable Registration Number
        ↓
Registration Criterion = 0
        ↓
Other Criteria Continue Normally
```

เหตุผลคือการไม่พบเลขทะเบียนในภาพไม่ได้หมายความว่าผลิตภัณฑ์นั้นเป็นอันตรายโดยอัตโนมัติ

ดังนั้นระบบจะลดคะแนนเฉพาะส่วนที่เกี่ยวข้อง พร้อมแสดงคำเตือนแยกต่างหาก

---

# Product Consistency Gate

เมื่อมีการส่งภาพมากกว่า 1 ภาพ ระบบจะตรวจสอบว่าเป็นผลิตภัณฑ์เดียวกันหรือไม่

ตัวอย่าง:

```text
Product Image A
       +
Label / Registration Image B
       │
       ▼
Visual Consistency Check
       │
       ├── MATCH ────────→ Continue
       │
       └── MISMATCH ─────→ Score = 0
```

Gemini จะเปรียบเทียบ:

* Brand
* Packaging
* Label Design
* Product Appearance

หากพบว่าเป็นคนละผลิตภัณฑ์ด้วย Confidence ≥ `0.5`

ระบบจะ:

```text
score = 0
```

และหยุดการประเมินก่อนเข้าสู่ Registration Validation

เพื่อป้องกันกรณีที่ผู้ใช้ส่งรูปผลิตภัณฑ์หนึ่งคู่กับเลขทะเบียนของอีกผลิตภัณฑ์หนึ่ง

---

# Why There Is No "Safe" Badge

ระบบจงใจไม่แสดง:

```text
✓ ปลอดภัย
✓ ปลอดภัย 100%
✓ เชื่อถือได้
✓ ผ่าน อย.
```

เพราะระบบไม่ได้ตรวจสอบกับ Government Registry โดยตรง

ดังนั้น:

```text
เลขทะเบียนที่อ่านได้
        ≠
เลขทะเบียนที่ได้รับการยืนยันจากฐานข้อมูลรัฐ
```

และ:

```text
ข้อมูลฉลากครบถ้วน
        ≠
ผลิตภัณฑ์ปลอดภัย
```

เมื่อระบบพบเลขทะเบียนที่อ่านได้และข้อมูลฉลากมีความครบถ้วน ระบบจะแสดงข้อความที่อธิบายสิ่งที่ระบบตรวจพบจริง เช่น:

> **พบเลขทะเบียน/เลข อย. ที่ยืนยันได้ และข้อมูลบนฉลากครบถ้วน**

ข้อความนี้ไม่ได้เป็นการรับรองความปลอดภัยของผลิตภัณฑ์

---

# Project Structure

```text
fda-label-scanner/
│
├── app/
│   ├── page.tsx
│   ├── scan/
│   │   └── page.tsx
│   ├── result/
│   │   └── page.tsx
│   └── api/
│       └── analyze/
│           └── route.ts
│
├── components/
│   ├── ImageUploader.tsx
│   ├── ScanCard.tsx
│   ├── ScoreCard.tsx
│   ├── NutritionPanel.tsx
│   ├── ResultDetails.tsx
│   ├── LoadingState.tsx
│   ├── ErrorState.tsx
│   └── ViewfinderFrame.tsx
│
├── lib/
│   ├── gemini.ts
│   ├── validation.ts
│   ├── schemas.ts
│   ├── image-compress.ts
│   ├── client-storage.ts
│   └── scoring/
│       ├── index.ts
│       ├── shared.ts
│       ├── food.ts
│       └── registration.ts
│
├── types/
│   └── scan.ts
│
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

# Technology Stack

### Frontend

* Next.js 16
* React
* TypeScript
* Tailwind CSS

### AI

* Google Gemini API
* Gemini Vision

### Validation

* Zod
* Server-side validation
* File signature validation

### Storage

* Browser `sessionStorage`

### Deployment

* Vercel

---

# Security & Privacy

โปรเจกต์ถูกออกแบบโดยลดการเก็บข้อมูลให้เหลือน้อยที่สุด

### API Key

Gemini API Key:

* ใช้เฉพาะ Server
* ไม่ส่งไป Client
* ไม่ใช้ `NEXT_PUBLIC_*`
* ไม่ถูก Commit เข้า Git

การเรียกใช้ Gemini อยู่ภายใน:

```text
lib/gemini.ts
```

และใช้:

```ts
import "server-only";
```

เพื่อป้องกันการนำ Server-only module ไปใช้ใน Client Component

---

## Stateless by Design

ระบบไม่มี:

* User Account
* Authentication
* Database
* Persistent User Profile
* Payment System

ผลลัพธ์ถูกส่งผ่าน:

```text
sessionStorage
```

สำหรับ Session ปัจจุบันเท่านั้น

---

# Validation Coverage

ระบบตรวจสอบข้อมูลหลายระดับก่อนเข้าสู่ Scoring Engine

| Layer          | Validation                     |
| -------------- | ------------------------------ |
| File           | Type / Size / Magic Bytes      |
| Image          | Readability / Image Quality    |
| AI Response    | JSON / Required Fields / Types |
| Schema         | Zod Validation                 |
| Classification | Category + Confidence          |
| Registration   | Presence / Confidence / Shape  |
| Nutrition      | Range / Plausibility           |
| Product        | Multi-image Consistency        |

---

# Error Handling

ระบบมี Error State ที่ออกแบบมาเพื่อไม่ให้ระบบ "เดา" ข้อมูลที่ไม่เพียงพอ

| Error                     | Meaning                            |
| ------------------------- | ---------------------------------- |
| `IMAGE_UNREADABLE`        | ภาพไม่สามารถอ่านข้อมูลได้          |
| `LOW_CONFIDENCE_CATEGORY` | ไม่สามารถจำแนกประเภทได้อย่างมั่นใจ |
| `AI_ERROR`                | Gemini response ไม่ผ่าน validation |
| `PRODUCT_MISMATCH`        | ภาพหลายใบอาจเป็นคนละผลิตภัณฑ์      |

---

# Manual Test Scenarios

|  # | Scenario                  | Expected Result                     |
| -: | ------------------------- | ----------------------------------- |
| 01 | สแกนสินค้าที่มีฉลากชัดเจน | วิเคราะห์สำเร็จ                     |
| 02 | FOOD + Nutrition Facts    | แสดง Nutrition Traffic Light        |
| 03 | MEDICINE                  | แสดงข้อมูลทะเบียนและสารออกฤทธิ์     |
| 04 | COSMETIC                  | แสดงข้อมูลฉลากและส่วนประกอบ         |
| 05 | MEDICAL DEVICE            | แสดงข้อมูลทะเบียนและวัตถุประสงค์    |
| 06 | ไม่มีเลขทะเบียน           | เฉพาะ Criterion ทะเบียนถูกลดเป็น 0  |
| 07 | ไม่มี Nutrition Facts     | ไม่สร้าง Nutrition Result จากการเดา |
| 08 | Invalid Gemini JSON       | `AI_ERROR`                          |
| 09 | ภาพเบลอ / มืด             | `IMAGE_UNREADABLE`                  |
| 10 | Classification ไม่ชัดเจน  | `LOW_CONFIDENCE_CATEGORY`           |
| 11 | ภาพคนละผลิตภัณฑ์          | `score = 0`                         |
| 12 | Responsive Test           | ใช้งานได้ทุกขนาดหน้าจอ              |

---

# Getting Started

## Requirements

ก่อนเริ่มต้นควรมี:

* Node.js
* npm
* Google Gemini API Key

---

## Installation

```bash
git clone <your-repository-url>
cd fda-label-scanner

npm install
```

สร้าง Environment File:

```bash
cp .env.example .env.local
```

กำหนด:

```env
GEMINI_API_KEY=your_api_key
GEMINI_MODEL=gemini-3.5-flash
```

จากนั้น:

```bash
npm run dev
```

เปิด:

```text
http://localhost:3000
```

สามารถสร้าง Gemini API Key ได้จาก [Google AI Studio](https://aistudio.google.com/apikey?utm_source=chatgpt.com)

---

# Deployment

## Vercel

โปรเจกต์สามารถ Deploy บน Vercel ได้โดยตรง

[Vercel New Project](https://vercel.com/new?utm_source=chatgpt.com)

### 1. Push to GitHub

```bash
git add .
git commit -m "Initial release"
git push
```

### 2. Import Repository

เลือก GitHub Repository ใน Vercel

Vercel จะตรวจจับ Next.js โดยอัตโนมัติ

### 3. Configure Environment Variables

เพิ่ม:

```text
GEMINI_API_KEY
GEMINI_MODEL
```

สำหรับ:

```text
Production
Preview
Development
```

### 4. Redeploy

หากเพิ่ม Environment Variables หลังจาก Build ครั้งแรก ต้อง Redeploy เพื่อให้ Environment Variables ถูกนำไปใช้กับ Build ใหม่

---

# Vercel-specific Considerations

## Function Timeout

Gemini Vision อาจใช้เวลาในการประมวลผลมากกว่า Default Serverless Function Timeout

จึงกำหนดไว้ใน:

```text
app/api/analyze/route.ts
```

```ts
export const maxDuration = 60;
```

---

## Request Body Size

รูปจาก Smartphone สามารถมีขนาดหลาย MB

ระบบจึง Compress รูปฝั่ง Client ก่อน Upload:

```text
Original Image
      ↓
Resize
      ↓
JPEG Compression
      ↓
Upload
```

ผ่าน:

```text
lib/image-compress.ts
```

Server ยังตรวจสอบขนาด Request รวมอีกครั้งเพื่อป้องกัน Payload ที่ใหญ่เกินไป

---

# Known Limitations

### Image Quality

การตรวจสอบภาพเบลอหรือมืดอาศัย Gemini เป็นหลัก ไม่มี Independent Pixel-level Quality Analysis

### Registration Number

Pattern validation เป็นเพียง Sanity Check ไม่ใช่ Official Registration Validator

### Nutrition Thresholds

Thresholds เป็นเกณฑ์แบบ Simplified และ Illustrative ไม่ใช่เกณฑ์ทางกฎหมายหรือเกณฑ์โภชนาการอย่างเป็นทางการของประเทศไทย

### Category Scoring

หมวดที่ใช้ Registration-based Scoring มีน้ำหนักพื้นฐานร่วมกัน เพื่อให้ระบบง่ายต่อการอธิบายและดูแล

### No Persistent Storage

ผลลัพธ์ไม่ได้ถูกบันทึกใน Database

### No Government Verification

ระบบไม่ได้ Query ฐานข้อมูลจริงของ อย.

### Product Consistency

การตรวจสอบผลิตภัณฑ์หลายภาพใช้ Visual Reasoning ของ Gemini จึงไม่สามารถรับประกันการตรวจจับของปลอมหรือความแตกต่างระดับละเอียดได้

---

# Design Principles

FDA Label Scanner ถูกออกแบบโดยยึดหลัก 4 ประการ

### 01 — AI Reads, Code Decides

AI ทำหน้าที่ตีความข้อมูลจากภาพ

Application ทำหน้าที่ตัดสินตามกฎที่กำหนดไว้

```text
AI
↓
Structured Data
↓
Validation
↓
Rules
↓
Score
```

---

### 02 — Never Guess

ข้อมูลที่อ่านไม่ได้จะไม่ถูกเติมหรือคาดเดาขึ้นมาเอง

```text
Unknown ≠ Guess
```

---

### 03 — Score ≠ Safety

คะแนนหมายถึงคุณภาพของข้อมูลฉลากที่ระบบอ่านได้

ไม่ใช่ระดับความปลอดภัยของผลิตภัณฑ์

---

### 04 — Explainable by Design

ผู้ใช้ควรสามารถเข้าใจได้ว่า:

```text
ทำไมถึงได้คะแนนนี้?
หักคะแนนจากอะไร?
ข้อมูลใดถูกอ่านพบ?
ข้อมูลใดไม่พบ?
```

เป้าหมายของระบบจึงไม่ใช่เพียง:

> **"AI บอกว่าผลิตภัณฑ์ดีหรือไม่ดี"**

แต่คือ:

> **"ระบบแสดงให้เห็นว่าผลลัพธ์เกิดขึ้นจากข้อมูลและกฎอะไร"**

---

# Future Improvements

แนวทางที่สามารถพัฒนาต่อได้ในอนาคต:

* เชื่อมต่อฐานข้อมูลทะเบียนผลิตภัณฑ์จากแหล่งข้อมูลที่เชื่อถือได้
* เพิ่ม Category-specific Scoring Rubrics
* เพิ่ม OCR / Image Processing สำหรับตรวจสอบคุณภาพภาพโดยอิสระจาก AI
* เพิ่ม Confidence Visualization
* เพิ่ม History ของผลการสแกนแบบ Local Storage
* เพิ่ม Automated Test Suite สำหรับ Scoring Engine
* เพิ่ม Monitoring สำหรับ AI API Errors
* เพิ่ม Multilingual Label Analysis
* เพิ่ม Accessibility สำหรับผู้ใช้งานทุกกลุ่ม

---

# Project Status

**Status: Active Development**

โปรเจกต์นี้พัฒนาขึ้นเพื่อการศึกษา การทดลองเทคโนโลยี AI และการสาธิตแนวคิดของ Explainable AI-assisted Product Label Analysis

---

# License

This project is developed for **educational and demonstration purposes**.

รายละเอียด License สามารถกำหนดเพิ่มเติมตามรูปแบบการเผยแพร่ของโครงงาน
