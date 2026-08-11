import type { ScanResult, ScoreReason } from "@/types/scan";
import NutritionPanel from "./NutritionPanel";

interface ResultDetailsProps {
  result: ScanResult;
}

export default function ResultDetails({ result }: ResultDetailsProps) {
  if (result.level === "product_mismatch") {
    return (
      <div className="rounded-xl border border-fail/30 bg-fail-soft p-5">
        <p className="eyebrow mb-2 text-fail">ภาพอาจไม่ใช่สินค้าเดียวกัน</p>
        <p className="text-sm leading-relaxed text-ink">
          ระบบตรวจพบว่าภาพผลิตภัณฑ์และภาพฉลาก/เลขทะเบียนที่ส่งมาอาจเป็นคนละสินค้ากัน
          จึงไม่สามารถยืนยันได้ว่าเลขทะเบียนนี้เป็นของผลิตภัณฑ์ในภาพจริง กรุณาถ่ายภาพสินค้าชิ้นเดียวกันใหม่ทั้งหมด
        </p>
        {result.warnings.length > 0 && (
          <p className="mt-3 text-xs text-ink-soft">หมายเหตุจากระบบ: {result.warnings[0]}</p>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {result.level === "good" && !result.registrationWarningMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-verify/30 bg-verify-soft px-4 py-3 text-sm font-medium text-verify">
          <span aria-hidden="true">✓</span>
          <span>พบเลขทะเบียน/เลข อย. ที่ยืนยันได้ และข้อมูลบนฉลากครบถ้วน</span>
        </div>
      )}

      {result.registrationWarningMessage && (
        <div className="rounded-xl border border-fail/30 bg-fail-soft px-4 py-3 text-sm text-ink">
          {result.registrationWarningMessage}
        </div>
      )}

      {result.insufficientData && (
        <div className="rounded-xl border border-warn/30 bg-warn-soft px-4 py-3 text-sm text-ink">
          ข้อมูลไม่เพียงพอสำหรับการประเมิน — อ่านรายละเอียดสำคัญบนฉลากได้ไม่ชัดเจน
        </div>
      )}

      {result.nutrition && <NutritionPanel nutrition={result.nutrition} />}

      <section className="rounded-xl border border-line bg-surface p-5">
        <p className="eyebrow mb-3">ข้อมูลที่ตรวจพบ</p>
        <dl className="flex flex-col gap-3">
          <DataRow label="ชื่อผลิตภัณฑ์" value={result.data.productName} />
          {result.data.brand && <DataRow label="ยี่ห้อ/แบรนด์" value={result.data.brand} />}
          <DataRow label="เลขทะเบียน/เลข อย." value={result.data.registrationNumber} mono />
          <DataRow label="ผู้ผลิต / ผู้จัดจำหน่าย" value={result.data.manufacturer} />
          <DataRow
            label="ส่วนประกอบ"
            value={result.data.ingredients.length > 0 ? result.data.ingredients.join(", ") : null}
          />
          {result.data.usage && <DataRow label="วิธีใช้/วัตถุประสงค์การใช้งาน" value={result.data.usage} />}
          {result.data.netContent && <DataRow label="ปริมาณสุทธิ" value={result.data.netContent} />}
        </dl>
      </section>

      <section className="rounded-xl border border-line bg-surface p-5">
        <p className="eyebrow mb-3">เหตุผลของคะแนน</p>
        <ul className="flex flex-col gap-2.5">
          {result.reasons.map((reason, i) => (
            <ReasonRow key={`${reason.label}-${i}`} reason={reason} />
          ))}
        </ul>
      </section>

      {result.advice && (
        <section className="rounded-xl border border-line bg-surface p-5">
          <p className="eyebrow mb-2">คำแนะนำ</p>
          <p className="text-sm leading-relaxed text-ink">{result.advice}</p>
        </section>
      )}

      {result.warnings.length > 0 && (
        <section className="rounded-xl border border-warn/30 bg-warn-soft p-5">
          <p className="eyebrow mb-3 text-warn">คำเตือน</p>
          <ul className="flex flex-col gap-1.5 text-sm text-ink">
            {result.warnings.map((warning, i) => (
              <li key={i} className="flex gap-2">
                <span aria-hidden="true">⚠</span>
                <span>{warning}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function DataRow({ label, value, mono }: { label: string; value: string | null; mono?: boolean }) {
  return (
    <div>
      <dt className="text-xs text-ink-soft">{label}</dt>
      <dd className={`mt-0.5 text-sm text-ink ${mono ? "font-mono" : ""}`}>
        {value ?? <span className="text-ink-soft">ไม่พบข้อมูล</span>}
      </dd>
    </div>
  );
}

const STATUS_ICON: Record<ScoreReason["status"], { symbol: string; className: string }> = {
  pass: { symbol: "✓", className: "text-verify" },
  warn: { symbol: "⚠", className: "text-warn" },
  fail: { symbol: "✕", className: "text-fail" },
};

function ReasonRow({ reason }: { reason: ScoreReason }) {
  const icon = STATUS_ICON[reason.status];
  return (
    <li className="flex items-center justify-between gap-3 text-sm">
      <span className="flex items-center gap-2 text-ink">
        <span className={`font-semibold ${icon.className}`} aria-hidden="true">
          {icon.symbol}
        </span>
        {reason.label}
      </span>
      <span className="shrink-0 font-mono text-xs text-ink-soft">
        {reason.points}/{reason.maxPoints}
      </span>
    </li>
  );
}
