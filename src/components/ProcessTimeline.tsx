import { useEffect, useRef, useState } from "react";
import { Reveal } from "./ScrollReveal";

interface ProcessStep {
  num: string;
  title: string;
  duration: string;
  summary: string;
  deliverable: string;
}

const STEPS: ProcessStep[] = [
  {
    num: "01",
    title: "Ariza va tezkor tahlil",
    duration: "15 – 45 daqiqa",
    summary:
      "Yukning turi, vazni, hajmi va yo‘nalishi qabul qilinadi. Dispetcher jamoa eng qisqa hamda tejamkor marshrutni tanlaydi.",
    deliverable: "Aniq narx taklifi va muddat jadvali",
  },
  {
    num: "02",
    title: "Shartnoma va marshrut rejasi",
    duration: "1 ish kuni",
    summary:
      "Shartnoma tuziladi, javobgarlik va sug‘urta shartlari belgilanadi, har bir chegara punkti bo‘yicha oldindan vaqt jadvali chiqariladi.",
    deliverable: "Imzolangan shartnoma va sug‘urta polisi",
  },
  {
    num: "03",
    title: "Yuklash va konteyner muhrlash",
    duration: "Reja bo‘yicha",
    summary:
      "Reach-stacker yoki kran orqali konteyner yarim-tirkamaga yuklanadi, foto-hisobot olinadi va noyob plomba o‘rnatiladi.",
    deliverable: "Yuklash foto-dalolatnomasi va plomba raqami",
  },
  {
    num: "04",
    title: "Bojxona rasmiylashtiruvi",
    duration: "12 – 24 soat",
    summary:
      "Litsenziyali bojxona brokerlarimiz TIF TN kodlari, sertifikatlar va eksport/import deklaratsiyalarini birinchi urinishda rasmiylashtiradi.",
    deliverable: "BYD / CMR / konosament hujjatlar to‘plami",
  },
  {
    num: "05",
    title: "Tranzit va doimiy kuzatuv",
    duration: "Yo‘l davomida",
    summary:
      "Yuk 24/7 GPS nazorati ostida harakatlanadi. Har bir asosiy nuqtadan o‘tganda mijozga Telegram yoki pochta orqali hisobot yuboriladi.",
    deliverable: "Kunlik joylashuv va ETA yangilanishi",
  },
  {
    num: "06",
    title: "Yetkazish va hujjat topshirish",
    duration: "Yakuniy bosqich",
    summary:
      "Yuk manzilga sog‘-salomat tushiriladi, holat tekshiriladi va barcha yopuvchi moliyaviy hujjatlar to‘liq taqdim etiladi.",
    deliverable: "Topshirish dalolatnomasi va schyot-faktura",
  },
];

export function ProcessTimeline() {
  const stepRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const targetY = window.innerHeight * 0.45;
      let best = 0;
      let bestDist = Infinity;
      stepRefs.current.forEach((el, idx) => {
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const dist = Math.abs(rect.top + rect.height * 0.35 - targetY);
        if (dist < bestDist) {
          bestDist = dist;
          best = idx;
        }
      });
      setActiveIdx(best);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const progressPct = ((activeIdx + 1) / STEPS.length) * 100;

  return (
    <section
      id="jarayon"
      className="tk-section tk-bg-dark"
      aria-label="Yuk tashish ishlash jarayoni"
    >
      <div className="tk-container tk-process-grid">
        <div className="tk-process-sticky">
          <Reveal>
            <p className="tk-kicker">Ishlash tartibi · 6 bosqich</p>
            <h2 className="tk-h2 tk-h2-light">
              Buyurtmadan topshirishgacha <span className="tk-accent-terra">to‘liq</span> nazorat
            </h2>
            <p className="tk-process-intro">
              Har bir bosqich uchun mas’ul mutaxassis biriktiriladi — siz
              qo‘shimcha qo‘ng‘iroqlarsiz yukingiz qayerda ekanini bilasiz.
            </p>
          </Reveal>

          <div className="tk-process-meter" aria-hidden="true">
            <div className="tk-process-meter-top">
              <span>Faol bosqich</span>
              <span className="tabular-nums">
                {String(activeIdx + 1).padStart(2, "0")} / 06
              </span>
            </div>
            <div className="tk-process-bar">
              <div
                className="tk-process-bar-fill"
                style={{ transform: `scaleX(${(progressPct / 100).toFixed(3)})` }}
              />
            </div>
          </div>
        </div>

        <div className="tk-process-list">
          <div className="tk-timeline-rail" aria-hidden="true">
            <div
              className="tk-timeline-rail-fill"
              style={{ transform: `scaleY(${(progressPct / 100).toFixed(3)})` }}
            />
          </div>
          {STEPS.map((step, idx) => (
            <div
              key={step.num}
              ref={(el) => {
                stepRefs.current[idx] = el;
              }}
              className={`tk-step-card${activeIdx === idx ? " is-active" : ""}`}
            >
              <Reveal delay={Math.min(idx * 50, 200)}>
                <div className="tk-step-head">
                  <span className="tk-step-num tabular-nums">{step.num}</span>
                  <span className="tk-step-time">{step.duration}</span>
                </div>
                <h3 className="tk-step-title">{step.title}</h3>
                <p className="tk-step-summary">{step.summary}</p>
                <div className="tk-step-out">Natija: {step.deliverable}</div>
              </Reveal>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
