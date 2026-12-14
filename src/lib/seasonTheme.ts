import type { SeasonPreference, SeasonThemeId } from "@/lib/types";

export type SeasonParticleKind =
  | "petals"
  | "sunbeams"
  | "leaves"
  | "snow"
  | "hearts"
  | "spooky"
  | "confetti"
  | "festive";

export type SeasonThemeMeta = {
  id: SeasonThemeId;
  label: string;
  badge: string;
  greeting: string;
  particleKind: SeasonParticleKind;
  isHoliday: boolean;
};

export const SEASON_THEMES: Record<SeasonThemeId, SeasonThemeMeta> = {
  spring: {
    id: "spring",
    label: "Spring",
    badge: "SPRING BLOSSOM",
    greeting: "Fresh matcha & cherry blossom brews",
    particleKind: "petals",
    isHoliday: false,
  },
  summer: {
    id: "summer",
    label: "Summer",
    badge: "SUMMER ICED BREW",
    greeting: "Cold brew & sunny citrus savings",
    particleKind: "sunbeams",
    isHoliday: false,
  },
  autumn: {
    id: "autumn",
    label: "Autumn / Fall",
    badge: "AUTUMN SPICE",
    greeting: "Cozy pumpkin-spice café ledger",
    particleKind: "leaves",
    isHoliday: false,
  },
  winter: {
    id: "winter",
    label: "Winter",
    badge: "WINTER COCOA",
    greeting: "Fireside hot cocoa & warm savings",
    particleKind: "snow",
    isHoliday: false,
  },
  "new-year": {
    id: "new-year",
    label: "New Year's",
    badge: "NEW YEAR'S TOAST",
    greeting: "Fresh goals & golden resolutions",
    particleKind: "confetti",
    isHoliday: true,
  },
  valentines: {
    id: "valentines",
    label: "Valentine's Day",
    badge: "SWEET MOCHA",
    greeting: "Cozy rose-latte treats & thoughtful budgets",
    particleKind: "hearts",
    isHoliday: true,
  },
  halloween: {
    id: "halloween",
    label: "Halloween",
    badge: "SPOOKY BREW",
    greeting: "Pumpkin-spice & midnight treats",
    particleKind: "spooky",
    isHoliday: true,
  },
  thanksgiving: {
    id: "thanksgiving",
    label: "Thanksgiving",
    badge: "HARVEST ROAST",
    greeting: "Grateful ledger & warm autumn pie",
    particleKind: "leaves",
    isHoliday: true,
  },
  christmas: {
    id: "christmas",
    label: "Christmas / Holidays",
    badge: "HOLIDAY CAFÉ",
    greeting: "Peppermint cocoa, fairy lights & gift plans",
    particleKind: "festive",
    isHoliday: true,
  },
};

export const SEASON_OPTIONS: Array<{ value: SeasonPreference; label: string }> = [
  { value: "auto", label: "Auto (Follows Calendar)" },
  { value: "spring", label: "Spring (Blossom)" },
  { value: "summer", label: "Summer (Iced Brew)" },
  { value: "autumn", label: "Autumn / Fall (Spice)" },
  { value: "winter", label: "Winter (Fireside Cocoa)" },
  { value: "new-year", label: "Holiday · New Year's" },
  { value: "valentines", label: "Holiday · Valentine's Day" },
  { value: "halloween", label: "Holiday · Halloween" },
  { value: "thanksgiving", label: "Holiday · Thanksgiving" },
  { value: "christmas", label: "Holiday · Christmas & Holidays" },
];

export function detectSeasonFromDate(date: Date): SeasonThemeId {
  const month = date.getMonth() + 1;
  const day = date.getDate();

  // Holiday windows take priority over meteorological seasons
  if ((month === 12 && day === 31) || (month === 1 && day <= 3)) {
    return "new-year";
  }
  if (month === 2 && day >= 10 && day <= 16) {
    return "valentines";
  }
  if ((month === 10 && day >= 24) || (month === 11 && day === 1)) {
    return "halloween";
  }
  if (month === 11 && day >= 20 && day <= 29) {
    return "thanksgiving";
  }
  if (month === 12 && day >= 10 && day <= 30) {
    return "christmas";
  }

  if (month >= 3 && month <= 5) return "spring";
  if (month >= 6 && month <= 8) return "summer";
  if (month >= 9 && month <= 11) return "autumn";
  return "winter";
}

export function resolveSeasonTheme(
  preference: SeasonPreference,
  isClient: boolean
): SeasonThemeMeta {
  if (preference !== "auto" && preference in SEASON_THEMES) {
    return SEASON_THEMES[preference];
  }
  if (!isClient) {
    return SEASON_THEMES.winter;
  }
  return SEASON_THEMES[detectSeasonFromDate(new Date())];
}
