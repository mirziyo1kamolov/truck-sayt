import { useEffect, useRef, useState } from "react";
import { ArrowUp, ArrowUpRight, Check, Copy } from "lucide-react";

interface AnimatedFooterProps {
  services: { id: string; label: string }[];
  onOpenInquiry: (service?: string) => void;
  onJumpTop: () => void;
  onJumpOverview: () => void;
  onJumpDepot: () => void;
}

const MARQUEE_ITEMS = [
  "Avto yuk tashish",
  "Havo yuklari",
  "Dengiz yuklari",
  "Bojxona xizmati",
  "Ombor va 3PL",
  "Loyiha yuklari",
  "GPS kuzatuv",
  "24/7 Dispetcher",
];

const ROUTE_STOPS = [
  { label: "Toshkent", x: 10 },
  { label: "Boku", x: 30 },
  { label: "Istanbul", x: 52 },
  { label: "Varshava", x: 74 },
  { label: "Gamburg", x: 92 },
];

export function AnimatedFooter({
  services,
  onOpenInquiry,
  onJumpTop,
  onJumpOverview,
  onJumpDepot,
}: AnimatedFooterProps) {
  const footerRef = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);
  const [copied, setCopied] = useState<"phone" | "email" | null>(null);

  useEffect(() => {
    const el = footerRef.current;
    if (!el) return;

    const prefersReduced =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setInView(true);
      return;
    }

    if (!("IntersectionObserver" in window)) {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.14 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const copyContact = async (kind: "phone" | "email", value: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Clipboard may be blocked in sandboxed frames
    }
    setCopied(kind);
    window.setTimeout(() => {
      setCopied((prev) => (prev === kind ? null : prev));
    }, 1800);
  };

  return (
    <footer
      id="aloqa"
      ref={footerRef}
      className={`tfoot${inView ? " is-inview" : ""}`}
      aria-label="Truk transport quyi qismi va aloqa"
    >
      {/* Uzluksiz aylanuvchi yuguruvchi satr (marquee) */}
      <div className="tfoot-marquee" aria-hidden="true">
        <div className="tfoot-marquee-track">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <span key={`${item}-${idx}`} className="tfoot-marquee-item">
              <span>{item}</span>
              <span className="tfoot-marquee-dot" />
            </span>
          ))}
        </div>
      </div>

      <div className="tfoot-inner">
        {/* Yuqori asosiy qism */}
        <div className="tfoot-grid">
          <div className="tfoot-cta-col tfoot-rev" style={{ ["--d" as string]: "0ms" }}>
            <h2 className="tfoot-headline">
              Bu sayt
              <br />
              sotiladi.
              <br />
              <span className="is-cobalt">Bog‘laning.</span>
            </h2>
            <button
              type="button"
              onClick={() => onOpenInquiry()}
              className="tfoot-cta-btn"
            >
              Aloqaga chiqish
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          <div className="tfoot-col tfoot-rev" style={{ ["--d" as string]: "90ms" }}>
            <h3 className="tfoot-col-title">Bo‘limlar</h3>
            <ul className="tfoot-list">
              <li>
                <button type="button" onClick={onJumpTop} className="tfoot-link">
                  Bosh sahifa
                </button>
              </li>
              <li>
                <button type="button" onClick={onJumpOverview} className="tfoot-link">
                  Xizmatlarimiz
                </button>
              </li>
              <li>
                <button type="button" onClick={onJumpDepot} className="tfoot-link">
                  3D Konteyner Depo
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onOpenInquiry()} className="tfoot-link">
                  Hamkorlik qilish
                </button>
              </li>
            </ul>
          </div>

          <div className="tfoot-col tfoot-rev" style={{ ["--d" as string]: "160ms" }}>
            <h3 className="tfoot-col-title">Xizmatlar</h3>
            <ul className="tfoot-list">
              {services.map((svc) => (
                <li key={svc.id}>
                  <button
                    type="button"
                    onClick={() => onOpenInquiry(svc.label)}
                    className="tfoot-link"
                  >
                    {svc.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="tfoot-col tfoot-rev" style={{ ["--d" as string]: "230ms" }}>
            <h3 className="tfoot-col-title">Bu sayt sotiladi · Aloqa</h3>
            <div className="tfoot-contacts">
              <button
                type="button"
                className="tfoot-contact-btn"
                onClick={() => copyContact("phone", "+998978601413")}
              >
                <span className="tabular-nums">+998978601413</span>
                <span className="tfoot-copy-badge">
                  {copied === "phone" ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Nusxalandi
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Nusxalash
                    </>
                  )}
                </span>
              </button>

              <button
                type="button"
                className="tfoot-contact-btn"
                onClick={() => copyContact("email", "akbarislomxonov9@gmail.com")}
              >
                <span>akbarislomxonov9@gmail.com</span>
                <span className="tfoot-copy-badge">
                  {copied === "email" ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Nusxalandi
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Nusxalash
                    </>
                  )}
                </span>
              </button>

              <p className="tfoot-address">
                Bu sayt sotiladi · Aloqa uchun qo‘ng‘iroq qiling yoki yozing
              </p>
            </div>
          </div>
        </div>

        {/* Animatsiyali xalqaro yo‘lak va harakatlanuvchi yuk mashinasi */}
        <div className="tfoot-route tfoot-rev" style={{ ["--d" as string]: "300ms" }} aria-hidden="true">
          <div className="tfoot-road">
            <div className="tfoot-road-dash" />
            <div className="tfoot-mini-truck">
              <svg viewBox="0 0 88 30" fill="none" className="tfoot-mini-truck-svg">
                <rect x="2" y="4" width="54" height="19" rx="1.5" fill="#E27657" />
                <line x1="12" y1="5" x2="12" y2="22" stroke="#111" strokeWidth="1.2" opacity="0.3" />
                <line x1="22" y1="5" x2="22" y2="22" stroke="#111" strokeWidth="1.2" opacity="0.3" />
                <line x1="32" y1="5" x2="32" y2="22" stroke="#111" strokeWidth="1.2" opacity="0.3" />
                <line x1="42" y1="5" x2="42" y2="22" stroke="#111" strokeWidth="1.2" opacity="0.3" />
                <path d="M58 9H72L79 16V23H58V9Z" fill="#FFFFFF" />
                <path d="M62 11.5H70.5L75.5 16.5H62V11.5Z" fill="#111" />
                <rect x="2" y="22.5" width="77" height="2.2" fill="#2f63ff" />
                <rect x="78" y="18.5" width="3.2" height="2.8" fill="#ffe599" />
                <circle cx="15" cy="25" r="4" fill="#1A1D2B" stroke="#F6EDE1" strokeWidth="1.6" />
                <circle cx="25" cy="25" r="4" fill="#1A1D2B" stroke="#F6EDE1" strokeWidth="1.6" />
                <circle cx="68" cy="25" r="4" fill="#1A1D2B" stroke="#F6EDE1" strokeWidth="1.6" />
              </svg>
              <span className="tfoot-mini-beam" />
            </div>
            {ROUTE_STOPS.map((stop) => (
              <div
                key={stop.label}
                className="tfoot-stop"
                style={{ left: `${stop.x}%` }}
              >
                <span className="tfoot-stop-ring" />
                <span className="tfoot-stop-label">{stop.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Doimiy to‘liq 360° aylanuvchi 3D TRUK TRANSPORT logotipi */}
        <div className="tfoot-word-stage" aria-label="Truk transport">
          <div className="tfoot-seal" aria-hidden="true">
            <svg viewBox="0 0 120 120" className="tfoot-seal-svg">
              <defs>
                <path
                  id="tfoot-seal-ring"
                  d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0"
                />
              </defs>
              <text className="tfoot-seal-text">
                <textPath href="#tfoot-seal-ring" startOffset="0%" textLength="284">
                  TRUK TRANSPORT • TRUK TRANSPORT •
                </textPath>
              </text>
            </svg>
            <span className="tfoot-seal-core">TT</span>
          </div>

          <div className="tfoot-drum-viewport" aria-hidden="true">
            <div className="tfoot-drum">
              <div className="tfoot-drum-face is-cream">TRUK TRANSPORT</div>
              <div className="tfoot-drum-face is-terra">TRUK TRANSPORT</div>
              <div className="tfoot-drum-face is-cobalt">TRUK TRANSPORT</div>
            </div>
          </div>
        </div>

        {/* Pastki uzluksiz aylanuvchi yuguruvchi nom tasmasi */}
        <div className="tfoot-word-ribbon" aria-hidden="true">
          <div className="tfoot-word-ribbon-track">
            {Array.from({ length: 8 }).map((_, idx) => (
              <span key={idx} className="tfoot-word-ribbon-item">
                TRUK TRANSPORT
                <span className="tfoot-word-ribbon-sep" />
              </span>
            ))}
          </div>
        </div>

        {/* Eng pastki satr */}
        <div className="tfoot-bottom">
          <p className="tfoot-copy">
            © 2026 Truk transport. Barcha huquqlar himoyalangan.
          </p>
          <button
            type="button"
            onClick={onJumpTop}
            className="tfoot-top-btn"
          >
            <ArrowUp className="w-3.5 h-3.5" />
            Tepaga qaytish
          </button>
        </div>
      </div>
    </footer>
  );
}
