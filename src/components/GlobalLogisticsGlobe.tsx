import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Pause, Play, RotateCcw } from "lucide-react";
import {
  buildGlobeScene,
  type GlobeController,
  type GlobeRegionId,
} from "../globe/buildGlobeScene";

const REGIONS: { id: GlobeRegionId; label: string }[] = [
  { id: "tashkent", label: "Toshkent" },
  { id: "europe", label: "Yevropa" },
  { id: "asia", label: "Osiyo" },
  { id: "mideast", label: "Yaqin Sharq" },
];

export function GlobalLogisticsGlobe() {
  const hostRef = useRef<HTMLDivElement>(null);
  const ctrlRef = useRef<GlobeController | null>(null);
  const [region, setRegion] = useState<GlobeRegionId>("tashkent");
  const [autoRotate, setAutoRotate] = useState(true);
  const [dockOpen, setDockOpen] = useState(true);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    ctrlRef.current = buildGlobeScene(host);
    return () => {
      ctrlRef.current?.dispose();
      ctrlRef.current = null;
    };
  }, []);

  const pickRegion = (id: GlobeRegionId) => {
    setRegion(id);
    setAutoRotate(false);
    ctrlRef.current?.focusRegion(id);
  };

  const toggleRotate = () => {
    const next = !autoRotate;
    setAutoRotate(next);
    ctrlRef.current?.setAutoRotate(next);
  };

  const handleReset = () => {
    setRegion("tashkent");
    setAutoRotate(true);
    ctrlRef.current?.setAutoRotate(true);
    ctrlRef.current?.resetView();
  };

  return (
    <section
      id="globus"
      className="tk-globe"
      aria-label="Truk transport 3D global logistika globusi"
    >
      {/* Dedicated isolated WebGL canvas host */}
      <div ref={hostRef} className="tk-globe-canvas" />

      {/* Minimal top-left title overlay (zero occlusion in center) */}
      <div className="tk-globe-head">
        <p className="tk-globe-kicker">Haqiqiy 3D Yer · Bulutlar · Oy · Sichqoncha bilan aylantiring</p>
        <h2 className="tk-globe-title">
          Global <span>3D</span> marshrutlar
        </h2>
      </div>

      {/* Unified collapsible bottom control dock */}
      <div className={`tk-globe-dock-wrap${dockOpen ? "" : " is-collapsed"}`}>
        <button
          type="button"
          className="tk-globe-toggle"
          onClick={() => setDockOpen((v) => !v)}
          aria-expanded={dockOpen}
        >
          {dockOpen ? (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              <span>Yashirish</span>
            </>
          ) : (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              <span>Boshqaruv</span>
            </>
          )}
        </button>

        <div className="tk-globe-dock" role="toolbar" aria-label="3D globus boshqaruvi">
          <div className="tk-globe-regions">
            {REGIONS.map((r) => (
              <button
                key={r.id}
                type="button"
                className={`tk-globe-btn${region === r.id ? " is-active" : ""}`}
                onClick={() => pickRegion(r.id)}
              >
                {r.label}
              </button>
            ))}
          </div>

          <span className="tk-globe-sep" aria-hidden="true" />

          <div className="tk-globe-actions">
            <button
              type="button"
              className={`tk-globe-btn${autoRotate ? " is-active" : ""}`}
              onClick={toggleRotate}
            >
              {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>Aylanish</span>
            </button>
            <button
              type="button"
              className="tk-globe-btn"
              onClick={handleReset}
              aria-label="Asl holatga qaytarish"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Asl holat</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
