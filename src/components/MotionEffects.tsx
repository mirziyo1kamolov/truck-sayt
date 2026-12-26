import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUp } from "lucide-react";

interface TiltCardProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  style?: React.CSSProperties;
}

/** Smooth 3D pointer-tracking tilt card with subtle cursor-following specular sheen */
export function TiltCard({
  children,
  className = "",
  maxTilt = 7,
  style,
}: TiltCardProps) {
  const ref = useRef<HTMLDivElement>(null);

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || e.pointerType === "touch") return;
    const prefersReduced =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width);
    const py = (e.clientY - rect.top) / Math.max(1, rect.height);
    const rx = (0.5 - py) * 2 * maxTilt;
    const ry = (px - 0.5) * 2 * maxTilt;

    el.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
    el.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translate3d(0, -4px, 0)`;
    el.classList.add("is-tilting");
  };

  const handleLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.transform = "";
    el.classList.remove("is-tilting");
  };

  return (
    <div
      ref={ref}
      className={`tk-tilt${className ? ` ${className}` : ""}`}
      style={style}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
    >
      <span className="tk-tilt-glint" aria-hidden="true" />
      {children}
    </div>
  );
}

interface HighwayDividerProps {
  tone?: "dark" | "light" | "stone";
  reverse?: boolean;
  label?: string;
}

/** Animated highway transition ribbon between long-page chapters */
export function HighwayDivider({
  tone = "dark",
  reverse = false,
  label = "TRUK TRANSPORT",
}: HighwayDividerProps) {
  return (
    <div
      className={`tk-hwy tk-hwy-${tone}${reverse ? " is-rev" : ""}`}
      aria-hidden="true"
    >
      <div className="tk-hwy-dash" />
      <div className="tk-hwy-runner">
        <span className="tk-hwy-block" />
        <span className="tk-hwy-block is-cab" />
        <span className="tk-hwy-tag">{label}</span>
      </div>
    </div>
  );
}

/** Floating circular scroll-depth progress button that smoothly returns to top */
export function ScrollTopOrb() {
  const [pct, setPct] = useState(0);
  const [show, setShow] = useState(false);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const y = window.scrollY;
      setPct(Math.min(1, Math.max(0, y / max)));
      setShow(y > window.innerHeight * 0.85);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const r = 21;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - pct);

  return (
    <button
      type="button"
      className={`tk-orb${show ? " is-visible" : ""}`}
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label="Sahifaning tepasiga qaytish"
    >
      <svg viewBox="0 0 48 48" className="tk-orb-svg" aria-hidden="true">
        <circle cx="24" cy="24" r={r} className="tk-orb-track" />
        <circle
          cx="24"
          cy="24"
          r={r}
          className="tk-orb-fill"
          style={{
            strokeDasharray: `${c.toFixed(1)}`,
            strokeDashoffset: `${offset.toFixed(1)}`,
          }}
        />
      </svg>
      <ArrowUp className="w-4 h-4 tk-orb-icon" />
    </button>
  );
}
