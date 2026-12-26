import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Reveal } from "./ScrollReveal";
import { TiltCard } from "./MotionEffects";

interface FleetShowcaseProps {
  onOpenInquiry: (service?: string) => void;
}

type CategoryId = "trucks" | "containers" | "special";

interface FleetCard {
  code: string;
  name: string;
  desc: string;
  payload: string;
  volume: string;
  dims: string;
  inquiryService: string;
  kind: "tent" | "mega" | "reefer" | "c20" | "c40" | "open" | "stacker" | "lowboy" | "crane";
}

const CATEGORIES: { id: CategoryId; label: string }[] = [
  { id: "trucks", label: "Avtopark" },
  { id: "containers", label: "Konteynerlar" },
  { id: "special", label: "Maxsus texnika" },
];

const FLEET_DATA: Record<CategoryId, FleetCard[]> = {
  trucks: [
    {
      code: "01",
      name: "Tentli yevrofura",
      desc: "Universal xalqaro yuk mashinasi. Yon, yuqori va orqa tomondan qulay yuklash.",
      payload: "22 tonna",
      volume: "90 m³",
      dims: "13.6 × 2.45 × 2.7 m",
      inquiryService: "Loyiha yuklari",
      kind: "tent",
    },
    {
      code: "02",
      name: "Mega-treyler",
      desc: "Yengil, lekin katta hajmli mahsulotlar, qadoqlangan tekstil va uskunalar uchun.",
      payload: "24 tonna",
      volume: "102 m³",
      dims: "13.6 × 2.48 × 3.0 m",
      inquiryService: "Ombor va 3PL",
      kind: "mega",
    },
    {
      code: "03",
      name: "Refrijerator (Frigo)",
      desc: "-25°C dan +25°C gacha haroratni saqlaydigan oziq-ovqat va farmatsevtika furasi.",
      payload: "20 tonna",
      volume: "86 m³",
      dims: "13.4 × 2.46 × 2.6 m",
      inquiryService: "Havo yuklari",
      kind: "reefer",
    },
  ],
  containers: [
    {
      code: "01",
      name: "20ft Standart (DC)",
      desc: "Og‘ir metall, qurilish mahsulotlari va ixcham eksport partiyalari uchun ideal.",
      payload: "28.2 tonna",
      volume: "33.2 m³",
      dims: "5.9 × 2.35 × 2.39 m",
      inquiryService: "Dengiz yuklari",
      kind: "c20",
    },
    {
      code: "02",
      name: "40ft High Cube (HC)",
      desc: "Baland shiftli keng konteyner — sanoat mollari va umumiy savdo yuklari uchun.",
      payload: "26.5 tonna",
      volume: "76.4 m³",
      dims: "12.0 × 2.35 × 2.69 m",
      inquiryService: "Dengiz yuklari",
      kind: "c40",
    },
    {
      code: "03",
      name: "40ft Open Top",
      desc: "Ustki qismi ochiladigan konteyner. Kran bilan tepadan yuklanadigan yirik yuklar uchun.",
      payload: "26.0 tonna",
      volume: "65.5 m³",
      dims: "12.0 × 2.34 × 2.35 m",
      inquiryService: "Loyiha yuklari",
      kind: "open",
    },
  ],
  special: [
    {
      code: "01",
      name: "Reach-stacker kran",
      desc: "Terminalda 20–40ft konteynerlarni 5 qatorgacha tezkor ko‘taruvchi va yuklovchi texnika.",
      payload: "45 tonna",
      volume: "5 yarus",
      dims: "G‘ildirakli terminal krani",
      inquiryService: "Loyiha yuklari",
      kind: "stacker",
    },
    {
      code: "02",
      name: "Lowboy tral (Past platforma)",
      desc: "Ekskavator, transformator va negabarit zavod uskunalarini xavfsiz tashish uchun.",
      payload: "60 tonna",
      volume: "Negabarit",
      dims: "Platforma balandligi 0.85 m",
      inquiryService: "Loyiha yuklari",
      kind: "lowboy",
    },
    {
      code: "03",
      name: "Portal gantry kran",
      desc: "Yopiq va ochiq omborlarda vagon hamda furalar orasida aniq qayta yuklash.",
      payload: "40 tonna",
      volume: "36 m oraliq",
      dims: "Avtomatik spreader tizimi",
      inquiryService: "Ombor va 3PL",
      kind: "crane",
    },
  ],
};

function BlueprintSvg({ kind }: { kind: FleetCard["kind"] }) {
  return (
    <svg viewBox="0 0 260 110" fill="none" className="tk-bp-svg" aria-hidden="true">
      {/* Baseline ground */}
      <line x1="12" y1="92" x2="248" y2="92" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1" />

      {kind === "tent" || kind === "mega" || kind === "reefer" ? (
        <g className="tk-bp-draw">
          <rect x="24" y={kind === "mega" ? 18 : 26} width="148" height={kind === "mega" ? 56 : 48} rx="2" stroke="currentColor" strokeWidth="2" />
          {kind === "reefer" ? (
            <rect x="16" y="32" width="8" height="28" rx="1" stroke="#2f63ff" strokeWidth="2" />
          ) : (
            <>
              <line x1="60" y1={kind === "mega" ? 18 : 26} x2="60" y2="74" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.2" />
              <line x1="98" y1={kind === "mega" ? 18 : 26} x2="98" y2="74" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.2" />
              <line x1="136" y1={kind === "mega" ? 18 : 26} x2="136" y2="74" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.2" />
            </>
          )}
          <path d="M180 34H212L224 54H238V74H180V34Z" stroke="currentColor" strokeWidth="2" />
          <path d="M196 40H209L217 54H196V40Z" stroke="#e27657" strokeWidth="1.6" />
          <line x1="24" y1="78" x2="238" y2="78" stroke="#2f63ff" strokeWidth="2" />
          {[46, 68, 152, 214].map((cx) => (
            <g key={cx}>
              <circle cx={cx} cy="83" r="8" stroke="currentColor" strokeWidth="2" fill="#fff" />
              <circle cx={cx} cy="83" r="3" fill="currentColor" />
            </g>
          ))}
        </g>
      ) : null}

      {kind === "c20" || kind === "c40" || kind === "open" ? (
        <g className="tk-bp-draw">
          <rect
            x={kind === "c20" ? 68 : 26}
            y="24"
            width={kind === "c20" ? 124 : 208}
            height="60"
            rx="2"
            stroke="currentColor"
            strokeWidth="2"
            strokeDasharray={kind === "open" ? "6 4" : undefined}
          />
          {Array.from({ length: kind === "c20" ? 7 : 12 }).map((_, i) => {
            const x = (kind === "c20" ? 82 : 42) + i * 16;
            return (
              <line key={i} x1={x} y1="28" x2={x} y2="80" stroke="#2f63ff" strokeOpacity="0.45" strokeWidth="1.5" />
            );
          })}
          {kind === "open" ? (
            <line x1="26" y1="24" x2="234" y2="24" stroke="#e27657" strokeWidth="2.5" strokeDasharray="8 6" />
          ) : null}
          <circle cx={kind === "c20" ? 74 : 32} cy="84" r="3" fill="#e27657" />
          <circle cx={kind === "c20" ? 186 : 228} cy="84" r="3" fill="#e27657" />
        </g>
      ) : null}

      {kind === "stacker" ? (
        <g className="tk-bp-draw">
          <rect x="132" y="48" width="84" height="28" rx="2" stroke="currentColor" strokeWidth="2" />
          <rect x="150" y="34" width="32" height="14" rx="2" stroke="#2f63ff" strokeWidth="1.8" />
          <line x1="176" y1="48" x2="88" y2="20" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
          <line x1="88" y1="20" x2="88" y2="38" stroke="#e27657" strokeWidth="2" />
          <rect x="44" y="38" width="88" height="30" rx="1.5" stroke="#2f63ff" strokeWidth="2" />
          <circle cx="148" cy="81" r="10" stroke="currentColor" strokeWidth="2" fill="#fff" />
          <circle cx="204" cy="81" r="8" stroke="currentColor" strokeWidth="2" fill="#fff" />
        </g>
      ) : null}

      {kind === "lowboy" ? (
        <g className="tk-bp-draw">
          <path d="M22 68H64L74 80H184L194 68H210" stroke="currentColor" strokeWidth="2.5" />
          <rect x="82" y="46" width="90" height="34" rx="2" stroke="#e27657" strokeWidth="2" />
          <path d="M196 36H226L238 56H246V74H196V36Z" stroke="currentColor" strokeWidth="2" />
          {[32, 48, 210, 232].map((cx) => (
            <circle key={cx} cx={cx} cy="82" r="7.5" stroke="currentColor" strokeWidth="2" fill="#fff" />
          ))}
        </g>
      ) : null}

      {kind === "crane" ? (
        <g className="tk-bp-draw">
          <line x1="22" y1="20" x2="238" y2="20" stroke="currentColor" strokeWidth="3" />
          <line x1="42" y1="20" x2="42" y2="90" stroke="currentColor" strokeWidth="2" />
          <line x1="218" y1="20" x2="218" y2="90" stroke="currentColor" strokeWidth="2" />
          <rect x="108" y="16" width="44" height="10" fill="#2f63ff" />
          <line x1="118" y1="26" x2="118" y2="54" stroke="currentColor" strokeWidth="1.5" />
          <line x1="142" y1="26" x2="142" y2="54" stroke="currentColor" strokeWidth="1.5" />
          <rect x="92" y="54" width="76" height="28" rx="1.5" stroke="#e27657" strokeWidth="2" />
        </g>
      ) : null}
    </svg>
  );
}

export function FleetShowcase({ onOpenInquiry }: FleetShowcaseProps) {
  const [cat, setCat] = useState<CategoryId>("trucks");
  const items = FLEET_DATA[cat];

  return (
    <section
      id="flot"
      className="tk-section tk-bg-white"
      aria-label="Truk transport avtopark va konteyner turlari"
    >
      <div className="tk-container">
        <div className="tk-split-head">
          <Reveal>
            <p className="tk-kicker is-dark">Texnika va uskunalar · 2026</p>
            <h2 className="tk-h2">
              Har qanday yuk uchun <span className="tk-accent-cobalt">tayyor</span> texnika
            </h2>
          </Reveal>
          <Reveal delay={100}>
            <div className="tk-seg-row" role="tablist" aria-label="Texnika toifasi">
              {CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={cat === c.id}
                  className={`tk-seg-btn${cat === c.id ? " is-active" : ""}`}
                  onClick={() => setCat(c.id)}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </Reveal>
        </div>

        <div className="tk-fleet-grid" key={cat}>
          {items.map((item, idx) => (
            <TiltCard
              key={item.name}
              className="tk-fleet-card"
              maxTilt={6}
              style={{ ["--fc-delay" as string]: `${idx * 90}ms` }}
            >
              <div className="tk-fleet-top">
                <span className="tk-fleet-code tabular-nums">{item.code}.</span>
                <span className="tk-fleet-dim tabular-nums">{item.dims}</span>
              </div>

              <div className="tk-fleet-bp">
                <BlueprintSvg kind={item.kind} />
              </div>

              <h3 className="tk-fleet-name">{item.name}</h3>
              <p className="tk-fleet-desc">{item.desc}</p>

              <div className="tk-fleet-specs">
                <div>
                  <span>Yuk ko‘tarish</span>
                  <strong className="tabular-nums">{item.payload}</strong>
                </div>
                <div>
                  <span>Sig‘im / Hajm</span>
                  <strong className="tabular-nums">{item.volume}</strong>
                </div>
              </div>

              <button
                type="button"
                className="tk-fleet-btn"
                onClick={() => onOpenInquiry(item.inquiryService)}
              >
                Buyurtma berish
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </TiltCard>
          ))}
        </div>
      </div>
    </section>
  );
}
