import { useMemo, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Reveal } from "./ScrollReveal";
import { TiltCard } from "./MotionEffects";

interface FreightCalculatorProps {
  onRequestQuote: (serviceLabel: string) => void;
}

type ModeId = "road" | "container" | "air" | "ocean" | "rail";

interface ModeSpec {
  id: ModeId;
  label: string;
  inquiryService: string;
  baseUsd: number;
  perKgKm: number;
  daysFactor: number;
  note: string;
}

const MODES: ModeSpec[] = [
  {
    id: "road",
    label: "Avto (FTL / LTL)",
    inquiryService: "Loyiha yuklari",
    baseUsd: 420,
    perKgKm: 0.00018,
    daysFactor: 1,
    note: "Eshikdan eshikkacha tez va moslashuvchan yetkazish",
  },
  {
    id: "container",
    label: "Konteyner (FCL)",
    inquiryService: "Dengiz yuklari",
    baseUsd: 680,
    perKgKm: 0.00014,
    daysFactor: 1.35,
    note: "20ft / 40ft muhrlangan konteynerlarda xavfsiz tashish",
  },
  {
    id: "air",
    label: "Havo yuklari",
    inquiryService: "Havo yuklari",
    baseUsd: 950,
    perKgKm: 0.00088,
    daysFactor: 0.22,
    note: "Shoshilinch va qimmatbaho yuklar uchun eng qisqa muddat",
  },
  {
    id: "ocean",
    label: "Dengiz yuklari",
    inquiryService: "Dengiz yuklari",
    baseUsd: 540,
    perKgKm: 0.00009,
    daysFactor: 2.1,
    note: "Katta hajmdagi partiyalar uchun eng tejamkor tanlov",
  },
  {
    id: "rail",
    label: "Temir yo‘l",
    inquiryService: "Ombor va 3PL",
    baseUsd: 490,
    perKgKm: 0.00012,
    daysFactor: 1.5,
    note: "Ob-havoga bog‘liq bo‘lmagan barqaror jadval",
  },
];

const ROUTES = [
  { id: "tr", label: "Toshkent ↔ Istanbul", km: 3420, roadDays: 11 },
  { id: "cn", label: "Yivu (Xitoy) ↔ Toshkent", km: 4180, roadDays: 14 },
  { id: "de", label: "Toshkent ↔ Gamburg", km: 5150, roadDays: 16 },
  { id: "az", label: "Toshkent ↔ Boku", km: 1940, roadDays: 6 },
  { id: "pl", label: "Toshkent ↔ Varshava", km: 4460, roadDays: 13 },
];

export function FreightCalculator({ onRequestQuote }: FreightCalculatorProps) {
  const [modeId, setModeId] = useState<ModeId>("road");
  const [routeId, setRouteId] = useState<string>("tr");
  const [weightKg, setWeightKg] = useState<number>(4500);
  const [volumeM3, setVolumeM3] = useState<number>(18);
  const [withCustoms, setWithCustoms] = useState(true);
  const [withInsurance, setWithInsurance] = useState(true);
  const [withStorage, setWithStorage] = useState(false);

  const activeMode = MODES.find((m) => m.id === modeId) ?? MODES[0];
  const activeRoute = ROUTES.find((r) => r.id === routeId) ?? ROUTES[0];

  const estimate = useMemo(() => {
    // Chargeable weight factors in volumetric density (167 kg/m³ for air, 280 for surface)
    const volFactor = activeMode.id === "air" ? 167 : 260;
    const chargeableKg = Math.max(weightKg, volumeM3 * volFactor);
    const freight = activeMode.baseUsd + chargeableKg * activeRoute.km * activeMode.perKgKm;
    const extras =
      (withCustoms ? 185 : 0) +
      (withInsurance ? Math.max(95, freight * 0.018) : 0) +
      (withStorage ? 140 : 0);
    const total = Math.round((freight + extras) / 10) * 10;
    const low = Math.round((total * 0.92) / 10) * 10;
    const high = Math.round((total * 1.1) / 10) * 10;
    const daysMin = Math.max(2, Math.round(activeRoute.roadDays * activeMode.daysFactor));
    const daysMax = daysMin + (activeMode.id === "air" ? 2 : 4);
    return {
      low,
      high,
      daysMin,
      daysMax,
      chargeableKg: Math.round(chargeableKg),
    };
  }, [activeMode, activeRoute, weightKg, volumeM3, withCustoms, withInsurance, withStorage]);

  return (
    <section
      id="kalkulyator"
      className="tk-section tk-bg-white"
      aria-label="Yuk tashish narxi kalkulyatori"
    >
      <div className="tk-container">
        <div className="tk-split-head">
          <Reveal>
            <p className="tk-kicker is-dark">Taxminiy hisob-kitob · 15 soniyada</p>
            <h2 className="tk-h2">
              Yukingiz narxini <span className="tk-accent-terra">hoziroq</span> hisoblang
            </h2>
          </Reveal>
          <Reveal delay={100}>
            <p className="tk-lead-text">
              Transport turi, yo‘nalish va hajmni tanlang — tizim taxminiy
              qiymat va yetkazib berish muddatini darhol chiqarib beradi.
            </p>
          </Reveal>
        </div>

        <Reveal delay={140}>
          <div className="tk-calc-grid">
            {/* Left controls */}
            <div className="tk-calc-controls">
              <div>
                <div className="tk-field-label">Transport turi</div>
                <div className="tk-seg-row" role="tablist" aria-label="Transport turi">
                  {MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      role="tab"
                      aria-selected={modeId === m.id}
                      className={`tk-seg-btn${modeId === m.id ? " is-active" : ""}`}
                      onClick={() => setModeId(m.id)}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                <p className="tk-field-hint">{activeMode.note}</p>
              </div>

              <div>
                <div className="tk-field-label">Yo‘nalish</div>
                <div className="tk-route-btns">
                  {ROUTES.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      className={`tk-route-btn${routeId === r.id ? " is-active" : ""}`}
                      onClick={() => setRouteId(r.id)}
                    >
                      <span>{r.label}</span>
                      <span className="tabular-nums tk-route-km">
                        {r.km.toLocaleString("en-US")} km
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="tk-sliders">
                <label className="tk-slider-block">
                  <div className="tk-slider-top">
                    <span className="tk-field-label">Yuk og‘irligi</span>
                    <strong className="tabular-nums">
                      {weightKg.toLocaleString("en-US")} kg
                    </strong>
                  </div>
                  <input
                    type="range"
                    min={100}
                    max={25000}
                    step={100}
                    value={weightKg}
                    onChange={(e) => setWeightKg(Number(e.target.value))}
                    className="tk-range"
                  />
                </label>

                <label className="tk-slider-block">
                  <div className="tk-slider-top">
                    <span className="tk-field-label">Yuk hajmi</span>
                    <strong className="tabular-nums">{volumeM3} m³</strong>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={90}
                    step={1}
                    value={volumeM3}
                    onChange={(e) => setVolumeM3(Number(e.target.value))}
                    className="tk-range"
                  />
                </label>
              </div>

              <div>
                <div className="tk-field-label">Qo‘shimcha xizmatlar</div>
                <div className="tk-checks">
                  <label className={`tk-check${withCustoms ? " is-on" : ""}`}>
                    <input
                      type="checkbox"
                      checked={withCustoms}
                      onChange={(e) => setWithCustoms(e.target.checked)}
                    />
                    <span>Bojxona rasmiylashtiruvi</span>
                  </label>
                  <label className={`tk-check${withInsurance ? " is-on" : ""}`}>
                    <input
                      type="checkbox"
                      checked={withInsurance}
                      onChange={(e) => setWithInsurance(e.target.checked)}
                    />
                    <span>Yuk sug‘urtasi</span>
                  </label>
                  <label className={`tk-check${withStorage ? " is-on" : ""}`}>
                    <input
                      type="checkbox"
                      checked={withStorage}
                      onChange={(e) => setWithStorage(e.target.checked)}
                    />
                    <span>Ombor saqlash (7 kun)</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Right summary panel with 3D magnetic tilt sheen */}
            <TiltCard className="tk-calc-result" maxTilt={5}>
              <div className="tk-result-top">
                <p className="tk-result-kicker">Taxminiy qiymat oralig‘i</p>
                <div
                  key={`${estimate.low}-${estimate.high}`}
                  className="tk-result-price tabular-nums tk-price-pop"
                >
                  ${estimate.low.toLocaleString("en-US")} – $
                  {estimate.high.toLocaleString("en-US")}
                </div>
                <p className="tk-result-sub">
                  Yakuniy narx aniq yuk tasnifi, qadoqlash va mavsumiy tarifga
                  ko‘ra dispetcher tomonidan tasdiqlanadi.
                </p>
              </div>

              <div className="tk-result-rows">
                <div className="tk-result-row">
                  <span>Yo‘nalish masofasi</span>
                  <strong className="tabular-nums">
                    {activeRoute.km.toLocaleString("en-US")} km
                  </strong>
                </div>
                <div className="tk-result-row">
                  <span>Taxminiy muddat</span>
                  <strong className="tabular-nums">
                    {estimate.daysMin}–{estimate.daysMax} kun
                  </strong>
                </div>
                <div className="tk-result-row">
                  <span>Hisob-kitob og‘irligi</span>
                  <strong className="tabular-nums">
                    {estimate.chargeableKg.toLocaleString("en-US")} kg
                  </strong>
                </div>
                <div className="tk-result-row">
                  <span>Transport turi</span>
                  <strong>{activeMode.label}</strong>
                </div>
              </div>

              <button
                type="button"
                className="tk-result-cta"
                onClick={() => onRequestQuote(activeMode.inquiryService)}
              >
                Shu hisob bo‘yicha aniq narx olish
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </TiltCard>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
