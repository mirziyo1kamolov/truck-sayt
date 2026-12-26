import { useEffect, useState } from "react";
import { ArrowUpRight, Check, Pause, Play, RotateCcw } from "lucide-react";
import { Reveal } from "./ScrollReveal";

interface CargoJourneyTrackerProps {
  onOpenInquiry: (service?: string) => void;
}

interface Checkpoint {
  city: string;
  action: string;
  day: string;
  km: number;
  doc: string;
}

interface ShipmentPreset {
  code: string;
  route: string;
  cargo: string;
  container: string;
  totalKm: number;
  inquiryService: string;
  checkpoints: Checkpoint[];
}

const PRESETS: ShipmentPreset[] = [
  {
    code: "TRK-2026-IST",
    route: "Toshkent → Istanbul",
    cargo: "Tekstil mahsulotlari · 18.4 t",
    container: "40ft High Cube",
    totalKm: 3420,
    inquiryService: "Dengiz yuklari",
    checkpoints: [
      { city: "Toshkent", action: "Reach-stacker yukladi va plomba qo‘yildi", day: "1-kun", km: 0, doc: "Plomba dalolatnomasi" },
      { city: "Oloy chegara", action: "Eksport bojxona rasmiylashtiruvi yakunlandi", day: "2-kun", km: 640, doc: "BYD eksport" },
      { city: "Aqtau porti", action: "Kaspiy paromiga konteyner ortildi", day: "5-kun", km: 1580, doc: "Port konosamenti" },
      { city: "Boku", action: "Tranzit terminaldan avto-shassiga o‘tdi", day: "7-kun", km: 2040, doc: "CMR xalqaro yukxat" },
      { city: "Tbilisi", action: "Yo‘l nazorati va sug‘urta tekshiruvi o‘tdi", day: "9-kun", km: 2620, doc: "Kargo sug‘urtasi" },
      { city: "Istanbul", action: "Mijoz omboriga sog‘-salomat topshirildi", day: "11-kun", km: 3420, doc: "Topshirish dalolatnomasi" },
    ],
  },
  {
    code: "TRK-2026-HAM",
    route: "Gamburg → Toshkent",
    cargo: "Zavod dastgohi · 21.0 t",
    container: "40ft Open Top",
    totalKm: 5150,
    inquiryService: "Loyiha yuklari",
    checkpoints: [
      { city: "Gamburg", action: "Kran bilan ochiq konteynerga yuklandi", day: "1-kun", km: 0, doc: "Yuklash foto-hisoboti" },
      { city: "Varshava", action: "Yevropa tranzit hujjatlari tasdiqlandi", day: "3-kun", km: 910, doc: "T1 tranzit" },
      { city: "Kiyev habi", action: "Muhr tekshiruvidan o‘tdi", day: "6-kun", km: 1940, doc: "CMR yukxat" },
      { city: "Boku", action: "Kaspiy dengizi orqali Sharqqa yo‘naldi", day: "10-kun", km: 3460, doc: "Dengiz konosamenti" },
      { city: "Navoiy", action: "Import bojxona ko‘rigi yakunlandi", day: "14-kun", km: 4680, doc: "BYD import" },
      { city: "Toshkent", action: "Zavod maydoniga tushirib topshirildi", day: "16-kun", km: 5150, doc: "Qabul dalolatnomasi" },
    ],
  },
  {
    code: "TRK-2026-YIW",
    route: "Yivu → Toshkent",
    cargo: "Elektronika va ehtiyot qismlar · 12.6 t",
    container: "20ft Standart",
    totalKm: 4180,
    inquiryService: "Ombor va 3PL",
    checkpoints: [
      { city: "Yivu", action: "Ombor yig‘ish va qadoqlash tugadi", day: "1-kun", km: 0, doc: "Packing List" },
      { city: "Urumchi", action: "Konteyner poyezddan furaga o‘tkazildi", day: "4-kun", km: 1780, doc: "Temir yo‘l nakladnoyi" },
      { city: "Xorgos", action: "Chegara bojxona nazoratidan o‘tdi", day: "6-kun", km: 2490, doc: "Eksport ruxsatnoma" },
      { city: "Almati", action: "Qisqa dam olish va GPS sinxronizatsiya", day: "8-kun", km: 3160, doc: "Tranzit akt" },
      { city: "Chernyayevka", action: "O‘zbekiston kirish nazorati yakunlandi", day: "10-kun", km: 3980, doc: "Import deklaratsiya" },
      { city: "Toshkent", action: "3PL omborida tushirilib topshirildi", day: "12-kun", km: 4180, doc: "Yakuniy dalolatnoma" },
    ],
  },
];

export function CargoJourneyTracker({ onOpenInquiry }: CargoJourneyTrackerProps) {
  const [presetIdx, setPresetIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(2);
  const [playing, setPlaying] = useState(true);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const shipment = PRESETS[presetIdx];
  const lastIdx = shipment.checkpoints.length - 1;
  const current = shipment.checkpoints[stepIdx] ?? shipment.checkpoints[0];
  const progressPct = (stepIdx / lastIdx) * 100;
  const remainingKm = Math.max(0, shipment.totalKm - current.km);

  useEffect(() => {
    if (!playing) return;
    const prefersReduced =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setPlaying(false);
      return;
    }

    const id = window.setInterval(() => {
      setStepIdx((prev) => (prev >= lastIdx ? 0 : prev + 1));
    }, 2400);
    return () => clearInterval(id);
  }, [playing, lastIdx, presetIdx]);

  const handleSelectPreset = (idx: number) => {
    setPresetIdx(idx);
    setStepIdx(0);
    setNotice(null);
    setPlaying(true);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = query.trim().toUpperCase();
    if (!cleaned) return;
    const found = PRESETS.findIndex(
      (p) => p.code === cleaned || p.route.toUpperCase().includes(cleaned)
    );
    if (found >= 0) {
      handleSelectPreset(found);
      setNotice(`Topildi: ${PRESETS[found].code} (${PRESETS[found].route})`);
    } else {
      setNotice("Namuna kodlardan birini tanlang: TRK-2026-IST, TRK-2026-HAM yoki TRK-2026-YIW.");
    }
  };

  return (
    <section
      id="kuzatuv"
      className="tk-section tk-bg-dark tk-sim"
      aria-label="Yuk yo‘lini kuzatish simulyatori"
    >
      <div className="tk-container">
        <div className="tk-split-head">
          <Reveal>
            <p className="tk-kicker">Namuna simulyator · 6 nazorat nuqtasi</p>
            <h2 className="tk-h2 tk-h2-light">
              Yuk yo‘lini <span className="tk-accent-cobalt">jonli</span> kuzating
            </h2>
          </Reveal>
          <Reveal delay={100}>
            <p className="tk-sim-lead">
              Har bir buyurtma qanday bosqichlardan o‘tishini va hujjatlar
              qay tartibda tayyor bo‘lishini quyidagi interaktiv namuna orqali
              ko‘ring.
            </p>
          </Reveal>
        </div>

        {/* Preset code selector + demo lookup input */}
        <Reveal delay={120}>
          <div className="tk-sim-top">
            <div className="tk-sim-presets" role="tablist" aria-label="Namuna jo‘natmalar">
              {PRESETS.map((p, i) => (
                <button
                  key={p.code}
                  type="button"
                  role="tab"
                  aria-selected={presetIdx === i}
                  className={`tk-sim-preset${presetIdx === i ? " is-active" : ""}`}
                  onClick={() => handleSelectPreset(i)}
                >
                  <span className="tabular-nums">{p.code}</span>
                  <span className="tk-sim-preset-route">{p.route}</span>
                </button>
              ))}
            </div>

            <form className="tk-sim-search" onSubmit={handleSearch}>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Kod: TRK-2026-IST"
                aria-label="Namuna yuk kodi"
                className="tk-sim-input"
              />
              <button type="submit" className="tk-sim-go">
                Tekshirish
              </button>
            </form>
          </div>
          {notice ? <p className="tk-sim-notice">{notice}</p> : null}
        </Reveal>

        {/* Main animated route canvas */}
        <Reveal delay={180}>
          <div className="tk-sim-board">
            <div className="tk-sim-header">
              <div>
                <div className="tk-sim-code tabular-nums">{shipment.code}</div>
                <div className="tk-sim-meta">
                  {shipment.route} · {shipment.cargo} · {shipment.container}
                </div>
              </div>

              <div className="tk-sim-controls">
                <button
                  type="button"
                  className="tk-sim-ctrl"
                  onClick={() => setPlaying((v) => !v)}
                  aria-label={playing ? "Simulyatsiyani to‘xtatish" : "Simulyatsiyani boshlash"}
                >
                  {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{playing ? "Pauza" : "Ijro"}</span>
                </button>
                <button
                  type="button"
                  className="tk-sim-ctrl"
                  onClick={() => {
                    setStepIdx(0);
                    setPlaying(true);
                  }}
                  aria-label="Boshidan boshlash"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Qayta</span>
                </button>
              </div>
            </div>

            {/* Animated horizontal road & gliding semi-truck */}
            <div className="tk-sim-track-wrap">
              <div className="tk-sim-road">
                <div className="tk-sim-road-bg" />
                <div
                  className="tk-sim-road-fill"
                  style={{ transform: `scaleX(${(progressPct / 100).toFixed(4)})` }}
                />

                {/* Gliding truck tied smoothly to active checkpoint */}
                <div
                  className="tk-sim-truck"
                  style={{ left: `${progressPct.toFixed(2)}%` }}
                  aria-hidden="true"
                >
                  <svg viewBox="0 0 88 30" fill="none" className="tk-sim-truck-svg">
                    <rect x="2" y="4" width="54" height="19" rx="1.5" fill="#e27657" />
                    <line x1="14" y1="5" x2="14" y2="22" stroke="#111" strokeWidth="1.2" opacity="0.3" />
                    <line x1="26" y1="5" x2="26" y2="22" stroke="#111" strokeWidth="1.2" opacity="0.3" />
                    <line x1="38" y1="5" x2="38" y2="22" stroke="#111" strokeWidth="1.2" opacity="0.3" />
                    <path d="M58 9H72L79 16V23H58V9Z" fill="#f6ede1" />
                    <path d="M62 11.5H70.5L75.5 16.5H62V11.5Z" fill="#111" />
                    <rect x="2" y="22.5" width="77" height="2.2" fill="#2f63ff" />
                    <rect x="78" y="18.5" width="3.2" height="2.8" fill="#ffe599" />
                    <g className="tk-sim-wheel">
                      <circle cx="15" cy="25" r="4" fill="#1a1d2b" stroke="#f6ede1" strokeWidth="1.5" />
                      <line x1="12" y1="25" x2="18" y2="25" stroke="#f6ede1" strokeWidth="1" />
                    </g>
                    <g className="tk-sim-wheel">
                      <circle cx="25" cy="25" r="4" fill="#1a1d2b" stroke="#f6ede1" strokeWidth="1.5" />
                      <line x1="22" y1="25" x2="28" y2="25" stroke="#f6ede1" strokeWidth="1" />
                    </g>
                    <g className="tk-sim-wheel">
                      <circle cx="68" cy="25" r="4" fill="#1a1d2b" stroke="#f6ede1" strokeWidth="1.5" />
                      <line x1="65" y1="25" x2="71" y2="25" stroke="#f6ede1" strokeWidth="1" />
                    </g>
                  </svg>
                  <span className="tk-sim-headlight" />
                </div>

                {/* Clickable checkpoint stops */}
                {shipment.checkpoints.map((cp, idx) => {
                  const pct = (idx / lastIdx) * 100;
                  const done = idx <= stepIdx;
                  const active = idx === stepIdx;
                  return (
                    <button
                      key={cp.city}
                      type="button"
                      className={`tk-sim-stop${done ? " is-done" : ""}${
                        active ? " is-active" : ""
                      }`}
                      style={{ left: `${pct}%` }}
                      onClick={() => {
                        setStepIdx(idx);
                        setPlaying(false);
                      }}
                      aria-label={`${cp.city} — ${cp.day}`}
                    >
                      <span className="tk-sim-dot" />
                      <span className="tk-sim-city">{cp.city}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active stage readout + animated document checklist */}
            <div className="tk-sim-bottom">
              <div className="tk-sim-status" key={`${presetIdx}-${stepIdx}`}>
                <div className="tk-sim-day tabular-nums">
                  {current.day} · {Math.round(progressPct)}% bajarildi
                </div>
                <h3 className="tk-sim-title">
                  {current.city}: <span>{current.action}</span>
                </h3>
                <div className="tk-sim-odometer">
                  <div>
                    <span>Bosib o‘tildi</span>
                    <strong className="tabular-nums">
                      {current.km.toLocaleString("en-US")} km
                    </strong>
                  </div>
                  <div>
                    <span>Qolgan masofa</span>
                    <strong className="tabular-nums">
                      {remainingKm.toLocaleString("en-US")} km
                    </strong>
                  </div>
                  <div>
                    <span>Jami yo‘l</span>
                    <strong className="tabular-nums">
                      {shipment.totalKm.toLocaleString("en-US")} km
                    </strong>
                  </div>
                </div>
              </div>

              <div className="tk-sim-docs">
                <div className="tk-sim-docs-title">Hujjatlar tayyorligi</div>
                <ul className="tk-sim-docs-list">
                  {shipment.checkpoints.map((cp, idx) => {
                    const ready = idx <= stepIdx;
                    return (
                      <li
                        key={cp.doc}
                        className={`tk-sim-doc${ready ? " is-ready" : ""}`}
                      >
                        <span className="tk-sim-doc-mark">
                          {ready ? <Check className="w-3 h-3" /> : null}
                        </span>
                        <span className="tk-sim-doc-name">{cp.doc}</span>
                        <span className="tk-sim-doc-day tabular-nums">{cp.day}</span>
                      </li>
                    );
                  })}
                </ul>

                <button
                  type="button"
                  className="tk-sim-cta"
                  onClick={() => onOpenInquiry(shipment.inquiryService)}
                >
                  Shu yo‘nalishga narx olish
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
