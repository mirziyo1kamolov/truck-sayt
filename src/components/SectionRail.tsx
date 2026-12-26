import { useEffect, useState } from "react";

interface ChapterItem {
  id: string;
  label: string;
}

const CHAPTERS: ChapterItem[] = [
  { id: "top", label: "Bosh sahifa" },
  { id: "depot", label: "3D Depo" },
  { id: "video-reel", label: "Video lavha" },
  { id: "kalkulyator", label: "Kalkulyator" },
  { id: "marshrutlar", label: "Yo‘laklar" },
  { id: "globus", label: "3D Globus" },
  { id: "kuzatuv", label: "Kuzatuv" },
  { id: "jarayon", label: "Jarayon" },
  { id: "flot", label: "Avtopark" },
  { id: "natijalar", label: "Natijalar" },
  { id: "savollar", label: "Savollar" },
  { id: "aloqa", label: "Aloqa" },
];

export function SectionRail() {
  const [activeId, setActiveId] = useState<string>("top");
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > window.innerHeight * 0.6);

      const mid = window.scrollY + window.innerHeight * 0.42;
      let current = "top";
      for (const ch of CHAPTERS) {
        const el = document.getElementById(ch.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        const absTop = rect.top + window.scrollY;
        if (absTop <= mid) {
          current = ch.id;
        }
      }
      setActiveId(current);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const jumpTo = (id: string) => {
    if (id === "top") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <nav
      className={`truk-rail${visible ? " is-visible" : ""}`}
      aria-label="Sahifa bo‘limlari bo‘ylab o‘tish"
    >
      {CHAPTERS.map((ch) => {
        const active = activeId === ch.id;
        return (
          <button
            key={ch.id}
            type="button"
            onClick={() => jumpTo(ch.id)}
            className={`truk-rail-item${active ? " is-active" : ""}`}
            aria-label={ch.label}
            aria-current={active ? "location" : undefined}
          >
            <span className="truk-rail-label">{ch.label}</span>
            <span className="truk-rail-bar" />
          </button>
        );
      })}
    </nav>
  );
}
