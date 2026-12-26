import { FormEvent, useEffect, useState } from "react";
import { ArrowRight, Check, Copy, X } from "lucide-react";

export type ServiceOption = {
  id: string;
  label: string;
  jumpRatio: number;
};

interface MenuDrawerProps {
  open: boolean;
  services: ServiceOption[];
  onClose: () => void;
  onJump: (target: "top" | "overview" | number) => void;
  onOpenInquiry: (service?: string) => void;
}

export function MenuDrawer({
  open,
  services,
  onClose,
  onJump,
  onOpenInquiry,
}: MenuDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="truk-overlay-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Sayt menyusi"
      onClick={onClose}
    >
      <div className="truk-drawer" onClick={(e) => e.stopPropagation()}>
        <div>
          <div className="flex items-center justify-between pb-6 border-b border-white/15">
            <span
              className="text-xl font-semibold tracking-tight text-white"
              style={{ fontFamily: "var(--font-body)" }}
            >
              Truk transport
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Menyuni yopish"
              className="w-10 h-10 rounded-full border border-white/25 inline-flex items-center justify-center text-white hover:bg-white hover:text-[#111] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="mt-8 flex flex-col">
            <button
              type="button"
              onClick={() => {
                onJump("top");
                onClose();
              }}
              className="group flex items-center justify-between py-4 border-b border-white/12 text-left text-white hover:text-[#2f63ff] transition-colors cursor-pointer"
            >
              <span
                className="text-3xl uppercase leading-none"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Yuklash
              </span>
              <span className="text-xs font-mono text-white/50 group-hover:text-[#2f63ff] tabular-nums">
                01
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onJump("overview");
                onClose();
              }}
              className="group flex items-center justify-between py-4 border-b border-white/12 text-left text-white hover:text-[#2f63ff] transition-colors cursor-pointer"
            >
              <span
                className="text-3xl uppercase leading-none"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Umumiy
              </span>
              <span className="text-xs font-mono text-white/50 group-hover:text-[#2f63ff] tabular-nums">
                02
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                document.getElementById("depot")?.scrollIntoView({ behavior: "smooth" });
              }}
              className="group flex items-center justify-between py-4 border-b border-white/12 text-left text-white hover:text-[#2f63ff] transition-colors cursor-pointer"
            >
              <span
                className="text-3xl uppercase leading-none"
                style={{ fontFamily: "var(--font-display)" }}
              >
                3D Depo
              </span>
              <span className="text-xs font-mono text-white/50 group-hover:text-[#2f63ff] tabular-nums">
                03
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                document.getElementById("video-reel")?.scrollIntoView({ behavior: "smooth" });
              }}
              className="group flex items-center justify-between py-3.5 border-b border-white/12 text-left text-white hover:text-[#2f63ff] transition-colors cursor-pointer"
            >
              <span
                className="text-2xl uppercase leading-none"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Video lavha
              </span>
              <span className="text-xs font-mono text-white/50 group-hover:text-[#2f63ff] tabular-nums">
                04
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                document.getElementById("kalkulyator")?.scrollIntoView({ behavior: "smooth" });
              }}
              className="group flex items-center justify-between py-3.5 border-b border-white/12 text-left text-white hover:text-[#2f63ff] transition-colors cursor-pointer"
            >
              <span
                className="text-2xl uppercase leading-none"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Kalkulyator
              </span>
              <span className="text-xs font-mono text-white/50 group-hover:text-[#2f63ff] tabular-nums">
                05
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                document.getElementById("marshrutlar")?.scrollIntoView({ behavior: "smooth" });
              }}
              className="group flex items-center justify-between py-3.5 border-b border-white/12 text-left text-white hover:text-[#2f63ff] transition-colors cursor-pointer"
            >
              <span
                className="text-2xl uppercase leading-none"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Yo‘laklar
              </span>
              <span className="text-xs font-mono text-white/50 group-hover:text-[#2f63ff] tabular-nums">
                06
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                document.getElementById("globus")?.scrollIntoView({ behavior: "smooth" });
              }}
              className="group flex items-center justify-between py-3.5 border-b border-white/12 text-left text-white hover:text-[#2f63ff] transition-colors cursor-pointer"
            >
              <span
                className="text-2xl uppercase leading-none"
                style={{ fontFamily: "var(--font-display)" }}
              >
                3D Globus
              </span>
              <span className="text-xs font-mono text-white/50 group-hover:text-[#2f63ff] tabular-nums">
                07
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                document.getElementById("kuzatuv")?.scrollIntoView({ behavior: "smooth" });
              }}
              className="group flex items-center justify-between py-3.5 border-b border-white/12 text-left text-white hover:text-[#2f63ff] transition-colors cursor-pointer"
            >
              <span
                className="text-2xl uppercase leading-none"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Kuzatuv
              </span>
              <span className="text-xs font-mono text-white/50 group-hover:text-[#2f63ff] tabular-nums">
                08
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                document.getElementById("flot")?.scrollIntoView({ behavior: "smooth" });
              }}
              className="group flex items-center justify-between py-3.5 border-b border-white/12 text-left text-white hover:text-[#2f63ff] transition-colors cursor-pointer"
            >
              <span
                className="text-2xl uppercase leading-none"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Avtopark
              </span>
              <span className="text-xs font-mono text-white/50 group-hover:text-[#2f63ff] tabular-nums">
                09
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                document.getElementById("aloqa")?.scrollIntoView({ behavior: "smooth" });
              }}
              className="group flex items-center justify-between py-3.5 border-b border-white/12 text-left text-white hover:text-[#2f63ff] transition-colors cursor-pointer"
            >
              <span
                className="text-2xl uppercase leading-none"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Aloqa
              </span>
              <span className="text-xs font-mono text-white/50 group-hover:text-[#2f63ff] tabular-nums">
                10
              </span>
            </button>

            <div className="pt-6 pb-2 text-xs text-white/45 tracking-wide">
              Logistika yo‘nalishlari
            </div>

            {services.map((svc, idx) => (
              <button
                key={svc.id}
                type="button"
                onClick={() => {
                  onJump(svc.jumpRatio);
                  onClose();
                }}
                className="group flex items-center justify-between py-3 border-b border-white/10 text-left text-white/85 hover:text-white transition-colors cursor-pointer"
              >
                <span className="text-sm font-medium">{svc.label}</span>
                <span className="inline-flex items-center gap-2 text-xs font-mono text-white/40 group-hover:text-[#2f63ff] tabular-nums">
                  {String(idx + 1).padStart(2, "0")}
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            ))}
          </nav>
        </div>

        <div className="pt-8 mt-8 border-t border-white/12 flex flex-col gap-4">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenInquiry();
            }}
            className="w-full h-11 rounded-full border border-white bg-white text-[#111] text-[11px] font-medium uppercase tracking-[0.1em] hover:bg-[#2f63ff] hover:border-[#2f63ff] hover:text-white transition-colors cursor-pointer"
          >
            Hamkorlik qilish
          </button>
          <div className="text-xs text-white/60 leading-relaxed">
            <div>Bu sayt sotiladi — Aloqa:</div>
            <div className="mt-1 font-mono text-white/90 tabular-nums">+998978601413</div>
            <div className="font-mono text-white/90">akbarislomxonov9@gmail.com</div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface FollowDrawerProps {
  open: boolean;
  onClose: () => void;
}

const CHANNELS = [
  { name: "Telegram", handle: "@truktransport_uz" },
  { name: "Instagram", handle: "@truk.transport" },
  { name: "LinkedIn", handle: "@truktransport" },
];

export function FollowDrawer({ open, onClose }: FollowDrawerProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const copyValue = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Fallback ignored in restricted clipboard environments
    }
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 1800);
  };

  return (
    <div
      className="truk-overlay-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Truk transportni kuzatish"
      onClick={onClose}
    >
      <div
        className="truk-drawer truk-drawer-light"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <div className="flex items-center justify-between pb-6 border-b border-black/10">
            <span
              className="text-3xl uppercase leading-none text-[#111]"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Kuzatish
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Kuzatish oynasini yopish"
              className="w-10 h-10 rounded-full border border-black/20 inline-flex items-center justify-center text-[#111] hover:bg-[#111] hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="mt-6 text-sm leading-relaxed text-black/65">
            Haftalik savdo yo‘nalishlari, port yangiliklari va yirik loyiha
            jo‘natmalarini Truk transport sahifalarida kuzatib boring.
          </p>

          <div className="mt-8 flex flex-col border-t border-black/10">
            {CHANNELS.map((ch) => (
              <div
                key={ch.name}
                className="flex items-center justify-between py-4 border-b border-black/10"
              >
                <div>
                  <div className="text-sm font-medium text-[#111]">{ch.name}</div>
                  <div className="text-xs font-mono text-black/50 mt-0.5">
                    {ch.handle}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => copyValue(ch.name, ch.handle)}
                  className="h-9 px-3.5 rounded-full border border-black/20 inline-flex items-center gap-1.5 text-[11px] font-medium text-[#111] hover:bg-[#111] hover:text-white transition-colors cursor-pointer"
                >
                  {copiedKey === ch.name ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Nusxalandi
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Nusxalash
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-6 border-t border-black/10">
          <button
            type="button"
            onClick={() => copyValue("site", window.location.href)}
            className="w-full h-11 rounded-full border border-[#111] inline-flex items-center justify-center gap-2 text-[11px] font-medium uppercase tracking-[0.1em] text-[#111] hover:bg-[#111] hover:text-white transition-colors cursor-pointer"
          >
            {copiedKey === "site" ? (
              <>
                <Check className="w-3.5 h-3.5" />
                Havola nusxalandi
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Sahifa havolasini nusxalash
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

interface InquiryDrawerProps {
  open: boolean;
  initialService: string;
  services: ServiceOption[];
  onClose: () => void;
}

export function InquiryDrawer({
  open,
  initialService,
  services,
  onClose,
}: InquiryDrawerProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [service, setService] = useState(initialService || "Havo yuklari");
  const [details, setDetails] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (open) {
      setService(initialService || services[0]?.label || "Havo yuklari");
      setError(null);
      setSubmitted(false);
    }
  }, [open, initialService, services]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    if (!trimmedName) {
      setError("Iltimos, ismingizni kiriting.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Iltimos, to‘g‘ri elektron pochta kiriting.");
      return;
    }
    if (details.trim().length < 6) {
      setError("Iltimos, yo‘nalish yoki yuk tafsilotlarini yozing.");
      return;
    }
    setError(null);
    setSubmitted(true);
  };

  return (
    <div
      className="truk-overlay-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Truk transport bilan hamkorlik"
      onClick={onClose}
    >
      <div className="truk-drawer" onClick={(e) => e.stopPropagation()}>
        <div>
          <div className="flex items-center justify-between pb-6 border-b border-white/15">
            <h2
              className="m-0 text-3xl uppercase leading-none text-white"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Hamkorlik <span className="text-[#2f63ff]">qiling</span>
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="So‘rov oynasini yopish"
              className="w-10 h-10 rounded-full border border-white/25 inline-flex items-center justify-center text-white hover:bg-white hover:text-[#111] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {submitted ? (
            <div className="mt-10">
              <div className="w-11 h-11 rounded-full bg-[#2f63ff] text-white inline-flex items-center justify-center">
                <Check className="w-5 h-5" />
              </div>
              <h3
                className="mt-6 text-2xl uppercase text-white leading-tight"
                style={{ fontFamily: "var(--font-display)" }}
              >
                So‘rov qabul qilindi
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-white/65">
                Rahmat, {name.trim()}. {service} bo‘limimiz so‘rovingizni ro‘yxatga
                oldi va {email.trim()} manziliga bir ish kuni ichida javob beradi.
              </p>
              <button
                type="button"
                onClick={() => {
                  setName("");
                  setEmail("");
                  setDetails("");
                  setSubmitted(false);
                  onClose();
                }}
                className="mt-8 h-11 px-7 rounded-full border border-white text-white text-[11px] font-medium uppercase tracking-[0.1em] hover:bg-white hover:text-[#111] transition-colors cursor-pointer"
              >
                Tayyor
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-5" noValidate>
              <label className="flex flex-col gap-2">
                <span className="text-xs text-white/60">To‘liq ism</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aziz Karimov"
                  className="h-11 px-3.5 bg-transparent border border-white/20 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[#2f63ff]"
                />
              </label>

              <label className="flex flex-col gap-2">
                <span className="text-xs text-white/60">Ish elektron pochtasi</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="aziz@kompaniya.uz"
                  className="h-11 px-3.5 bg-transparent border border-white/20 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[#2f63ff]"
                />
              </label>

              <label className="flex flex-col gap-2">
                <span className="text-xs text-white/60">Xizmat turi</span>
                <select
                  value={service}
                  onChange={(e) => setService(e.target.value)}
                  className="h-11 px-3.5 bg-[#111] border border-white/20 text-sm text-white focus:outline-none focus:border-[#2f63ff]"
                >
                  {services.map((s) => (
                    <option key={s.id} value={s.label}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-2">
                <span className="text-xs text-white/60">Yo‘nalish va yuk tafsilotlari</span>
                <textarea
                  rows={4}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Qayerdan, qayerga, konteyner soni yoki og‘irlik, jo‘natish muddati."
                  className="p-3.5 bg-transparent border border-white/20 text-sm text-white placeholder:text-white/30 resize-none focus:outline-none focus:border-[#2f63ff]"
                />
              </label>

              {error ? (
                <p className="m-0 text-xs text-[#7da0ff]" role="alert">
                  {error}
                </p>
              ) : null}

              <button
                type="submit"
                className="mt-2 h-11 rounded-full border border-white bg-white text-[#111] text-[11px] font-medium uppercase tracking-[0.1em] hover:bg-[#2f63ff] hover:border-[#2f63ff] hover:text-white transition-colors cursor-pointer"
              >
                Narx so‘rovini yuborish
              </button>
            </form>
          )}
        </div>

        <div className="pt-6 mt-8 border-t border-white/12 text-xs text-white/45">
          Bitta hamkor, bitta aloqa nuqtasi — manbadan manzilgacha.
        </div>
      </div>
    </div>
  );
}
