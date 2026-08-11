import Link from "next/link";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-between px-6 py-10">
      <header className="flex items-center gap-2">
        <LogoMark />
        <span className="eyebrow">FDA Label Scanner</span>
      </header>

      <section className="animate-fade-up flex flex-col gap-6 py-16">
        <div className="relative w-fit rounded-full border border-line bg-surface px-3 py-1">
          <span className="eyebrow text-scan">AI Label Reader</span>
        </div>

        <h1 className="text-4xl font-semibold leading-[1.15] tracking-tight text-ink">
          ตรวจสอบข้อมูล
          <br />
          บนฉลากผลิตภัณฑ์
          <br />
          <span className="text-scan">ด้วย AI</span>
        </h1>

        <p className="max-w-sm text-[15px] leading-relaxed text-ink-soft">
          ถ่ายรูปผลิตภัณฑ์ ฉลาก และเลขทะเบียน/เลข อย. ระบบจะจำแนกประเภทผลิตภัณฑ์ (อาหาร ยา เครื่องสำอาง
          ผลิตภัณฑ์ใช้กับร่างกาย อุปกรณ์ทางการแพทย์) แล้วประเมิน
          <span className="text-ink"> ความสมบูรณ์และความน่าเชื่อถือของข้อมูลฉลาก</span> ด้วยเกณฑ์ที่เหมาะกับแต่ละประเภท
          พร้อมเหตุผลประกอบทุกคะแนน
        </p>

        <div className="mt-2 flex flex-col gap-2 border-l-2 border-line pl-4 text-xs text-ink-soft">
          <p>ไม่ใช่การรับรองความปลอดภัยของผลิตภัณฑ์ และไม่ใช่การรับรองจาก อย.</p>
        </div>
      </section>

      <footer className="flex flex-col gap-4">
        <Link
          href="/scan"
          className="flex items-center justify-center rounded-full bg-ink px-6 py-4 text-sm font-semibold text-white transition hover:bg-ink/90 active:scale-[0.99]"
        >
          เริ่มตรวจสอบ
        </Link>
        <p className="text-center text-[11px] text-ink-soft">
          โครงงานเพื่อการศึกษา · ผลลัพธ์จาก AI ควรใช้ประกอบการพิจารณาเท่านั้น
        </p>
      </footer>
    </main>
  );
}

function LogoMark() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="2" y="2" width="20" height="20" rx="5" className="fill-ink" />
      <path d="M7 12H17M12 7V17" stroke="white" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}
