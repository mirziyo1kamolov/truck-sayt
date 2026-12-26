import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Reveal } from "./ScrollReveal";

interface CorridorMapProps {
  onOpenInquiry: (service?: string) => void;
}

interface CorridorSpec {
  id: string;
  name: string;
  hubs: string;
  distance: string;
  transit: string;
  frequency: string;
  cargo: string;
  inquiryService: string;
  pathD: string;
  dots: { x: number; y: number; label: string; align?: "top" | "bottom" }[];
}

const CORRIDORS: CorridorSpec[] = [
  {
    id: "asia-eu",
    name: "O‘rta Yo‘lak",
    hubs: "Toshkent → Boku → Istanbul → Gamburg",
    distance: "5 150 km",
    transit: "14–18 kun",
    frequency: "Har haftada 4 reys",
    cargo: "Tekstil, sanoat uskunalari, ehtiyot qismlar",
    inquiryService: "Dengiz yuklari",
    pathD: "M 690 270 C 600 260, 540 245, 480 260 C 415 275, 360 250, 290 218 C 215 184, 175 155, 118 140",
    dots: [
      { x: 690, y: 270, label: "Toshkent", align: "bottom" },
      { x: 480, y: 260, label: "Boku", align: "bottom" },
      { x: 290, y: 218, label: "Istanbul", align: "top" },
      { x: 118, y: 140, label: "Gamburg", align: "top" },
    ],
  },
  {
    id: "china-uz",
    name: "Xitoy — O‘zbekiston",
    hubs: "Shanxay → Yivu → Almati → Toshkent",
    distance: "4 180 km",
    transit: "11–14 kun",
    frequency: "Har kuni jo‘natma",
    cargo: "Elektronika, mato, xomashyo, uskunalar",
    inquiryService: "Ombor va 3PL",
    pathD: "M 910 292 C 855 280, 825 258, 790 236 C 750 215, 722 232, 690 270",
    dots: [
      { x: 910, y: 292, label: "Shanxay", align: "bottom" },
      { x: 842, y: 266, label: "Yivu", align: "top" },
      { x: 760, y: 224, label: "Almati", align: "top" },
      { x: 690, y: 270, label: "Toshkent", align: "bottom" },
    ],
  },
  {
    id: "uz-poland",
    name: "Sharqiy Yevropa",
    hubs: "Toshkent → Aqtau → Varshava → Rotterdam",
    distance: "4 890 km",
    transit: "12–16 kun",
    frequency: "Haftasiga 3 reys",
    cargo: "Oziq-ovqat, kimyo, metall va paletli yuk",
    inquiryService: "Loyiha yuklari",
    pathD: "M 690 270 C 620 220, 560 198, 505 215 C 405 190, 295 162, 224 148 C 165 142, 125 146, 78 164",
    dots: [
      { x: 690, y: 270, label: "Toshkent", align: "bottom" },
      { x: 505, y: 215, label: "Aqtau", align: "top" },
      { x: 224, y: 148, label: "Varshava", align: "top" },
      { x: 78, y: 164, label: "Rotterdam", align: "bottom" },
    ],
  },
  {
    id: "air-bridge",
    name: "Tezkor Avia-ko‘prik",
    hubs: "Toshkent ↔ Dubay / Frankfurt / Seul",
    distance: "5 400 km",
    transit: "2–4 kun",
    frequency: "Har kunlik reyslar",
    cargo: "Dori-darmon, namuna yuklar, qimmat texnika",
    inquiryService: "Havo yuklari",
    pathD: "M 690 270 Q 430 62 150 162",
    dots: [
      { x: 690, y: 270, label: "Toshkent", align: "bottom" },
      { x: 430, y: 132, label: "Avia-markaz", align: "top" },
      { x: 150, y: 162, label: "Frankfurt", align: "bottom" },
    ],
  },
];

const ALL_HUBS = [
  { x: 78, y: 164, name: "Rotterdam" },
  { x: 118, y: 140, name: "Gamburg" },
  { x: 150, y: 162, name: "Frankfurt" },
  { x: 224, y: 148, name: "Varshava" },
  { x: 290, y: 218, name: "Istanbul" },
  { x: 480, y: 260, name: "Boku" },
  { x: 505, y: 215, name: "Aqtau" },
  { x: 690, y: 270, name: "Toshkent" },
  { x: 760, y: 224, name: "Almati" },
  { x: 842, y: 266, name: "Yivu" },
  { x: 910, y: 292, name: "Shanxay" },
];

export function CorridorMap({ onOpenInquiry }: CorridorMapProps) {
  const [activeId, setActiveId] = useState<string>(CORRIDORS[0].id);
  const active = CORRIDORS.find((c) => c.id === activeId) ?? CORRIDORS[0];

  return (
    <section
      id="marshrutlar"
      className="tk-section tk-bg-stone"
      aria-label="Xalqaro yuk tashish yo‘laklari"
    >
      <div className="tk-container">
        <div className="tk-split-head">
          <Reveal>
            <p className="tk-kicker is-dark">Xalqaro tarmoq · Yevrosiyo</p>
            <h2 className="tk-h2">
              Har bir qit’aga <span className="tk-accent-cobalt">ochiq</span> yo‘lak
            </h2>
          </Reveal>
          <Reveal delay={100}>
            <p className="tk-lead-text">
              Toshkent markaziy habidan Yevropa, Turkiya, Kavkaz va Xitoyning
              yirik portlariga muntazam qatnovlar. Yo‘lakni tanlab, jadval va
              muddatni ko‘ring.
            </p>
          </Reveal>
        </div>

        <Reveal delay={120}>
          <div className="tk-corridor-tabs" role="tablist" aria-label="Yo‘laklar">
            {CORRIDORS.map((c) => (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={activeId === c.id}
                className={`tk-corridor-tab${activeId === c.id ? " is-active" : ""}`}
                onClick={() => setActiveId(c.id)}
              >
                {c.name}
              </button>
            ))}
          </div>
        </Reveal>

        <Reveal delay={180}>
          <div className="tk-map-layout">
            {/* Clean architectural SVG corridor map */}
            <div className="tk-map-frame">
              <svg
                viewBox="0 0 1000 400"
                className="tk-map-svg"
                role="img"
                aria-label={`${active.name} xaritasi: ${active.hubs}`}
              >
                {/* Subtle latitude / longitude grid */}
                {[80, 160, 240, 320].map((y) => (
                  <line
                    key={`h-${y}`}
                    x1="0"
                    y1={y}
                    x2="1000"
                    y2={y}
                    stroke="#111111"
                    strokeOpacity="0.06"
                    strokeDasharray="4 8"
                  />
                ))}
                {[120, 260, 400, 540, 680, 820].map((x) => (
                  <line
                    key={`v-${x}`}
                    x1={x}
                    y1="0"
                    x2={x}
                    y2="400"
                    stroke="#111111"
                    strokeOpacity="0.06"
                    strokeDasharray="4 8"
                  />
                ))}

                {/* Stylized minimalist landmass contour */}
                <path
                  d="M 45 148 L 108 112 L 188 104 L 285 95 L 390 120 L 495 108 L 620 96 L 765 110 L 895 152 L 952 248 L 928 332 L 820 326 L 725 316 L 620 330 L 515 292 L 420 278 L 325 256 L 235 234 L 138 224 L 68 202 Z"
                  fill="#ebe1d2"
                  stroke="#d9cbb6"
                  strokeWidth="1.2"
                />

                {/* Secondary inactive corridor ghosts */}
                {CORRIDORS.filter((c) => c.id !== active.id).map((c) => (
                  <path
                    key={c.id}
                    d={c.pathD}
                    fill="none"
                    stroke="#111111"
                    strokeOpacity="0.14"
                    strokeWidth="2"
                    strokeDasharray="5 7"
                  />
                ))}

                {/* Faint hub anchors */}
                {ALL_HUBS.map((h) => (
                  <circle
                    key={h.name}
                    cx={h.x}
                    cy={h.y}
                    r="3.2"
                    fill="#111111"
                    fillOpacity="0.22"
                  />
                ))}

                {/* Active glowing route stroke */}
                <path
                  key={`base-${active.id}`}
                  d={active.pathD}
                  fill="none"
                  stroke="#e27657"
                  strokeOpacity="0.28"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
                <path
                  key={`anim-${active.id}`}
                  d={active.pathD}
                  fill="none"
                  stroke="#2f63ff"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeDasharray="10 10"
                  className="tk-route-flow"
                />

                {/* Animated cargo markers gliding along active path */}
                <circle r="7" fill="#e27657" stroke="#ffffff" strokeWidth="2.5">
                  <animateMotion
                    key={`m1-${active.id}`}
                    dur="4.8s"
                    repeatCount="indefinite"
                    path={active.pathD}
                  />
                </circle>
                <circle r="4.5" fill="#2f63ff" stroke="#ffffff" strokeWidth="1.8">
                  <animateMotion
                    key={`m2-${active.id}`}
                    dur="6.2s"
                    begin="1.6s"
                    repeatCount="indefinite"
                    path={active.pathD}
                  />
                </circle>

                {/* Active hub nodes with subtle expanding radar pulse rings */}
                {active.dots.map((d, i) => (
                  <g key={d.label} transform={`translate(${d.x}, ${d.y})`}>
                    <circle r="6" fill="none" stroke="#2f63ff" strokeWidth="1.6" className="tk-hub-ping" style={{ animationDelay: `${i * 0.45}s` }} />
                    <circle r="10" fill="#2f63ff" fillOpacity="0.16" />
                    <circle r="5" fill="#111111" stroke="#f6ede1" strokeWidth="2" />
                    <text
                      y={d.align === "top" ? -16 : 24}
                      textAnchor="middle"
                      fill="#111111"
                      fontFamily="Manrope, sans-serif"
                      fontWeight="800"
                      fontSize="13"
                    >
                      {d.label}
                    </text>
                  </g>
                ))}
              </svg>
            </div>

            {/* Side details column */}
            <div className="tk-map-info tk-info-swap" key={active.id}>
              <div className="tk-map-name">{active.name}</div>
              <p className="tk-map-hubs">{active.hubs}</p>

              <dl className="tk-map-dl">
                <div>
                  <dt>Masofa</dt>
                  <dd className="tabular-nums">{active.distance}</dd>
                </div>
                <div>
                  <dt>Yetkazish muddati</dt>
                  <dd className="tabular-nums">{active.transit}</dd>
                </div>
                <div>
                  <dt>Qatnov chastotasi</dt>
                  <dd>{active.frequency}</dd>
                </div>
                <div>
                  <dt>Asosiy yuklar</dt>
                  <dd>{active.cargo}</dd>
                </div>
              </dl>

              <button
                type="button"
                className="tk-dark-cta"
                onClick={() => onOpenInquiry(active.inquiryService)}
              >
                Shu yo‘lakka buyurtma berish
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
