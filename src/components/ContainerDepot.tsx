import { useEffect, useRef, useState } from "react";
import {
  buildDepotScene,
  type DepotController,
} from "../depot/buildDepotScene";
import {
  DEPOT_BOXES,
  renderDepotTitle,
  type CardRect,
  type DepotBoxId,
} from "../depot/depotData";

interface ContainerDepotProps {
  onOpenInquiry: (service?: string) => void;
  onScrollTop: () => void;
}

interface CardViewState {
  boxId: DepotBoxId | null;
  rect: CardRect | null;
  visible: boolean;
  pillHidden: boolean;
}

export function ContainerDepot({
  onOpenInquiry,
  onScrollTop,
}: ContainerDepotProps) {
  const stageRef = useRef<HTMLElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const wordRef = useRef<HTMLSpanElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<DepotController | null>(null);

  const [card, setCard] = useState<CardViewState>({
    boxId: null,
    rect: null,
    visible: false,
    pillHidden: false,
  });
  const [ready, setReady] = useState(false);
  const [autoTour, setAutoTour] = useState(false);

  const activeSpec = card.boxId
    ? DEPOT_BOXES.find((b) => b.id === card.boxId) ?? null
    : null;

  useEffect(() => {
    const stageEl = stageRef.current;
    const canvasHost = canvasHostRef.current;
    const wordEl = wordRef.current;
    const pillEl = pillRef.current;
    if (!stageEl || !canvasHost || !wordEl || !pillEl) return;

    let cancelled = false;
    let entered = false;
    let failsafeTimer = 0;
    let observer: IntersectionObserver | null = null;

    const triggerEntrance = () => {
      if (entered || cancelled) return;
      entered = true;
      setReady(true);

      const prefersReduced =
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (prefersReduced) return;

      const rvEls = stageEl.querySelectorAll<HTMLElement>(".rv");
      rvEls.forEach((el, i) => {
        const isWord = el === wordEl;
        el.animate(
          [
            {
              opacity: 0,
              transform: isWord ? "translateY(18%)" : "translateY(12px)",
            },
            { opacity: 1, transform: "translateY(0)" },
          ],
          {
            duration: isWord ? 1100 : 850,
            delay: 120 + i * 70,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            fill: "backwards",
          }
        );
      });
    };

    failsafeTimer = window.setTimeout(triggerEntrance, 2500);

    const loadFonts = async () => {
      if (document.fonts && typeof document.fonts.load === "function") {
        try {
          await Promise.all([
            document.fonts.load('900 40px "Archivo X"'),
            document.fonts.load('800 16px "Manrope"'),
            document.fonts.load('italic 400 24px "Instrument Serif"'),
          ]);
        } catch {
          // Proceed cleanly if a font load rejects
        }
      }
      if (cancelled) return;

      controllerRef.current = buildDepotScene(
        stageEl,
        canvasHost,
        wordEl,
        pillEl,
        {
          onCardState: (next) => {
            if (cancelled) return;
            setCard(next);
          },
          onAutoTourChange: (active) => {
            if (cancelled) return;
            setAutoTour(active);
          },
        }
      );

      if ("IntersectionObserver" in window) {
        observer = new IntersectionObserver(
          (entries) => {
            if (entries.some((e) => e.isIntersecting)) {
              triggerEntrance();
              observer?.disconnect();
            }
          },
          { threshold: 0.15 }
        );
        observer.observe(stageEl);
      } else {
        triggerEntrance();
      }
    };

    loadFonts();

    return () => {
      cancelled = true;
      clearTimeout(failsafeTimer);
      observer?.disconnect();
      controllerRef.current?.dispose();
      controllerRef.current = null;
    };
  }, []);

  const pickContainer = (id: DepotBoxId) => {
    controllerRef.current?.pickById(id);
  };

  return (
    <section
      id="depot"
      ref={stageRef}
      className={`depot-stage${ready ? " ready" : ""}`}
      aria-label="Truk transport interaktiv konteyner deposi"
    >
      {/* 1-qatlam: Giant cream word behind the pile */}
      <div className="depot-word-wrap" aria-hidden="true">
        <span ref={wordRef} id="depot-word" className="depot-word rv">
          TRUK DEPO
        </span>
      </div>

      {/* 2-qatlam: Shaffof WebGL Three.js sahnasi */}
      <div ref={canvasHostRef} className="depot-canvas-host" />

      {/* 3-qatlam: Ochilgan konteyner ichidagi karta */}
      <div
        className={`depot-card${activeSpec && card.rect ? " is-open" : ""}${
          card.visible ? " is-visible" : ""
        }${card.rect?.tight ? " tight" : ""}`}
        style={
          card.rect
            ? ({
                left: `${card.rect.left}px`,
                top: `${card.rect.top}px`,
                width: `${card.rect.width}px`,
                height: `${card.rect.height}px`,
                ["--c" as string]: `${Math.max(0.25, card.rect.scaleC)}px`,
              } as React.CSSProperties)
            : { opacity: 0, width: 0, height: 0 }
        }
        onClick={(e) => {
          const target = e.target as HTMLElement;
          if (!target.closest("button, a")) {
            controllerRef.current?.closeIfOpen();
          }
        }}
        aria-live="polite"
      >
        {activeSpec ? (
          <>
            <div className="depot-card-eb depot-card-item">
              {activeSpec.eyebrow}
            </div>
            <h2 className="depot-card-title depot-card-item">
              {renderDepotTitle(activeSpec)}
            </h2>
            {activeSpec.body ? (
              <p className="depot-card-body depot-card-item">
                {activeSpec.body}
              </p>
            ) : null}
            {activeSpec.chips ? (
              <div className="depot-chips depot-card-item">
                {activeSpec.chips.map((chip) => (
                  <span key={chip} className="depot-chip">
                    {chip}
                  </span>
                ))}
              </div>
            ) : null}
            {activeSpec.ctaLabel ? (
              <button
                type="button"
                className="depot-mail depot-card-item"
                onClick={() => onOpenInquiry("Havo yuklari")}
              >
                {activeSpec.ctaLabel}
              </button>
            ) : null}
          </>
        ) : null}
      </div>

      {/* 4-qatlam: Pill ko‘rsatkich va pastki yozuv */}
      <div
        ref={pillRef}
        className={`depot-pill rv${card.pillHidden ? " is-hidden" : ""}`}
        aria-hidden="true"
      >
        KONTEYNER TANLANG ↓
      </div>

      <div className="depot-eyebrow rv">
        TRUK TRANSPORT DEPO · 7 KONTEYNER · 2026
      </div>

      <button
        type="button"
        className={`depot-tour-btn rv${autoTour ? " is-active" : ""}`}
        onClick={() => controllerRef.current?.setAutoTour(!autoTour)}
        aria-pressed={autoTour}
      >
        {autoTour ? "■ To‘xtatish" : "▶ Avto-sayr"}
      </button>

      {/* 5-qatlam: Depo yuqori menyusi */}
      <nav className="depot-nav" aria-label="Konteyner deposi menyusi">
        <button
          type="button"
          className="depot-logo rv"
          onClick={onScrollTop}
        >
          truk
        </button>

        <div className="depot-links">
          <button
            type="button"
            className="depot-link rv"
            onClick={() => pickContainer("work")}
          >
            xizmatlar
          </button>
          <button
            type="button"
            className="depot-link rv"
            onClick={() => pickContainer("about")}
          >
            biz haqimizda
          </button>
          <button
            type="button"
            className="depot-link rv"
            onClick={() => pickContainer("process")}
          >
            jarayon
          </button>
          <button
            type="button"
            className="depot-link rv"
            onClick={() => pickContainer("hello")}
          >
            aloqa
          </button>
        </div>

        <button
          type="button"
          className="depot-talk rv"
          onClick={() => onOpenInquiry()}
        >
          Narx olish ↗
        </button>
      </nav>

      {/* Ekran o‘quvchilar va klaviatura uchun yashirin menyu */}
      <div id="depot-menu" className="depot-sr-menu">
        {DEPOT_BOXES.map((box) => (
          <button
            key={box.id}
            type="button"
            onClick={() => pickContainer(box.id)}
          >
            {box.menuLabel}
          </button>
        ))}
      </div>
    </section>
  );
}
