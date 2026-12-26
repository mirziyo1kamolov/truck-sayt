import { useEffect, useRef, useState } from "react";
import { Pause, Play, ArrowUpRight } from "lucide-react";
import { CountUp, Reveal, useInView } from "./ScrollReveal";

interface VideoShowcaseProps {
  videoSrc: string;
  posterUrl: string;
  onOpenInquiry: (service?: string) => void;
}

const CHAPTERS = [
  { label: "Ko‘tarish", time: 0.2 },
  { label: "Burilish", time: 1.35 },
  { label: "Yuklash", time: 2.35 },
  { label: "Uzoqlashish", time: 3.45 },
];

const SPEEDS = [0.5, 1, 1.5];

const STATS = [
  { value: 14, suffix: "+", label: "Yillik tajriba", detail: "Xalqaro yuk tashish bozorida" },
  { value: 320, suffix: "+", label: "Texnika birligi", detail: "Fura, refrijerator va reach-stacker" },
  { value: 48, suffix: "", label: "Mamlakat", detail: "Yevropa va Osiyo yo‘nalishlari" },
  { value: 99.2, suffix: "%", decimals: 1, label: "O‘z vaqtida", detail: "2025-yilgi yetkazish ko‘rsatkichi" },
];

export function VideoShowcase({
  videoSrc,
  posterUrl,
  onOpenInquiry,
}: VideoShowcaseProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const reelVideoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<number>(1);
  const [progress, setProgress] = useState(0);
  const { ref: statsRef, inView: statsVisible } = useInView(0.25);

  // Smooth scroll-linked cinematic frame scale + subtle parallax
  useEffect(() => {
    const section = sectionRef.current;
    const frame = frameRef.current;
    if (!section || !frame) return;

    const prefersReduced =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    let raf = 0;
    const update = () => {
      raf = 0;
      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const norm = Math.max(0, Math.min(1, (vh - rect.top) / (vh + rect.height)));
      const scale = 0.92 + Math.sin(norm * Math.PI) * 0.08;
      const shiftY = (0.5 - norm) * 32;
      const tiltX = Math.max(-2.5, Math.min(8, (0.48 - norm) * 18));
      frame.style.transform = `perspective(1200px) translate3d(0, ${shiftY.toFixed(1)}px, 0) rotateX(${tiltX.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // Playback rate & progress tracking
  useEffect(() => {
    const v = reelVideoRef.current;
    if (!v) return;
    v.playbackRate = speed;
  }, [speed]);

  useEffect(() => {
    const v = reelVideoRef.current;
    if (!v) return;

    const onTime = () => {
      if (v.duration && Number.isFinite(v.duration)) {
        setProgress((v.currentTime / v.duration) * 100);
      }
    };
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);

    v.addEventListener("timeupdate", onTime);
    v.addEventListener("play", onPlay);
    v.addEventListener("pause", onPause);
    return () => {
      v.removeEventListener("timeupdate", onTime);
      v.removeEventListener("play", onPlay);
      v.removeEventListener("pause", onPause);
    };
  }, [videoSrc]);

  const togglePlay = () => {
    const v = reelVideoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => {});
    } else {
      v.pause();
    }
  };

  const seekToChapter = (timeSec: number) => {
    const v = reelVideoRef.current;
    if (!v) return;
    try {
      v.currentTime = timeSec;
      if (v.paused) v.play().catch(() => {});
    } catch {
      // Ignore if metadata hasn't settled
    }
  };

  return (
    <section
      id="video-reel"
      ref={sectionRef}
      className="tk-reel"
      aria-label="Konteyner yuklash video lavhasi"
    >
      <div className="tk-container">
        <div className="tk-reel-head">
          <Reveal>
            <p className="tk-kicker">Terminal operatsiyalari · 24 kadr/s</p>
            <h2 className="tk-h2 tk-h2-light">
              Konteyner qo‘ygich <span className="tk-accent-cobalt">harakatda</span>
            </h2>
          </Reveal>
          <Reveal delay={100} className="tk-reel-copy">
            <p>
              Reach-stacker kranimiz 20 va 40 futlik konteynerlarni shtabeldan
              olib, yarim-tirkamaga millimetr aniqligida joylashtiradi. Quyidagi
              video lavhani real vaqtda boshqarib ko‘ring.
            </p>
            <button
              type="button"
              className="tk-link-cta"
              onClick={() => onOpenInquiry("Loyiha yuklari")}
            >
              Terminal xizmatini buyurtma qilish
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </Reveal>
        </div>

        {/* Full-bleed kinetic auto-playing container-placer video */}
        <div className="tk-reel-stage">
          <div ref={frameRef} className="tk-reel-frame">
            <video
              ref={reelVideoRef}
              className="tk-reel-video"
              src={videoSrc}
              poster={posterUrl}
              autoPlay
              loop
              muted
              playsInline
              preload="auto"
            />
            <div className="tk-reel-scrim" aria-hidden="true" />

            <div className="tk-reel-bar">
              <button
                type="button"
                className="tk-reel-play"
                onClick={togglePlay}
                aria-label={playing ? "Videoni to‘xtatish" : "Videoni ijro etish"}
              >
                {playing ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pauza</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>Ijro</span>
                  </>
                )}
              </button>

              <div className="tk-reel-chapters" role="group" aria-label="Video bosqichlari">
                {CHAPTERS.map((ch) => (
                  <button
                    key={ch.label}
                    type="button"
                    className="tk-reel-chip"
                    onClick={() => seekToChapter(ch.time)}
                  >
                    {ch.label}
                  </button>
                ))}
              </div>

              <div className="tk-reel-speeds" role="group" aria-label="Video tezligi">
                {SPEEDS.map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    className={`tk-reel-speed${speed === sp ? " is-active" : ""}`}
                    onClick={() => setSpeed(sp)}
                  >
                    {sp}×
                  </button>
                ))}
              </div>
            </div>

            <div className="tk-reel-progress" aria-hidden="true">
              <div
                className="tk-reel-progress-fill"
                style={{ transform: `scaleX(${(progress / 100).toFixed(4)})` }}
              />
            </div>
          </div>
        </div>

        {/* Full-width 4-column animated proof metrics strip */}
        <div ref={statsRef} className="tk-stats-grid">
          {STATS.map((item, idx) => (
            <div
              key={item.label}
              className={`tk-stat-cell truk-rev truk-rev-up${statsVisible ? " is-visible" : ""}`}
              style={{ ["--rv-delay" as string]: `${idx * 90}ms` }}
            >
              <div className="tk-stat-num">
                <CountUp
                  end={item.value}
                  suffix={item.suffix}
                  decimals={item.decimals ?? 0}
                  active={statsVisible}
                />
              </div>
              <div className="tk-stat-label">{item.label}</div>
              <div className="tk-stat-detail">{item.detail}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Alternating dual kinetic marquee bands */}
      <div className="tk-dual-marquee" aria-hidden="true">
        <div className="tk-marquee-row">
          <div className="tk-marquee-track is-left">
            {[
              "REACH-STACKER TERMINAL",
              "20FT / 40FT KONTEYNER",
              "TEMIR YO‘L VA AVTO",
              "BOJXONA KAFOLATI",
              "REACH-STACKER TERMINAL",
              "20FT / 40FT KONTEYNER",
              "TEMIR YO‘L VA AVTO",
              "BOJXONA KAFOLATI",
            ].map((txt, i) => (
              <span key={`a-${i}`} className="tk-marquee-word">
                {txt}
                <span className="tk-marquee-sep">/</span>
              </span>
            ))}
          </div>
        </div>
        <div className="tk-marquee-row is-offset">
          <div className="tk-marquee-track is-right">
            {[
              "TOSHKENT — ISTANBUL",
              "YIVU — TOSHKENT",
              "BOKU — GAMBURG",
              "24/7 DISPETCHER",
              "TOSHKENT — ISTANBUL",
              "YIVU — TOSHKENT",
              "BOKU — GAMBURG",
              "24/7 DISPETCHER",
            ].map((txt, i) => (
              <span key={`b-${i}`} className="tk-marquee-word is-stroke">
                {txt}
                <span className="tk-marquee-sep">·</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
