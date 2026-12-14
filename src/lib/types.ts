export type AllowanceFrequency = "daily" | "monthly" | "yearly";

export type View =
  | "Dashboard"
  | "Transactions"
  | "Goals"
  | "Wishlist"
  | "Insights"
  | "Settings"
  | "Plan a Purchase";

export type GoalPriority = "Essential" | "High" | "Normal" | "Low";
export type GoalColor = "green" | "orange" | "blue";

export type SeasonThemeId =
  | "spring"
  | "summer"
  | "autumn"
  | "winter"
  | "new-year"
  | "valentines"
  | "halloween"
  | "thanksgiving"
  | "christmas";

export type SeasonPreference = "auto" | SeasonThemeId;

export type AudioSettings = {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  musicVolume: number;
  sfxVolume: number;
};

export type SfxKind =
  | "tap"
  | "toggle"
  | "coin"
  | "sparkle"
  | "success"
  | "delete"
  | "error";

export type AllowanceAutomation = {
  autoLogDailyAllowance: boolean;
  lastAutoLoggedDate: string | null;
};

export type EngagementState = {
  currentStreak: number;
  longestStreak: number;
  lastVisitDate: string | null;
  missedDaysOnReturn: number;
  autoLoggedDaysCount: number;
  autoLoggedTotalAmount: number;
  absenceAcknowledgedDate: string | null;
};

export type UserProfile = {
  name: string;
  allowanceAmount: number;
  allowanceFrequency: AllowanceFrequency;
  safetyBuffer: number;
  startingBalance: number;
  setupCompleted: boolean;
};

export type Transaction = {
  id: string;
  title: string;
  category: string;
  amount: number;
  kind: "income" | "expense";
  occurredOn: string;
};

export type Goal = {
  id: string;
  title: string;
  saved: number;
  target: number;
  priority: GoalPriority;
  due: string;
  color: GoalColor;
  sourceUrl?: string;
};

export type PlanTierName = "Fast" | "Balanced" | "Relaxed";

export type WishlistItem = {
  id: string;
  title: string;
  price: number;
  store: string;
  sourceUrl: string;
  saved: number;
  category?: string;
  chosenPlanName?: PlanTierName;
  recommendedPerPeriod?: number;
  period?: AllowanceFrequency;
  estimatedDate?: string;
  createdAt: string;
};

export type AppState = {
  profile: UserProfile;
  transactions: Transaction[];
  goals: Goal[];
  wishlist: WishlistItem[];
  dark: boolean;
  seasonPreference: SeasonPreference;
  audio: AudioSettings;
  automation: AllowanceAutomation;
  engagement: EngagementState;
  guideCompleted: boolean;
};

export type ParsedProduct = {
  normalizedUrl: string;
  store: string;
  title: string;
  category: string;
  isShortLink: boolean;
  confidence: "high" | "medium" | "low";
};

export type BudgetPlanOption = {
  name: PlanTierName;
  recommended: boolean;
  dailySave: number;
  monthlySave: number;
  yearlySave: number;
  percentOfAllowance: number;
  daysToGoal: number;
  estimatedDateLabel: string;
  durationLabel: string;
  comfortLabel: "Tight" | "Balanced" | "Comfortable";
  note: string;
};

export type PredictiveAnalysis = {
  allowance: {
    daily: number;
    monthly: number;
    yearly: number;
  };
  spending: {
    hasSpendingHistory: boolean;
    observedDailySpend: number;
    topDiscretionaryCategory: string | null;
    topDiscretionaryMonthly: number;
    isOverspending: boolean;
  };
  remainingTarget: number;
  upfrontApplied: number;
  verdict: "buy_now" | "save_first" | "stretch";
  verdictTitle: string;
  verdictDetail: string;
  plans: BudgetPlanOption[];
  accelerationTip: string | null;
  goalImpactNote: string | null;
  saleSavingsNote: string | null;
};

export type AiAdvisorResult = {
  refinedTitle?: string;
  estimatedPricePhp?: number;
  category?: string;
  verdict: string;
  budgetStrategy: string;
  smartTip: string;
};

export const CATEGORIES = [
  "Allowance",
  "Food",
  "Transportation",
  "Housing",
  "Utilities",
  "Education",
  "Healthcare",
  "Entertainment",
  "Shopping",
  "Subscriptions",
  "Freelance",
  "Other",
] as const;

export const money = (amount: number): string => {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `₱${Math.round(safe).toLocaleString("en-PH")}`;
};

export const todayIsoDate = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const createId = (prefix: string): string => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
};
