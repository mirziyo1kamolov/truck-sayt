import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ServiceIcon, type ServiceIconId } from "./components/ServiceIcons";
import { FollowDrawer, InquiryDrawer, MenuDrawer } from "./components/Drawers";
import { ContainerDepot } from "./components/ContainerDepot";
import { AnimatedFooter } from "./components/AnimatedFooter";
import { VideoShowcase } from "./components/VideoShowcase";
import { FreightCalculator } from "./components/FreightCalculator";
import { CorridorMap } from "./components/CorridorMap";
import { ProcessTimeline } from "./components/ProcessTimeline";
import { FleetShowcase } from "./components/FleetShowcase";
import { ResultsAndFaq } from "./components/ResultsAndFaq";
import { SectionRail } from "./components/SectionRail";
import { HighwayDivider, ScrollTopOrb } from "./components/MotionEffects";
import { CargoJourneyTracker } from "./components/CargoJourneyTracker";
import { GlobalLogisticsGlobe } from "./components/GlobalLogisticsGlobe";

const VIDEO_1080 =
  "https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/409763c0-95f4-49d3-a601-dc564d55072b.mp4";
const VIDEO_720 =
  "https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/b3718419-7a0a-478d-bfb0-0ff8bef7f3f7.mp4";
const POSTER_URL =
  "https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/2307e4bf-be39-42b4-b579-e168aeccabf0.jpg";

const VIDEO_W = 1920;
const VIDEO_H = 1080;
const BAND_EDGE_RATIO = 0.448;
const A_VIEWPORTS = 2.4;
const DEFAULT_DURATION = 4.04;
const REC_DURATION_SEC = 11;

interface ServiceCardItem {
  id: ServiceIconId;
  line1: string;
  line2: string;
  label: string;
  body: string;
}

const SERVICE_CARDS: ServiceCardItem[] = [
  {
    id: "air",
    line1: "Havo",
    line2: "yuklari",
    label: "Havo yuklari",
    body: "Dunyo yo‘nalishlari bo‘ylab tezkor, ustuvor va rejali avia-yetkazish, to‘liq kuzatuv bilan.",
  },
  {
    id: "ocean",
    line1: "Dengiz",
    line2: "yuklari",
    label: "Dengiz yuklari",
    body: "Barcha asosiy savdo yo‘nalishlarida FCL va LCL tashish, narx va muddat bo‘yicha maqbul tanlov.",
  },
  {
    id: "customs",
    line1: "Bojxona",
    line2: "xizmati",
    label: "Bojxona xizmati",
    body: "Yuk tasnifi, bojlar va ko‘riklar uchun litsenziyali mutaxassislar — tovarlar birinchi urinishda o‘tadi.",
  },
  {
    id: "warehouse",
    line1: "Ombor va",
    line2: "3PL xizmat",
    label: "Ombor va 3PL",
    body: "Bojxona va umumiy saqlash, saralash, qadoqlash hamda transportga bog‘langan tarqatish.",
  },
  {
    id: "project",
    line1: "Loyiha",
    line2: "yuklari",
    label: "Loyiha yuklari",
    body: "Yirik va og‘ir vaznli yuklarni muhandislik hisobi, ruxsatnoma va kuzatuv bilan yetkazish.",
  },
];

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/** Exact cubic-bezier(x1, y1, x2, y2) evaluator using Newton-Raphson */
function makeCubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const sampleX = (t: number) =>
    ((1 - 3 * x2 + 3 * x1) * t + (3 * x2 - 6 * x1)) * t * t + 3 * x1 * t;
  const sampleY = (t: number) =>
    ((1 - 3 * y2 + 3 * y1) * t + (3 * y2 - 6 * y1)) * t * t + 3 * y1 * t;
  const slopeX = (t: number) =>
    (3 * (1 - 3 * x2 + 3 * x1) * t + 2 * (3 * x2 - 6 * x1)) * t + 3 * x1;

  return (x: number): number => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i++) {
      const err = sampleX(t) - x;
      if (Math.abs(err) < 1e-6) break;
      const d = slopeX(t);
      if (Math.abs(d) < 1e-6) break;
      t = clamp(t - err / d, 0, 1);
    }
    return sampleY(t);
  };
}

const recEase = makeCubicBezier(0.4, 0.05, 0.55, 0.95);

function evalRecProgress(tSec: number): number {
  const u = clamp(tSec / REC_DURATION_SEC, 0, 1);
  if (u <= 0.04) return 0;
  if (u >= 0.96) return 1;
  return recEase((u - 0.04) / 0.92);
}

declare global {
  interface Window {
    __recTime?: (videoEl: HTMLVideoElement | null, t: number) => number;
  }
}

export default function App() {
  const trackRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const giantRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const speedRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const scrollCueRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const [videoSrc, setVideoSrc] = useState<string>(() =>
    typeof window !== "undefined" && window.innerWidth <= 900 ? VIDEO_720 : VIDEO_1080
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [followOpen, setFollowOpen] = useState(false);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [inquiryService, setInquiryService] = useState<string>(SERVICE_CARDS[0].label);

  const metricsRef = useRef({
    vw: 1440,
    vh: 960,
    stripW: 2200,
    lettersW: 1800,
    bViewports: 2.2,
    totalH: 5000,
    cardOffsets: [] as number[],
    duration: DEFAULT_DURATION,
    clipTop: 0,
    clipH: 960,
  });

  const menuServices = useMemo(
    () =>
      SERVICE_CARDS.map((card, i) => ({
        id: card.id,
        label: card.label,
        jumpRatio: 0.25 + (i / Math.max(1, SERVICE_CARDS.length - 1)) * 0.65,
      })),
    []
  );

  // Switch between 720p (<= 900px) and 1080p (> 900px)
  useEffect(() => {
    const checkSource = () => {
      const next = window.innerWidth <= 900 ? VIDEO_720 : VIDEO_1080;
      setVideoSrc((prev) => (prev === next ? prev : next));
    };
    window.addEventListener("resize", checkSource, { passive: true });
    return () => window.removeEventListener("resize", checkSource);
  }, []);

  // Main layout, scroll-scrub rAF loop, and optional ?rec=1 deterministic recorder mode
  useEffect(() => {
    const track = trackRef.current;
    const scene = sceneRef.current;
    const video = videoRef.current;
    const giant = giantRef.current;
    const strip = stripRef.current;
    const speedEl = speedRef.current;
    if (!track || !scene || !video || !giant || !strip || !speedEl) return;

    const prefersReduced =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isRecMode =
      new URLSearchParams(window.location.search).get("rec") === "1";

    let curTime = 0;
    let targetTime = 0;
    let lastScrollY = window.scrollY;
    let lastTs = performance.now();
    let smoothSpeed = 0;
    let lastSpeedText = "";
    let lastPh = -1;
    let rafId = 0;
    let destroyed = false;

    const measure = () => {
      const vw = window.innerWidth;
      const vh = scene.clientHeight || window.innerHeight;
      const isNarrowOrPortrait = vw < 768 || vw <= vh;

      let clipW: number;
      let clipH: number;
      let clipLeft: number;
      let clipTop: number;

      if (isNarrowOrPortrait) {
        clipW = 1.55 * vw;
        clipH = clipW * (VIDEO_H / VIDEO_W);
        // 40% of frame sits at mid-screen horizontally
        clipLeft = 0.5 * vw - 0.4 * clipW;
        // Final band edge lands at 36% of viewport vertically
        clipTop = 0.36 * vh - BAND_EDGE_RATIO * clipH;
      } else {
        const scale = Math.max(vw / VIDEO_W, vh / VIDEO_H);
        clipW = VIDEO_W * scale;
        clipH = VIDEO_H * scale;
        clipLeft = (vw - clipW) / 2;
        clipTop = (vh - clipH) / 2;
      }

      video.style.width = `${clipW}px`;
      video.style.height = `${clipH}px`;
      video.style.left = `${clipLeft}px`;
      video.style.top = `${clipTop}px`;

      const edgePx = clipTop + BAND_EDGE_RATIO * clipH;
      scene.style.setProperty("--edge-px", `${edgePx}px`);

      const stripW = strip.scrollWidth;
      const lettersW = giant.scrollWidth;
      const bViewports = ((stripW + 0.45 * vw) / vw) * 1.1;
      const totalH = (1 + A_VIEWPORTS + bViewports) * vh;

      track.style.height = `${totalH}px`;

      // Precompute card offsets inside strip to avoid getBoundingClientRect thrash in rAF
      const stripRect = strip.getBoundingClientRect();
      const cardOffsets = cardRefs.current.map((el) =>
        el ? el.getBoundingClientRect().left - stripRect.left : 0
      );

      metricsRef.current = {
        ...metricsRef.current,
        vw,
        vh,
        stripW,
        lettersW,
        bViewports,
        totalH,
        cardOffsets,
        clipTop,
        clipH,
      };
    };

    const seekVideoIfNeeded = (desired: number, videoEl: HTMLVideoElement) => {
      if (videoEl.readyState < 1 || videoEl.seeking) return;
      if (Math.abs(desired - videoEl.currentTime) > 1 / 60) {
        try {
          videoEl.currentTime = desired;
        } catch {
          // Ignore seek errors before media buffers
        }
      }
    };

    const applyVisuals = (scrollY: number) => {
      const m = metricsRef.current;
      const aPx = A_VIEWPORTS * m.vh;
      const bPx = m.bViewports * m.vh;

      const q = clamp(scrollY / Math.max(1, aPx), 0, 1);
      const r = clamp((scrollY - aPx) / Math.max(1, bPx), 0, 1);

      const dur =
        video.duration && Number.isFinite(video.duration)
          ? video.duration
          : m.duration;
      targetTime = q * Math.max(0, dur - 1 / 48);

      // Hide opening scroll cue gently once user starts scrolling
      const cueEl = scrollCueRef.current;
      if (cueEl) {
        const cueOp = clamp(1 - q / 0.09, 0, 1);
        cueEl.style.opacity = String(cueOp);
        cueEl.style.transform = `translate3d(-50%, ${(1 - cueOp) * 16}px, 0)`;
      }

      // Full-page scroll progress bar
      const progEl = progressRef.current;
      if (progEl) {
        const maxDoc = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const pct = clamp(scrollY / maxDoc, 0, 1);
        progEl.style.transform = `scaleX(${pct.toFixed(4)})`;
      }

      const ph = q >= 0.94 ? 1 : 0;
      if (ph !== lastPh) {
        lastPh = ph;
        scene.style.setProperty("--ph", String(ph));
      }

      const stripX = m.vw - r * (m.stripW + 0.45 * m.vw);
      const lettersX = m.vw - r * (m.lettersW + m.vw);

      strip.style.transform = `translate3d(${stripX}px, 0, 0)`;
      giant.style.transform = `translate3d(${lettersX}px, 0, 0)`;

      // Blue-to-white card text reveal sweep
      for (let i = 0; i < cardRefs.current.length; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;
        const cardLeft = stripX + (m.cardOffsets[i] ?? 0);
        const s = clamp((0.98 - cardLeft / Math.max(1, m.vw)) / 0.3, -0.4, 1.6) * 100;
        el.style.setProperty("--s", `${s.toFixed(2)}%`);
        const iconOp = clamp((s + 14) / 72, 0, 1);
        el.style.setProperty("--icon-op", iconOp.toFixed(3));
      }

      return { q, r, targetTime };
    };

    const setSpeedDisplay = (kmh: number) => {
      const clamped = Math.round(clamp(kmh, 0, 99));
      const text = `${String(clamped).padStart(2, "0")} KM/S`;
      if (text !== lastSpeedText) {
        lastSpeedText = text;
        speedEl.textContent = text;
      }
    };

    const onLoadedMetadata = () => {
      if (video.duration && Number.isFinite(video.duration)) {
        metricsRef.current.duration = video.duration;
      }
      measure();
      const { targetTime: t } = applyVisuals(window.scrollY);
      curTime = t;
      seekVideoIfNeeded(curTime, video);
    };

    const onSeeked = () => {
      const diff = Math.abs(targetTime - video.currentTime);
      if (diff > 1 / 60) {
        seekVideoIfNeeded(isRecMode ? targetTime : curTime, video);
      }
    };

    video.addEventListener("loadedmetadata", onLoadedMetadata);
    video.addEventListener("seeked", onSeeked);

    if (video.readyState >= 1) {
      onLoadedMetadata();
    }

    // Wait for fonts before locking final strip/letters width measurements
    measure();
    applyVisuals(window.scrollY);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (destroyed) return;
        measure();
        applyVisuals(window.scrollY);
      });
    }

    const onResize = () => {
      measure();
      applyVisuals(window.scrollY);
    };
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("orientationchange", onResize, { passive: true });

    // Deterministic recorder mode (?rec=1)
    let recAnim: Animation | null = null;
    const applyRecTime = (videoEl: HTMLVideoElement | null, tSec: number): number => {
      const m = metricsRef.current;
      const maxScroll = Math.max(0, m.totalH - m.vh);
      const p = evalRecProgress(tSec);
      const dt = 0.02;
      const pPrev = evalRecProgress(Math.max(0, tSec - dt));
      const pNext = evalRecProgress(Math.min(REC_DURATION_SEC, tSec + dt));
      const dpdt = (pNext - pPrev) / Math.max(1e-4, Math.min(REC_DURATION_SEC, tSec + dt) - Math.max(0, tSec - dt));

      const y = p * maxScroll;
      window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior });

      const { targetTime: clipTarget } = applyVisuals(y);
      curTime = clipTarget;

      const scriptedKmh = (Math.abs(dpdt) * maxScroll) / 32;
      setSpeedDisplay(scriptedKmh);

      const activeVideo = videoEl || video;
      if (activeVideo) {
        seekVideoIfNeeded(clipTarget, activeVideo);
      }
      return clipTarget;
    };

    window.__recTime = applyRecTime;

    if (isRecMode) {
      // 11s Web Animation progress driver with hold at 0..4%, cubic-bezier 4..96%, hold 96..100%
      recAnim = track.animate(
        [
          { offset: 0, opacity: 1 },
          { offset: 0.04, opacity: 1, easing: "cubic-bezier(0.4, 0.05, 0.55, 0.95)" },
          { offset: 0.96, opacity: 1 },
          { offset: 1, opacity: 1 },
        ],
        {
          duration: REC_DURATION_SEC * 1000,
          fill: "forwards",
          iterations: 1,
        }
      );

      const recTick = () => {
        if (destroyed) return;
        const ct = typeof recAnim?.currentTime === "number" ? recAnim.currentTime : 0;
        if (recAnim && recAnim.playState === "running") {
          applyRecTime(video, ct / 1000);
          rafId = requestAnimationFrame(recTick);
        }
      };
      rafId = requestAnimationFrame(recTick);
    } else {
      const tick = (now: number) => {
        if (destroyed) return;
        const dtSec = Math.max(0.008, Math.min(0.1, (now - lastTs) / 1000));
        lastTs = now;

        const sy = window.scrollY;
        const dy = Math.abs(sy - lastScrollY);
        lastScrollY = sy;

        const rawSpeed = dy / dtSec / 32;
        smoothSpeed += (rawSpeed - smoothSpeed) * (rawSpeed > smoothSpeed ? 0.2 : 0.12);
        if (smoothSpeed < 0.25) smoothSpeed = 0;
        setSpeedDisplay(smoothSpeed);

        applyVisuals(sy);

        if (prefersReduced) {
          curTime = targetTime;
        } else {
          curTime += (targetTime - curTime) * 0.2;
        }

        seekVideoIfNeeded(curTime, video);
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      destroyed = true;
      cancelAnimationFrame(rafId);
      if (recAnim) recAnim.cancel();
      delete window.__recTime;
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
      video.removeEventListener("loadedmetadata", onLoadedMetadata);
      video.removeEventListener("seeked", onSeeked);
    };
  }, [videoSrc]);

  const scrollToMilestone = useCallback((target: "top" | "overview" | number) => {
    const m = metricsRef.current;
    const aPx = A_VIEWPORTS * m.vh;
    const bPx = m.bViewports * m.vh;
    let y = 0;
    if (target === "top") {
      y = 0;
    } else if (target === "overview") {
      y = aPx + bPx * 0.14;
    } else {
      y = aPx + bPx * clamp(target, 0, 1);
    }
    window.scrollTo({ top: y, behavior: "smooth" });
  }, []);

  const handleServicesPill = useCallback(() => {
    const m = metricsRef.current;
    const aPx = A_VIEWPORTS * m.vh;
    const bPx = m.bViewports * m.vh;
    const current = window.scrollY;
    if (current < aPx + bPx * 0.1) {
      window.scrollTo({ top: aPx + bPx * 0.2, behavior: "smooth" });
    } else {
      const next = Math.min(aPx + bPx, current + bPx * 0.22);
      window.scrollTo({ top: next, behavior: "smooth" });
    }
  }, []);

  const openInquiryFor = useCallback((serviceLabel?: string) => {
    if (serviceLabel) setInquiryService(serviceLabel);
    setInquiryOpen(true);
  }, []);

  return (
    <>
      {/* Full-page animated scroll progress bar */}
      <div className="truk-progress" aria-hidden="true">
        <div className="truk-progress-bar" ref={progressRef} />
      </div>

      <main className="truk-track" ref={trackRef}>
      {/* Absolute top nav — scrolls away with page */}
      <header className="truk-nav">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            scrollToMilestone("top");
          }}
          className="truk-brand"
        >
          Truk transport
        </a>

        <div className="truk-nav-links">
          <button
            type="button"
            className="truk-nav-link"
            onClick={() => setMenuOpen(true)}
          >
            → Menyu
          </button>
          <button
            type="button"
            className="truk-nav-link truk-nav-follow"
            onClick={() => setFollowOpen(true)}
          >
            Kuzatish
          </button>
          <button
            type="button"
            className="truk-pill-btn"
            onClick={() => openInquiryFor()}
          >
            Hamkorlik
          </button>
        </div>
      </header>

      {/* Sticky full-viewport scene */}
      <div className="truk-scene" ref={sceneRef} id="top">
        {/* Layer 1: Scrubbed handling video — never played, no opacity transitions */}
        <video
          ref={videoRef}
          className="truk-video"
          src={videoSrc}
          poster={POSTER_URL}
          muted
          playsInline
          preload="auto"
          aria-hidden="true"
        />

        {/* Layer 2: Giant light-grey letters behind the truck via mix-blend-mode: darken */}
        <div className="truk-giant" ref={giantRef} aria-hidden="true">
          XIZMATLARIMIZ
        </div>

        {/* Layer 3: Scroll-speed readout */}
        <div className="truk-speed" ref={speedRef} aria-live="off">
          00 KM/S
        </div>

        {/* Opening scroll-down cue (fades smoothly away once scrolling starts) */}
        <div className="truk-scroll-cue" ref={scrollCueRef} aria-hidden="true">
          <span>Pastga aylantiring</span>
          <span className="truk-scroll-arrow">↓</span>
        </div>

        {/* Layer 4: Dark band area holding horizontal strip and outline pill */}
        <div className="truk-band">
          <div className="truk-strip" ref={stripRef}>
            <div className="truk-lead">
              <h1 className="truk-headline">
                Yukingiz uchun
                <br />
                barcha xizmatlar.
                <br />
                <span className="is-cobalt">Bitta guruhda.</span>
              </h1>
              <div className="truk-lead-copy">
                <p>
                  Havodan dengizgacha, bojxona rasmiylashtiruvidan so‘nggi
                  manzilgacha — har bir logistika yo‘nalishida ko‘p yillik
                  tajriba.
                </p>
                <p>
                  Yagona integratsiyalashgan tarmoq — bitta hamkor, bitta aloqa
                  nuqtasi va jo‘natishdan yetkazishgacha to‘liq nazorat.
                </p>
              </div>
            </div>

            <div className="truk-cards">
              {SERVICE_CARDS.map((card, index) => (
                <button
                  key={card.id}
                  type="button"
                  ref={(el) => {
                    cardRefs.current[index] = el;
                  }}
                  className="truk-card"
                  onClick={() => openInquiryFor(card.label)}
                  aria-label={`${card.label} — narx so‘rash`}
                >
                  <ServiceIcon id={card.id} className="truk-card-icon" />
                  <h2 className="truk-card-title truk-card-reveal">
                    {card.line1}
                    <br />
                    {card.line2}
                  </h2>
                  <p className="truk-card-body truk-card-reveal">{card.body}</p>
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            className="truk-services-pill"
            onClick={handleServicesPill}
          >
            Xizmatlarimiz
          </button>
        </div>
      </div>

      <MenuDrawer
        open={menuOpen}
        services={menuServices}
        onClose={() => setMenuOpen(false)}
        onJump={scrollToMilestone}
        onOpenInquiry={openInquiryFor}
      />

        <FollowDrawer open={followOpen} onClose={() => setFollowOpen(false)} />

        <InquiryDrawer
          open={inquiryOpen}
          initialService={inquiryService}
          services={menuServices}
          onClose={() => setInquiryOpen(false)}
        />
      </main>

      <HighwayDivider tone="dark" label="3D KONTEYNER DEPO" />

      <ContainerDepot
        onOpenInquiry={openInquiryFor}
        onScrollTop={() => scrollToMilestone("top")}
      />

      <HighwayDivider tone="dark" reverse label="TERMINAL VIDEO LAVHASI" />

      <VideoShowcase
        videoSrc={videoSrc}
        posterUrl={POSTER_URL}
        onOpenInquiry={openInquiryFor}
      />

      <HighwayDivider tone="light" label="NARX KALKULYATORI" />

      <FreightCalculator onRequestQuote={openInquiryFor} />

      <HighwayDivider tone="stone" reverse label="YEVROSIYO YO‘LAKLARI" />

      <CorridorMap onOpenInquiry={openInquiryFor} />

      <HighwayDivider tone="dark" label="3D GLOBAL GLOBUS" />

      <GlobalLogisticsGlobe />

      <HighwayDivider tone="dark" reverse label="YUK YO‘LI SIMULYATORI" />

      <CargoJourneyTracker onOpenInquiry={openInquiryFor} />

      <HighwayDivider tone="dark" reverse label="6 BOSQICHLI JARAYON" />

      <ProcessTimeline />

      <HighwayDivider tone="light" reverse label="AVTOPARK VA KONTEYNERLAR" />

      <FleetShowcase onOpenInquiry={openInquiryFor} />

      <ResultsAndFaq
        onOpenInquiry={openInquiryFor}
        onJumpDepot={() =>
          document.getElementById("depot")?.scrollIntoView({ behavior: "smooth" })
        }
      />

      <AnimatedFooter
        services={SERVICE_CARDS.map((s) => ({ id: s.id, label: s.label }))}
        onOpenInquiry={openInquiryFor}
        onJumpTop={() => scrollToMilestone("top")}
        onJumpOverview={() => scrollToMilestone("overview")}
        onJumpDepot={() =>
          document.getElementById("depot")?.scrollIntoView({ behavior: "smooth" })
        }
      />

      <SectionRail />
      <ScrollTopOrb />
    </>
  );
}
