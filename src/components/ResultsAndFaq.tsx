import { useState } from "react";
import { ArrowUpRight, Plus } from "lucide-react";
import { Reveal } from "./ScrollReveal";

interface ResultsAndFaqProps {
  onOpenInquiry: (service?: string) => void;
  onJumpDepot: () => void;
}

const CASES = [
  {
    index: "01",
    sector: "Tekstil eksporti · Toshkent → Istanbul",
    title: "Yillik eksport muddati 3.5 kunga qisqartirildi",
    summary:
      "Mavsumiy tekstil buyurtmalari uchun Boku orqali muntazam konteyner zanjiri qurildi. Oldindan bojxona tayyorlash hisobiga chegara kutishlari bartaraf etildi.",
    metric: "-3.5 kun",
    metricLabel: "O‘rtacha tranzit qisqarishi",
    secondary: "140 konteyner / yil",
    quote:
      "“Truk transport bilan o‘tgan yili birorta mavsumiy yetkazish kechikmadi. Har bir partiya bo‘yicha aniq hisobot oldik.”",
    author: "Jasur Alimov",
    role: "Logistika direktori, Orient Textile Group",
  },
  {
    index: "02",
    sector: "Sanoat uskunalari · Gamburg → Toshkent",
    title: "38 tonnalik negabarit stanok shikastsiz yetkazildi",
    summary:
      "Zavod liniyasi uchun maxsus ruxsatnomalar, past platformali tral va ikki mamlakatda kuzatuv guruhi bilan loyiha tashishi amalga oshirildi.",
    metric: "38 tonna",
    metricLabel: "Yagona negabarit birlik",
    secondary: "16 kunda eshikdan eshikkacha",
    quote:
      "“Muhandislik rejasi, bojxona va tushirish — barchasi bitta jamoa qo‘lida bo‘lgani katta xotirjamlik berdi.”",
    author: "Nodira Xasanova",
    role: "Ta’minot rahbari, AgroTech Toshkent",
  },
  {
    index: "03",
    sector: "Sovutilgan yuk · Toshkent ↔ Almati",
    title: "Harorat nazoratida 100% sifat saqlanishi",
    summary:
      "Dori-darmon va sovutilgan oziq-ovqat partiyalari real vaqt termodatchiklari o‘rnatilgan refrijerator furalarda tashildi.",
    metric: "24/7",
    metricLabel: "Harorat va marshrut nazorati",
    secondary: "±0.5°C aniqlik",
    quote:
      "“Har bir reys yakunida harorat grafigini olamiz — mijozlarimiz oldida sifatni isbotlash juda osonlashdi.”",
    author: "Bekzod Rustamov",
    role: "Operatsion direktor, MedLine Distribution",
  },
];

const FAQS = [
  {
    q: "Eng kichik yuk vazni yoki hajmi qancha bo‘lishi mumkin?",
    a: "Avto va havo yig‘ma yuklarida (LTL) 50 kg dan boshlab qabul qilamiz. To‘liq fura (FTL) yoki konteyner (FCL) uchun minimal chegara talab qilinmaydi — ehtiyojingizga mos tarif tanlanadi.",
  },
  {
    q: "Bojxona rasmiylashtiruvini o‘zingiz bajarasizmi?",
    a: "Ha, litsenziyali bojxona brokerlarimiz TIF TN kodlari, sertifikatlar, import va eksport deklaratsiyalarini to‘liq rasmiylashtiradi.",
  },
  {
    q: "Yukim yo‘lda sug‘urtalanadimi?",
    a: "Barcha yuklar ixtiyoriy yoki majburiy kargo sug‘urtasi bilan himoyalanadi. Sug‘urta qiymati odatda yuk qiymatining 0.15%–0.35% qismini tashkil etadi.",
  },
  {
    q: "Yukim qayerdaligini qanday kuzataman?",
    a: "Har bir buyurtmaga shaxsiy dispetcher biriktiriladi. GPS koordinatalari va chegara bosqichlari bo‘yicha kunlik hisobot Telegram yoki elektron pochta orqali yuboriladi.",
  },
  {
    q: "To‘lov qanday amalga oshiriladi?",
    a: "Yuridik shaxslar uchun pul o‘tkazmasi (so‘m, AQSh dollari yoki yevro) orqali ishlaymiz. Doimiy mijozlar uchun bosqichma-bosqich to‘lov shartlari mavjud.",
  },
  {
    q: "Shoshilinch yukni necha soat ichida olib ketasiz?",
    a: "Toshkent va yirik viloyat markazlarida bo‘sh fura yoki konteyner 3–6 soat ichida yuklash manziliga yetib boradi. Xalqaro avia-yuklar uchun shu kunning o‘zida bron ochiladi.",
  },
];

export function ResultsAndFaq({ onOpenInquiry, onJumpDepot }: ResultsAndFaqProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <>
      {/* Case studies & testimonials */}
      <section
        id="natijalar"
        className="tk-section tk-bg-stone"
        aria-label="Mijozlar natijalari va loyihalar"
      >
        <div className="tk-container">
          <div className="tk-split-head">
            <Reveal>
              <p className="tk-kicker is-dark">Amaliy natijalar · 2025</p>
              <h2 className="tk-h2">
                Raqamlar bilan <span className="tk-accent-terra">isbotlangan</span> sifat
              </h2>
            </Reveal>
            <Reveal delay={100}>
              <p className="tk-lead-text">
                Har bir yirik tashish ortida aniq reja, chegarada kutishsiz
                o‘tish va mijoz biznesi uchun tejalgan kunlar turadi.
              </p>
            </Reveal>
          </div>

          <div className="tk-cases-list">
            {CASES.map((item, idx) => (
              <Reveal key={item.index} delay={idx * 90}>
                <article className="tk-case-row">
                  <div className="tk-case-left">
                    <div className="tk-case-meta">
                      <span className="tabular-nums">{item.index}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.sector}</span>
                    </div>
                    <h3 className="tk-case-title">{item.title}</h3>
                    <p className="tk-case-summary">{item.summary}</p>
                    <blockquote className="tk-case-quote">
                      <p>{item.quote}</p>
                      <footer>
                        <strong>{item.author}</strong> — {item.role}
                      </footer>
                    </blockquote>
                  </div>

                  <div className="tk-case-metric">
                    <div className="tk-case-big tabular-nums">{item.metric}</div>
                    <div className="tk-case-mlabel">{item.metricLabel}</div>
                    <div className="tk-case-sec">{item.secondary}</div>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Smooth animated FAQ accordion */}
      <section
        id="savollar"
        className="tk-section tk-bg-white"
        aria-label="Ko‘p so‘raladigan savollar"
      >
        <div className="tk-container tk-faq-grid">
          <div className="tk-faq-side">
            <Reveal>
              <p className="tk-kicker is-dark">Savol-javob</p>
              <h2 className="tk-h2">
                Tez-tez so‘raladigan <span className="tk-accent-cobalt">savollar</span>
              </h2>
              <p className="tk-lead-text">
                Javob topa olmadingizmi? Dispetcherlarimiz 24 soat davomida
                savolingizga aniqlik kiritib beradi.
              </p>
              <button
                type="button"
                className="tk-dark-cta"
                onClick={() => onOpenInquiry()}
              >
                Savol yuborish
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </Reveal>
          </div>

          <div className="tk-faq-list">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={faq.q}
                  className={`tk-faq-item${isOpen ? " is-open" : ""}`}
                >
                  <button
                    type="button"
                    className="tk-faq-q"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                  >
                    <span>{faq.q}</span>
                    <Plus className="tk-faq-plus w-5 h-5" />
                  </button>
                  <div className="tk-faq-panel">
                    <div className="tk-faq-panel-inner">
                      <p>{faq.a}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bold cobalt animated CTA banner */}
      <section
        id="boshlash"
        className="tk-cta-band"
        aria-label="Buyurtma berish bo‘limi"
      >
        <div className="tk-cta-wave" aria-hidden="true" />
        <div className="tk-cta-marquee" aria-hidden="true">
          <div className="tk-cta-marquee-track">
            {Array.from({ length: 6 }).map((_, i) => (
              <span key={i}>TRUK TRANSPORT · ISHONCHLI LOGISTIKA · </span>
            ))}
          </div>
          <div className="tk-cta-marquee-track is-reverse">
            {Array.from({ length: 6 }).map((_, i) => (
              <span key={`r-${i}`}>AVTO · HAVO · DENGIZ · BOJXONA · </span>
            ))}
          </div>
        </div>

        <div className="tk-container tk-cta-inner">
          <Reveal variant="scale">
            <p className="tk-cta-kicker">Keyingi jo‘natmangizni rejalashtiramiz</p>
            <h2 className="tk-cta-headline">
              Birinchi hisob-kitob
              <br />
              bepul va tezkor.
            </h2>
            <div className="tk-cta-actions">
              <button
                type="button"
                className="tk-cta-primary"
                onClick={() => onOpenInquiry()}
              >
                Aniq narx olish
                <ArrowUpRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                className="tk-cta-secondary"
                onClick={onJumpDepot}
              >
                3D Konteyner Depoga o‘tish
              </button>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
