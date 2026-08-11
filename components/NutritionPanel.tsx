import type { NutritionInfoView, TrafficLight } from "@/types/scan";

interface NutritionPanelProps {
  nutrition: NutritionInfoView;
}

const LIGHT_STYLES: Record<TrafficLight, { dot: string; text: string; label: string }> = {
  green: { dot: "bg-verify", text: "text-verify", label: "ต่ำ" },
  yellow: { dot: "bg-warn", text: "text-warn", label: "ปานกลาง" },
  red: { dot: "bg-fail", text: "text-fail", label: "สูง" },
};

export default function NutritionPanel({ nutrition }: NutritionPanelProps) {
  if (!nutrition.found) {
    return (
      <section className="rounded-xl border border-warn/30 bg-warn-soft p-5">
        <p className="eyebrow mb-2 text-warn">ข้อมูลโภชนาการ</p>
        <p className="text-sm leading-relaxed text-ink">
          ไม่พบตารางข้อมูลโภชนาการที่สามารถอ่านได้จากฉลากนี้ ระบบจึงไม่สร้างผลการประเมินด้านโภชนาการขึ้นมาเอง
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-line bg-surface p-5">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <p className="eyebrow">โภชนาการต่อ 1 หน่วยบริโภค</p>
        {nutrition.servingSizeLabel && (
          <span className="font-mono text-xs text-ink-soft">
            {nutrition.servingSizeLabel}
            {nutrition.servingsPerPackage ? ` · ${nutrition.servingsPerPackage} หน่วย/บรรจุภัณฑ์` : ""}
          </span>
        )}
      </div>

      <ul className="flex flex-col gap-3.5">
        {nutrition.nutrients.map((n) => {
          const style = n.light ? LIGHT_STYLES[n.light] : null;
          return (
            <li key={n.key} className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-sm text-ink">
                  {style && <span className={`h-2 w-2 shrink-0 rounded-full ${style.dot}`} aria-hidden="true" />}
                  {n.label}
                </span>
                <span className="flex items-center gap-2 text-right">
                  <span className="font-mono text-sm text-ink">
                    {n.value !== null ? `${n.value} ${n.unit}` : "ไม่พบข้อมูล"}
                  </span>
                  {style && <span className={`text-xs font-medium ${style.text}`}>{style.label}</span>}
                </span>
              </div>
              <p className="font-mono text-[11px] text-ink-soft">เกณฑ์ต่อหน่วยบริโภค: {n.thresholdLabel}</p>
            </li>
          );
        })}
      </ul>

      <div className="mt-4 flex flex-col gap-1.5 border-t border-line pt-3 text-xs text-ink-soft">
        <InfoRow label="พลังงาน" value={nutrition.energyKcal !== null ? `${nutrition.energyKcal} kcal` : null} />
        <InfoRow label="โปรตีน" value={nutrition.proteinG !== null ? `${nutrition.proteinG} g` : null} />
        <InfoRow label="คาร์โบไฮเดรต" value={nutrition.carbohydrateG !== null ? `${nutrition.carbohydrateG} g` : null} />
      </div>

      {nutrition.packageTotalNote && (
        <p className="mt-3 border-t border-line pt-3 text-xs text-ink-soft">{nutrition.packageTotalNote}</p>
      )}

      <p className="mt-3 text-[11px] leading-relaxed text-ink-soft">
        เกณฑ์สัญญาณไฟที่ใช้เป็นเกณฑ์อย่างง่ายเพื่อการศึกษา ไม่ใช่เกณฑ์ทางการจากหน่วยงานราชการ
      </p>
    </section>
  );
}

function InfoRow({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="flex items-center justify-between">
      <span>{label}</span>
      <span className="font-mono text-ink">{value ?? "ไม่พบข้อมูล"}</span>
    </div>
  );
}
