"use client";

import { useSyncExternalStore } from "react";
import { applyDailySync } from "@/lib/dailyAutomation";
import type {
  AllowanceAutomation,
  AllowanceFrequency,
  AppState,
  AudioSettings,
  EngagementState,
  Goal,
  GoalColor,
  GoalPriority,
  PlanTierName,
  SeasonPreference,
  Transaction,
  UserProfile,
  WishlistItem,
} from "@/lib/types";

export const STORAGE_KEY = "someday_state_v1";
export const LEGACY_STORAGE_KEY = "savemore_state_v1";
export const GEMINI_KEY_STORAGE = "someday_gemini_key";
export const LEGACY_GEMINI_KEY_STORAGE = "savemore_gemini_key";

export const DEFAULT_AUDIO: AudioSettings = {
  musicEnabled: false,
  sfxEnabled: true,
  musicVolume: 0.35,
  sfxVolume: 0.55,
};

export const DEFAULT_AUTOMATION: AllowanceAutomation = {
  autoLogDailyAllowance: false,
  lastAutoLoggedDate: null,
};

export const DEFAULT_ENGAGEMENT: EngagementState = {
  currentStreak: 0,
  longestStreak: 0,
  lastVisitDate: null,
  missedDaysOnReturn: 0,
  autoLoggedDaysCount: 0,
  autoLoggedTotalAmount: 0,
  absenceAcknowledgedDate: null,
};

export const DEFAULT_STATE: AppState = {
  profile: {
    name: "",
    allowanceAmount: 0,
    allowanceFrequency: "monthly",
    safetyBuffer: 1000,
    startingBalance: 0,
    setupCompleted: false,
  },
  transactions: [],
  goals: [],
  wishlist: [],
  dark: true,
  seasonPreference: "auto",
  audio: DEFAULT_AUDIO,
  automation: DEFAULT_AUTOMATION,
  engagement: DEFAULT_ENGAGEMENT,
  guideCompleted: false,
};

function offsetIsoDate(daysOffset: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function createSampleState(): AppState {
  return {
    profile: {
      name: "Alex",
      allowanceAmount: 500,
      allowanceFrequency: "daily",
      safetyBuffer: 1000,
      startingBalance: 3500,
      setupCompleted: true,
    },
    transactions: [
      {
        id: "sample-tx-1",
        title: "Daily allowance",
        category: "Allowance",
        amount: 500,
        kind: "income",
        occurredOn: offsetIsoDate(0),
      },
      {
        id: "sample-tx-2",
        title: "Lunch & coffee",
        category: "Food",
        amount: 210,
        kind: "expense",
        occurredOn: offsetIsoDate(-1),
      },
      {
        id: "sample-tx-3",
        title: "Commute",
        category: "Transportation",
        amount: 95,
        kind: "expense",
        occurredOn: offsetIsoDate(-2),
      },
      {
        id: "sample-tx-4",
        title: "Freelance design gig",
        category: "Freelance",
        amount: 2400,
        kind: "income",
        occurredOn: offsetIsoDate(-4),
      },
      {
        id: "sample-tx-5",
        title: "Phone case & cable",
        category: "Shopping",
        amount: 420,
        kind: "expense",
        occurredOn: offsetIsoDate(-5),
      },
    ],
    goals: [
      {
        id: "sample-goal-1",
        title: "Emergency fund",
        saved: 6500,
        target: 20000,
        priority: "Essential",
        due: "Dec 2026",
        color: "green",
      },
      {
        id: "sample-goal-2",
        title: "Wireless headphones",
        saved: 2000,
        target: 6500,
        priority: "Normal",
        due: "Nov 2026",
        color: "orange",
      },
      {
        id: "sample-goal-3",
        title: "Weekend trip",
        saved: 1500,
        target: 10000,
        priority: "Low",
        due: "Someday",
        color: "blue",
      },
    ],
    wishlist: [
      {
        id: "sample-wish-1",
        title: "Sony WH-1000XM5 Wireless Headphones",
        price: 15990,
        store: "Shopee",
        sourceUrl:
          "https://shopee.ph/Sony-WH-1000XM5-Wireless-Noise-Canceling-Headphones-i.123456.7890123",
        saved: 2000,
        category: "Electronics",
        chosenPlanName: "Balanced",
        recommendedPerPeriod: 125,
        period: "daily",
        estimatedDate: "About 4 months",
        createdAt: offsetIsoDate(-3),
      },
    ],
    dark: true,
    seasonPreference: "auto",
    audio: DEFAULT_AUDIO,
    automation: {
      autoLogDailyAllowance: false,
      lastAutoLoggedDate: null,
    },
    engagement: {
      currentStreak: 4,
      longestStreak: 7,
      lastVisitDate: offsetIsoDate(0),
      missedDaysOnReturn: 0,
      autoLoggedDaysCount: 0,
      autoLoggedTotalAmount: 0,
      absenceAcknowledgedDate: null,
    },
    guideCompleted: false,
  };
}

const VALID_FREQUENCIES = new Set<AllowanceFrequency>(["daily", "monthly", "yearly"]);
const VALID_PRIORITIES = new Set<GoalPriority>(["Essential", "High", "Normal", "Low"]);
const VALID_COLORS = new Set<GoalColor>(["green", "orange", "blue"]);
const VALID_PLANS = new Set<PlanTierName>(["Fast", "Balanced", "Relaxed"]);
const VALID_SEASONS = new Set<SeasonPreference>([
  "auto",
  "spring",
  "summer",
  "autumn",
  "winter",
  "new-year",
  "valentines",
  "halloween",
  "thanksgiving",
  "christmas",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toSafeNumber(value: unknown, fallback = 0): number {
  const num = typeof value === "number" ? value : Number(value);
  return Number.isFinite(num) && num >= 0 ? num : fallback;
}

function toSafeString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

export function sanitizeImportedState(input: unknown): AppState | null {
  if (!isRecord(input)) return null;
  const rawProfile = isRecord(input.profile) ? input.profile : null;
  if (!rawProfile) return null;

  const freq = toSafeString(rawProfile.allowanceFrequency, "monthly") as AllowanceFrequency;
  const profile: UserProfile = {
    name: toSafeString(rawProfile.name).trim(),
    allowanceAmount: toSafeNumber(rawProfile.allowanceAmount, 0),
    allowanceFrequency: VALID_FREQUENCIES.has(freq) ? freq : "monthly",
    safetyBuffer: toSafeNumber(rawProfile.safetyBuffer, 1000),
    startingBalance: toSafeNumber(rawProfile.startingBalance, 0),
    setupCompleted: Boolean(rawProfile.setupCompleted),
  };

  const transactions: Transaction[] = Array.isArray(input.transactions)
    ? input.transactions.flatMap((item, index): Transaction[] => {
        if (!isRecord(item)) return [];
        const kind = item.kind === "income" || item.kind === "expense" ? item.kind : null;
        const title = toSafeString(item.title).trim();
        const amount = toSafeNumber(item.amount, 0);
        if (!kind || !title || amount <= 0) return [];
        return [
          {
            id: toSafeString(item.id, `tx-${index}-${Date.now()}`),
            title,
            category: toSafeString(item.category, "Other") || "Other",
            amount,
            kind,
            occurredOn: toSafeString(item.occurredOn, offsetIsoDate(0)),
          },
        ];
      })
    : [];

  const goals: Goal[] = Array.isArray(input.goals)
    ? input.goals.flatMap((item, index): Goal[] => {
        if (!isRecord(item)) return [];
        const title = toSafeString(item.title).trim();
        const target = toSafeNumber(item.target, 0);
        if (!title || target <= 0) return [];
        const priority = toSafeString(item.priority, "Normal") as GoalPriority;
        const color = toSafeString(item.color, "blue") as GoalColor;
        const sourceUrl = toSafeString(item.sourceUrl).trim();
        return [
          {
            id: toSafeString(item.id, `goal-${index}-${Date.now()}`),
            title,
            saved: Math.min(target, toSafeNumber(item.saved, 0)),
            target,
            priority: VALID_PRIORITIES.has(priority) ? priority : "Normal",
            due: toSafeString(item.due, "No date") || "No date",
            color: VALID_COLORS.has(color) ? color : "blue",
            ...(sourceUrl ? { sourceUrl } : {}),
          },
        ];
      })
    : [];

  const wishlist: WishlistItem[] = Array.isArray(input.wishlist)
    ? input.wishlist.flatMap((item, index): WishlistItem[] => {
        if (!isRecord(item)) return [];
        const title = toSafeString(item.title).trim();
        const price = toSafeNumber(item.price, 0);
        if (!title || price <= 0) return [];
        const chosenPlan = toSafeString(item.chosenPlanName) as PlanTierName;
        const period = toSafeString(item.period) as AllowanceFrequency;
        const recommendedPerPeriod =
          typeof item.recommendedPerPeriod === "number" && Number.isFinite(item.recommendedPerPeriod)
            ? item.recommendedPerPeriod
            : undefined;
        return [
          {
            id: toSafeString(item.id, `wish-${index}-${Date.now()}`),
            title,
            price,
            store: toSafeString(item.store, "Online Store") || "Online Store",
            sourceUrl: toSafeString(item.sourceUrl),
            saved: Math.min(price, toSafeNumber(item.saved, 0)),
            category: toSafeString(item.category) || undefined,
            chosenPlanName: VALID_PLANS.has(chosenPlan) ? chosenPlan : undefined,
            recommendedPerPeriod,
            period: VALID_FREQUENCIES.has(period) ? period : undefined,
            estimatedDate: toSafeString(item.estimatedDate) || undefined,
            createdAt: toSafeString(item.createdAt, offsetIsoDate(0)),
          },
        ];
      })
    : [];

  const seasonPref = toSafeString(input.seasonPreference, "auto") as SeasonPreference;
  const rawAudio = isRecord(input.audio) ? input.audio : null;
  const clampVolume = (val: unknown, fallback: number): number => {
    const num = typeof val === "number" ? val : Number(val);
    if (!Number.isFinite(num)) return fallback;
    return Math.min(1, Math.max(0, num));
  };
  const audio: AudioSettings = {
    musicEnabled:
      rawAudio && typeof rawAudio.musicEnabled === "boolean"
        ? rawAudio.musicEnabled
        : DEFAULT_AUDIO.musicEnabled,
    sfxEnabled:
      rawAudio && typeof rawAudio.sfxEnabled === "boolean"
        ? rawAudio.sfxEnabled
        : DEFAULT_AUDIO.sfxEnabled,
    musicVolume: rawAudio
      ? clampVolume(rawAudio.musicVolume, DEFAULT_AUDIO.musicVolume)
      : DEFAULT_AUDIO.musicVolume,
    sfxVolume: rawAudio
      ? clampVolume(rawAudio.sfxVolume, DEFAULT_AUDIO.sfxVolume)
      : DEFAULT_AUDIO.sfxVolume,
  };

  const rawAutomation = isRecord(input.automation) ? input.automation : null;
  const automation: AllowanceAutomation = {
    autoLogDailyAllowance:
      rawAutomation && typeof rawAutomation.autoLogDailyAllowance === "boolean"
        ? rawAutomation.autoLogDailyAllowance
        : DEFAULT_AUTOMATION.autoLogDailyAllowance,
    lastAutoLoggedDate:
      rawAutomation && typeof rawAutomation.lastAutoLoggedDate === "string"
        ? rawAutomation.lastAutoLoggedDate
        : null,
  };

  const rawEngagement = isRecord(input.engagement) ? input.engagement : null;
  const engagement: EngagementState = {
    currentStreak: rawEngagement
      ? Math.round(toSafeNumber(rawEngagement.currentStreak, 0))
      : 0,
    longestStreak: rawEngagement
      ? Math.round(toSafeNumber(rawEngagement.longestStreak, 0))
      : 0,
    lastVisitDate:
      rawEngagement && typeof rawEngagement.lastVisitDate === "string"
        ? rawEngagement.lastVisitDate
        : null,
    missedDaysOnReturn: rawEngagement
      ? Math.round(toSafeNumber(rawEngagement.missedDaysOnReturn, 0))
      : 0,
    autoLoggedDaysCount: rawEngagement
      ? Math.round(toSafeNumber(rawEngagement.autoLoggedDaysCount, 0))
      : 0,
    autoLoggedTotalAmount: rawEngagement
      ? toSafeNumber(rawEngagement.autoLoggedTotalAmount, 0)
      : 0,
    absenceAcknowledgedDate:
      rawEngagement && typeof rawEngagement.absenceAcknowledgedDate === "string"
        ? rawEngagement.absenceAcknowledgedDate
        : null,
  };

  return {
    profile,
    transactions,
    goals,
    wishlist,
    dark: typeof input.dark === "boolean" ? input.dark : true,
    seasonPreference: VALID_SEASONS.has(seasonPref) ? seasonPref : "auto",
    audio,
    automation,
    engagement,
    guideCompleted:
      typeof input.guideCompleted === "boolean" ? input.guideCompleted : false,
  };
}

let cachedRaw: string | null = null;
let cachedSnapshot: AppState = DEFAULT_STATE;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((listener) => listener());
}

function getSnapshot(): AppState {
  if (typeof window === "undefined") {
    return DEFAULT_STATE;
  }
  let raw: string | null = null;
  try {
    raw =
      window.localStorage.getItem(STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_STORAGE_KEY);
  } catch {
    return cachedSnapshot;
  }
  if (raw === cachedRaw) {
    return cachedSnapshot;
  }
  cachedRaw = raw;
  if (!raw) {
    cachedSnapshot = DEFAULT_STATE;
    return cachedSnapshot;
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    cachedSnapshot = sanitizeImportedState(parsed) ?? DEFAULT_STATE;
  } catch {
    cachedSnapshot = DEFAULT_STATE;
  }
  return cachedSnapshot;
}

function getServerSnapshot(): AppState {
  return DEFAULT_STATE;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window === "undefined") {
    return () => {
      listeners.delete(listener);
    };
  }
  const onStorage = (event: StorageEvent) => {
    if (
      event.key === STORAGE_KEY ||
      event.key === LEGACY_STORAGE_KEY ||
      event.key === null
    ) {
      cachedRaw = null;
      notifyListeners();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function updateAppState(updater: (prev: AppState) => AppState): void {
  const current = getSnapshot();
  const next = updater(current);
  const serialized = JSON.stringify(next);
  cachedRaw = serialized;
  cachedSnapshot = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, serialized);
    } catch {
      // Ignore storage quota errors in restricted browser modes
    }
  }
  notifyListeners();
}

export function syncDailyCheckInAndAllowance(todayIso: string): {
  autoLoggedCount: number;
  missedDays: number;
} {
  const current = getSnapshot();
  const result = applyDailySync(current, todayIso);
  if (result.changed) {
    updateAppState(() => result.nextState);
  }
  return {
    autoLoggedCount: result.autoLoggedCount,
    missedDays: result.missedDays,
  };
}

const emptySubscribe = () => () => {};
const getClientFlag = () => true;
const getServerFlag = () => false;

export function useAppState() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const isClient = useSyncExternalStore(emptySubscribe, getClientFlag, getServerFlag);
  return { state, setState: updateAppState, isClient };
}

const geminiListeners = new Set<() => void>();

function subscribeGeminiKey(listener: () => void): () => void {
  geminiListeners.add(listener);
  if (typeof window === "undefined") {
    return () => {
      geminiListeners.delete(listener);
    };
  }
  const onStorage = (event: StorageEvent) => {
    if (
      event.key === GEMINI_KEY_STORAGE ||
      event.key === LEGACY_GEMINI_KEY_STORAGE ||
      event.key === null
    ) {
      geminiListeners.forEach((cb) => cb());
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    geminiListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getGeminiKeySnapshot(): string {
  if (typeof window === "undefined") return "";
  try {
    return (
      window.localStorage.getItem(GEMINI_KEY_STORAGE) ??
      window.localStorage.getItem(LEGACY_GEMINI_KEY_STORAGE) ??
      ""
    );
  } catch {
    return "";
  }
}

function getGeminiKeyServerSnapshot(): string {
  return "";
}

export function setGeminiApiKey(nextKey: string): void {
  const trimmed = nextKey.trim();
  if (typeof window !== "undefined") {
    try {
      if (trimmed) {
        window.localStorage.setItem(GEMINI_KEY_STORAGE, trimmed);
      } else {
        window.localStorage.removeItem(GEMINI_KEY_STORAGE);
        window.localStorage.removeItem(LEGACY_GEMINI_KEY_STORAGE);
      }
    } catch {
      // Ignore storage errors
    }
  }
  geminiListeners.forEach((cb) => cb());
}

export function useGeminiApiKey(): [string, (key: string) => void] {
  const key = useSyncExternalStore(
    subscribeGeminiKey,
    getGeminiKeySnapshot,
    getGeminiKeyServerSnapshot
  );
  return [key, setGeminiApiKey];
}
