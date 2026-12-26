import { type ReactNode } from "react";

export type DepotBoxId =
  | "process"
  | "work"
  | "about"
  | "kit"
  | "hello"
  | "do"
  | "archive";

export type DepotColorName = "navy" | "mustard" | "ivory" | "sky";
export type DepotSizeName = "std" | "hero" | "cube";

export interface DepotBoxSpec {
  id: DepotBoxId;
  labelLines: string[];
  color: DepotColorName;
  ink: string;
  size: DepotSizeName;
  pos: [number, number, number];
  rot: [number, number, number];
  eyebrow: string;
  titlePrefix: string;
  titleAccent: string;
  titleSuffix?: string;
  body?: string;
  chips?: string[];
  ctaLabel?: string;
  menuLabel: string;
}

export const DEPOT_COLORS = {
  page: "#E27657",
  word: "#F6EDE1",
  ui: "#FFFFFF",
  accent: "#F0653F",
  navy: "#1F2E5C",
  mustard: "#E0A93B",
  ivory: "#F2EBDD",
  sky: "#8FC3E6",
  inside: "#1A1D2B",
  steel: "#E4E1DC",
  bolts: "#9b968f",
  lockRods: "#d8d3cb",
  cable: "#d9d6d0",
} as const;

export const DEPOT_SIZES: Record<DepotSizeName, { L: number; H: number; D: number }> = {
  std: { L: 252, H: 104, D: 104 },
  hero: { L: 430, H: 158, D: 140 },
  cube: { L: 142, H: 96, D: 112 },
};

export const DEPOT_BOXES: DepotBoxSpec[] = [
  {
    id: "process",
    labelLines: ["JARAYON"],
    color: "ivory",
    ink: DEPOT_COLORS.navy,
    size: "std",
    pos: [352, 575, 34],
    rot: [0.22, -0.52, 0.27],
    eyebrow: "04 / QANDAY ISHLAYMIZ",
    titlePrefix: "Yuk qanday",
    titleAccent: "harakatlanadi.",
    body: "Yo‘nalishni buyurtma qilasiz, bojxona hujjatlarini biz tayyorlaymiz, terminalda yuklab, GPS orqali eshigingizgacha kuzatamiz.",
    menuLabel: "Ish jarayonini ochish",
  },
  {
    id: "work",
    labelLines: ["ASOSIY", "XIZMAT"],
    color: "navy",
    ink: "#FFFFFF",
    size: "hero",
    pos: [676, 620, 0],
    rot: [0.14, 0.06, 0],
    eyebrow: "03 / XIZMATLARIMIZ",
    titlePrefix: "Asosiy",
    titleAccent: "yo‘nalishlar.",
    chips: [
      "Avto yuk",
      "Havo yuklari",
      "Dengiz FCL / LCL",
      "Bojxona",
      "3PL ombor",
      "Loyiha yuklari",
    ],
    menuLabel: "Asosiy xizmatlarni ochish",
  },
  {
    id: "about",
    labelLines: ["TRUK", "HAQIDA"],
    color: "mustard",
    ink: "#FFFFFF",
    size: "cube",
    pos: [560, 500, -6],
    rot: [0.16, 0.2, 0],
    eyebrow: "01 / TRUK HAQIDA",
    titlePrefix: "Yuk uchun",
    titleAccent: "yaratilgan.",
    body: "Truk transport — avto, havo va dengiz yuk tashishni birlashtiruvchi guruh. Bitta hamkor, to‘liq nazorat.",
    menuLabel: "Truk transport haqida ochish",
  },
  {
    id: "kit",
    labelLines: ["TEXNIKA", "VA FLOT"],
    color: "sky",
    ink: "#FFFFFF",
    size: "cube",
    pos: [556, 410, -14],
    rot: [0.18, 0.14, 0],
    eyebrow: "05 / TEXNIKA",
    titlePrefix: "Tayyor",
    titleAccent: "park.",
    chips: ["40ft konteyner", "Og‘ir kran", "GPS kuzatuv", "Omborlar"],
    menuLabel: "Texnika va flotni ochish",
  },
  {
    id: "hello",
    labelLines: ["NARX", "OLISH"],
    color: "sky",
    ink: "#FFFFFF",
    size: "std",
    pos: [792, 474, -40],
    rot: [0.24, -0.2, -0.4],
    eyebrow: "07 / DISPETCHER",
    titlePrefix: "Narx",
    titleAccent: "kerakmi?",
    body: "Bu sayt sotiladi! Aloqa uchun: +998978601413 yoki quyidagi elektron pochtaga yozing.",
    ctaLabel: "akbarislomxonov9@gmail.com",
    menuLabel: "Narx so‘rashni ochish",
  },
  {
    id: "do",
    labelLines: ["NIMA", "QILAMIZ"],
    color: "navy",
    ink: "#FFFFFF",
    size: "std",
    pos: [1000, 592, 28],
    rot: [0.22, -0.4, -0.4],
    eyebrow: "02 / FAOLIYAT",
    titlePrefix: "Biz nima",
    titleAccent: "yetkazamiz.",
    chips: [
      "To‘liq fura (FTL)",
      "Temir yo‘l va dengiz",
      "Bojxona tozalash",
      "Bojxona saqlash",
    ],
    menuLabel: "Biz nima qilishimizni ochish",
  },
  {
    id: "archive",
    labelLines: ["MARSHRUT"],
    color: "mustard",
    ink: "#FFFFFF",
    size: "std",
    pos: [1196, 616, 120],
    rot: [0.2, -0.28, -0.32],
    eyebrow: "06 / TARMOQ",
    titlePrefix: "Asosiy",
    titleAccent: "yo‘laklar.",
    body: "Markaziy Osiyo, Yevropa, Yaqin Sharq va Osiyoning yirik portlarini bog‘lovchi kunlik konteyner qatnovlari.",
    menuLabel: "Marshrutlarni ochish",
  },
];

export interface CardRect {
  left: number;
  top: number;
  width: number;
  height: number;
  scaleC: number;
  tight: boolean;
}

export function renderDepotTitle(spec: DepotBoxSpec): ReactNode {
  return (
    <>
      {spec.titlePrefix} <em>{spec.titleAccent}</em>
      {spec.titleSuffix ?? ""}
    </>
  );
}
