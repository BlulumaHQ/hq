// HQ 3.0 (Dec 4 2026): Sony's 5 companies and the fixed colour system.
// Company colour = left colour bar + chip. Status = red / yellow / green / grey dot.
// Company colours never use red, yellow or green so the two never get mixed up.
// NightClerk is a product now (see product-lineup.ts), not a company.

export type CompanyId = "bluluma" | "sonykun" | "swiftlift" | "swiftsite" | "shinya";

export interface Company {
  id: CompanyId;
  name: string;
  short: string;
  /** Brand name used in pcc_biz_weekly (null = no weekly numbers wired yet). */
  bizBrand: string | null;
  /** Tailwind classes for the colour bar, the chip and text. */
  bar: string;
  chip: string;
  text: string;
}

export const COMPANIES: Company[] = [
  {
    id: "bluluma",
    name: "Bluluma Design",
    short: "Bluluma",
    bizBrand: "Bluluma Design",
    bar: "bg-co-bluluma",
    chip: "bg-co-bluluma/12 text-co-bluluma",
    text: "text-co-bluluma",
  },
  {
    id: "sonykun",
    name: "Sonykun Design",
    short: "Sonykun",
    bizBrand: "Sonykun Design",
    bar: "bg-co-sonykun",
    chip: "bg-co-sonykun/12 text-co-sonykun",
    text: "text-co-sonykun",
  },
  {
    id: "swiftlift",
    name: "SwiftLift",
    short: "SwiftLift",
    bizBrand: "SwiftLift",
    bar: "bg-co-swiftlift",
    chip: "bg-co-swiftlift/12 text-co-swiftlift",
    text: "text-co-swiftlift",
  },
  {
    id: "swiftsite",
    name: "SwiftSite",
    short: "SwiftSite",
    bizBrand: "SwiftSite",
    bar: "bg-co-swiftsite",
    chip: "bg-co-swiftsite/12 text-co-swiftsite",
    text: "text-co-swiftsite",
  },
  {
    id: "shinya",
    name: "欣曜 Shinya",
    short: "欣曜",
    bizBrand: null,
    bar: "bg-co-shinya",
    chip: "bg-co-shinya/12 text-co-shinya",
    text: "text-co-shinya",
  },
];

export const companyById = (id: CompanyId) => COMPANIES.find((c) => c.id === id)!;

export type Signal = "red" | "yellow" | "green" | "grey";

export const SIGNAL: Record<Signal, { dot: string; cell: string; label: string }> = {
  red: { dot: "bg-sig-red", cell: "bg-sig-red-bg", label: "要處理" },
  yellow: { dot: "bg-sig-yellow", cell: "bg-sig-yellow-bg", label: "注意" },
  green: { dot: "bg-sig-green", cell: "bg-sig-green-bg", label: "正常" },
  grey: { dot: "bg-sig-grey", cell: "bg-sig-grey-bg", label: "沒數據 / 不用理" },
};

const RANK: Signal[] = ["red", "yellow", "green", "grey"];
/** The worst signal of a list (grey only when everything is grey). */
export function worst(list: Signal[]): Signal {
  const real: Signal[] = list.filter((s) => s !== "grey");
  if (!real.length) return "grey";
  return RANK.find((r) => real.includes(r)) ?? "grey";
}

/** Week-over-week signal: up = green, flat = yellow, down = red, no data = grey.
 *  First week (nothing to compare): above 0 = green, 0 = yellow. */
export function trendSignal(
  now: number | null | undefined,
  before: number | null | undefined,
): Signal {
  if (now == null) return "grey";
  if (before == null) return now > 0 ? "green" : "yellow";
  if (now > before) return "green";
  if (now === before) return "yellow";
  return "red";
}
