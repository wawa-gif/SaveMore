import type {
  AllowanceFrequency,
  BudgetPlanOption,
  Goal,
  PlanTierName,
  PredictiveAnalysis,
  Transaction,
} from "@/lib/types";
import { money } from "@/lib/types";

const ESSENTIAL_CATEGORIES = new Set(["Housing", "Utilities", "Healthcare", "Education"]);
const MAX_PROJECTION_DAYS = 365 * 20;

export function normalizeAllowance(
  amount: number,
  frequency: AllowanceFrequency
): { daily: number; monthly: number; yearly: number } {
  const safe = Number.isFinite(amount) && amount > 0 ? amount : 0;
  if (frequency === "daily") {
    return {
      daily: safe,
      monthly: safe * 30,
      yearly: safe * 365,
    };
  }
  if (frequency === "yearly") {
    return {
      daily: safe / 365,
      monthly: safe / 12,
      yearly: safe,
    };
  }
  return {
    daily: safe / 30,
    monthly: safe,
    yearly: safe * 12,
  };
}

export function analyzeSpending(
  transactions: Transaction[],
  dailyAllowance: number
): PredictiveAnalysis["spending"] {
  const expenses = transactions.filter((item) => item.kind === "expense" && item.amount > 0);
  if (expenses.length === 0) {
    return {
      hasSpendingHistory: false,
      observedDailySpend: 0,
      topDiscretionaryCategory: null,
      topDiscretionaryMonthly: 0,
      isOverspending: false,
    };
  }

  let totalExpense = 0;
  let earliestMs = Date.now();
  const byCategory = new Map<string, number>();

  for (const item of expenses) {
    totalExpense += item.amount;
    byCategory.set(item.category, (byCategory.get(item.category) ?? 0) + item.amount);
    const parsedTime = Date.parse(item.occurredOn);
    if (Number.isFinite(parsedTime) && parsedTime < earliestMs) {
      earliestMs = parsedTime;
    }
  }

  const rawDays = Math.ceil((Date.now() - earliestMs) / (1000 * 60 * 60 * 24)) + 1;
  const observationDays = Math.max(7, Math.min(365, Number.isFinite(rawDays) ? rawDays : 7));
  const observedDailySpend = totalExpense / observationDays;

  let topDiscretionaryCategory: string | null = null;
  let topDiscretionaryAmount = 0;
  let fallbackCategory: string | null = null;
  let fallbackAmount = 0;

  for (const [category, sum] of byCategory.entries()) {
    if (sum > fallbackAmount) {
      fallbackAmount = sum;
      fallbackCategory = category;
    }
    if (!ESSENTIAL_CATEGORIES.has(category) && sum > topDiscretionaryAmount) {
      topDiscretionaryAmount = sum;
      topDiscretionaryCategory = category;
    }
  }

  const chosenCategory = topDiscretionaryCategory ?? fallbackCategory;
  const chosenAmount = topDiscretionaryCategory ? topDiscretionaryAmount : fallbackAmount;
  const topDiscretionaryMonthly = Math.round((chosenAmount / observationDays) * 30);

  return {
    hasSpendingHistory: true,
    observedDailySpend,
    topDiscretionaryCategory: chosenCategory,
    topDiscretionaryMonthly,
    isOverspending: dailyAllowance > 0 && observedDailySpend >= dailyAllowance * 0.9,
  };
}

export function formatDuration(days: number): string {
  if (days <= 0) return "Ready now";
  if (days === 1) return "1 day";
  if (days < 14) return `${days} days`;
  if (days < 60) {
    const weeks = Math.floor(days / 7);
    const remDays = days % 7;
    if (remDays === 0) return `${weeks} ${weeks === 1 ? "week" : "weeks"}`;
    return `${weeks} ${weeks === 1 ? "week" : "weeks"}, ${remDays} ${remDays === 1 ? "day" : "days"}`;
  }
  const months = Math.floor(days / 30);
  const remWeeks = Math.floor((days % 30) / 7);
  if (months < 12) {
    if (remWeeks === 0) return `${months} ${months === 1 ? "month" : "months"}`;
    return `${months} ${months === 1 ? "month" : "months"}, ${remWeeks} ${remWeeks === 1 ? "wk" : "wks"}`;
  }
  const years = Math.floor(months / 12);
  const remMonths = months % 12;
  if (remMonths === 0) return `${years} ${years === 1 ? "year" : "years"}`;
  return `${years} ${years === 1 ? "yr" : "yrs"}, ${remMonths} ${remMonths === 1 ? "mo" : "mos"}`;
}

function formatEstimatedDate(days: number): string {
  if (days <= 0) return "Today";
  if (days > MAX_PROJECTION_DAYS) return "Over 20 years";
  const target = new Date();
  target.setDate(target.getDate() + days);
  return target.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function estimateReadyDateFromPace(
  remainingTarget: number,
  perPeriod: number,
  period: AllowanceFrequency
): string {
  if (remainingTarget <= 0) return "Today";
  const dailyPace = normalizeAllowance(perPeriod, period).daily;
  if (dailyPace <= 0) return "No date";
  return formatEstimatedDate(Math.max(1, Math.ceil(remainingTarget / dailyPace)));
}

export function valueForCadence(
  plan: Pick<BudgetPlanOption, "dailySave" | "monthlySave" | "yearlySave">,
  cadence: AllowanceFrequency
): number {
  if (cadence === "daily") return plan.dailySave;
  if (cadence === "yearly") return plan.yearlySave;
  return plan.monthlySave;
}

export function cadenceUnitLabel(cadence: AllowanceFrequency): string {
  if (cadence === "daily") return "day";
  if (cadence === "yearly") return "year";
  return "month";
}

export function generatePredictivePlan(params: {
  price: number;
  allowanceAmount: number;
  allowanceFrequency: AllowanceFrequency;
  currentBalance: number;
  safetyBuffer: number;
  transactions: Transaction[];
  goals: Goal[];
  useSafeBalanceUpfront: boolean;
}): PredictiveAnalysis {
  const safePrice = Number.isFinite(params.price) && params.price > 0 ? params.price : 0;
  const allowance = normalizeAllowance(params.allowanceAmount, params.allowanceFrequency);
  const spending = analyzeSpending(params.transactions, allowance.daily);

  const safeToSaveNow = Math.max(params.currentBalance - params.safetyBuffer, 0);
  const upfrontApplied = params.useSafeBalanceUpfront
    ? Math.min(safeToSaveNow, safePrice)
    : 0;
  const remainingTarget = Math.max(safePrice - upfrontApplied, 0);

  const netDailySurplus = spending.hasSpendingHistory
    ? Math.max(0, allowance.daily - spending.observedDailySpend)
    : allowance.daily;

  let balancedDaily = 0;
  let fastDaily = 0;
  let relaxedDaily = 0;

  if (allowance.daily > 0) {
    balancedDaily =
      spending.hasSpendingHistory && netDailySurplus > 0
        ? Math.min(
            allowance.daily * 0.3,
            Math.max(allowance.daily * 0.15, netDailySurplus * 0.65)
          )
        : allowance.daily * 0.25;

    balancedDaily = Math.max(1, Math.round(balancedDaily));
    fastDaily = Math.max(
      1,
      Math.round(Math.min(allowance.daily * 0.5, Math.max(balancedDaily * 1.5, allowance.daily * 0.4)))
    );
    relaxedDaily = Math.max(
      1,
      Math.round(Math.min(balancedDaily * 0.6, allowance.daily * 0.15))
    );

    // Ensure distinct, monotonic tiers when allowance is very small
    if (fastDaily <= balancedDaily && allowance.daily >= 2) {
      fastDaily = balancedDaily + 1;
    }
    if (relaxedDaily >= balancedDaily && balancedDaily > 1) {
      relaxedDaily = balancedDaily - 1;
    }
  }

  const tierDefinitions: Array<{
    name: PlanTierName;
    recommended: boolean;
    daily: number;
    note: string;
  }> = [
    {
      name: "Fast",
      recommended: false,
      daily: fastDaily,
      note: "Reaches your target quickest by dedicating a larger share of your allowance.",
    },
    {
      name: "Balanced",
      recommended: true,
      daily: balancedDaily,
      note: spending.hasSpendingHistory
        ? "Calibrated around your recorded spending pace and available allowance."
        : "Keeps a steady 25% saving rhythm without squeezing daily essentials.",
    },
    {
      name: "Relaxed",
      recommended: false,
      daily: relaxedDaily,
      note: "Low-pressure pace that preserves maximum wiggle room in your budget.",
    },
  ];

  const plans: BudgetPlanOption[] = tierDefinitions.map((tier) => {
    const dailySave = tier.daily;
    const monthlySave = Math.round(dailySave * 30);
    const yearlySave = Math.round(dailySave * 365);
    const percentOfAllowance =
      allowance.daily > 0 ? Math.min(100, Math.round((dailySave / allowance.daily) * 100)) : 0;
    const daysToGoal =
      remainingTarget <= 0
        ? 0
        : dailySave > 0
          ? Math.max(1, Math.ceil(remainingTarget / dailySave))
          : 0;

    let comfortLabel: "Tight" | "Balanced" | "Comfortable" = "Balanced";
    if (
      percentOfAllowance > 35 ||
      (spending.hasSpendingHistory && dailySave > netDailySurplus && netDailySurplus > 0)
    ) {
      comfortLabel = "Tight";
    } else if (percentOfAllowance <= 18) {
      comfortLabel = "Comfortable";
    }

    return {
      name: tier.name,
      recommended: tier.recommended,
      dailySave,
      monthlySave,
      yearlySave,
      percentOfAllowance,
      daysToGoal,
      durationLabel: formatDuration(daysToGoal),
      estimatedDateLabel: formatEstimatedDate(daysToGoal),
      comfortLabel,
      note: tier.note,
    };
  });

  const balancedPlan = plans.find((plan) => plan.name === "Balanced") ?? plans[1];

  let verdict: PredictiveAnalysis["verdict"] = "save_first";
  let verdictTitle = "Save first to protect your safety buffer.";
  let verdictDetail = `You need ${money(Math.max(0, safePrice - safeToSaveNow))} more above your ${money(params.safetyBuffer)} safety buffer before buying outright.`;

  if (safePrice > 0 && safeToSaveNow >= safePrice) {
    verdict = "buy_now";
    verdictTitle = "Affordable right now without touching your safety buffer.";
    verdictDetail = `Your safe-to-save balance (${money(safeToSaveNow)}) already covers ${money(safePrice)}, leaving your ${money(params.safetyBuffer)} buffer intact. You can still follow a saving plan to replenish after buying.`;
  } else if (
    allowance.yearly > 0 &&
    (balancedPlan.daysToGoal > 365 || safePrice > allowance.yearly * 0.5)
  ) {
    verdict = "stretch";
    verdictTitle = "Long-horizon stretch purchase.";
    verdictDetail = `At ${money(safePrice)}, this takes over a year on a balanced pace (${balancedPlan.durationLabel}). Consider pairing a relaxed saving cadence with sale vouchers or upfront savings.`;
  }

  let accelerationTip: string | null = null;
  if (
    spending.hasSpendingHistory &&
    spending.topDiscretionaryCategory &&
    spending.topDiscretionaryMonthly > 0 &&
    balancedPlan.daysToGoal > 3 &&
    balancedPlan.dailySave > 0
  ) {
    const monthlyTrim = Math.round(spending.topDiscretionaryMonthly * 0.2);
    const extraDaily = monthlyTrim / 30;
    if (extraDaily >= 1) {
      const acceleratedDays = Math.max(
        1,
        Math.ceil(remainingTarget / (balancedPlan.dailySave + extraDaily))
      );
      const daysSaved = Math.max(0, balancedPlan.daysToGoal - acceleratedDays);
      if (daysSaved > 0) {
        accelerationTip = `Trimming ${spending.topDiscretionaryCategory} by 20% (~${money(monthlyTrim)}/mo) adds ${money(Math.round(extraDaily))}/day and gets you there ${formatDuration(daysSaved)} sooner.`;
      }
    }
  } else if (!spending.hasSpendingHistory && safePrice > 0) {
    accelerationTip =
      "Log a few daily expenses in Transactions to unlock category cutback predictions tailored to your habits.";
  }

  const priorityGoals = params.goals.filter(
    (goal) =>
      (goal.priority === "Essential" || goal.priority === "High") && goal.saved < goal.target
  );
  let goalImpactNote: string | null = null;
  if (priorityGoals.length > 0) {
    const remainingPriorityTotal = priorityGoals.reduce(
      (sum, goal) => sum + Math.max(0, goal.target - goal.saved),
      0
    );
    goalImpactNote = `You have ${priorityGoals.length} active ${priorityGoals.length === 1 ? "essential/high goal" : "essential/high goals"} with ${money(remainingPriorityTotal)} remaining. Keep those funded alongside this purchase.`;
  }

  let saleSavingsNote: string | null = null;
  if (remainingTarget > 0 && balancedPlan.dailySave > 0 && balancedPlan.daysToGoal > 7) {
    const discountedRemaining = Math.max(0, remainingTarget - safePrice * 0.15);
    const discountedDays = Math.ceil(discountedRemaining / balancedPlan.dailySave);
    const daysShaved = Math.max(0, balancedPlan.daysToGoal - discountedDays);
    if (daysShaved > 0) {
      saleSavingsNote = `Waiting for a 15% store voucher or payday sale saves ${money(Math.round(safePrice * 0.15))} and trims ${formatDuration(daysShaved)} off your Balanced plan.`;
    }
  }

  return {
    allowance,
    spending,
    remainingTarget,
    upfrontApplied,
    verdict,
    verdictTitle,
    verdictDetail,
    plans,
    accelerationTip,
    goalImpactNote,
    saleSavingsNote,
  };
}
