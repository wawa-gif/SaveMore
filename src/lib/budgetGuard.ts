import { normalizeAllowance } from "@/lib/predictiveEngine";
import type { EngagementState, Transaction, UserProfile } from "@/lib/types";
import { money } from "@/lib/types";

export type GuardSeverity = "calm" | "caution" | "danger";

export type BudgetGuardStatus = {
  signature: string;
  severity: GuardSeverity;
  badge: string;
  title: string;
  message: string;
  todaySpent: number;
  dailyBudget: number;
  roomToSpend: number;
  overDailyBy: number;
  bufferShortfall: number;
  missedDays: number;
  absenceNote: string | null;
  hasWarning: boolean;
};

export function evaluateBudgetGuard(params: {
  profile: UserProfile;
  transactions: Transaction[];
  todayIso: string;
  engagement?: EngagementState;
}): BudgetGuardStatus {
  const { profile, transactions, todayIso, engagement } = params;

  const income = transactions
    .filter((item) => item.kind === "income")
    .reduce((sum, item) => sum + item.amount, 0);
  const expenses = transactions
    .filter((item) => item.kind === "expense")
    .reduce((sum, item) => sum + item.amount, 0);

  const hasExpenses = transactions.some((item) => item.kind === "expense" && item.amount > 0);
  const balance = profile.startingBalance + income - expenses;
  const roomToSpend = Math.max(balance - profile.safetyBuffer, 0);

  const dailyBudget =
    profile.allowanceAmount > 0
      ? Math.round(
          normalizeAllowance(profile.allowanceAmount, profile.allowanceFrequency).daily
        )
      : 0;

  const todaySpent = todayIso
    ? transactions
        .filter((item) => item.kind === "expense" && item.occurredOn === todayIso)
        .reduce((sum, item) => sum + item.amount, 0)
    : 0;

  const overDailyBy = dailyBudget > 0 ? Math.max(0, Math.round(todaySpent - dailyBudget)) : 0;
  const bufferShortfall = hasExpenses ? Math.max(0, Math.round(profile.safetyBuffer - balance)) : 0;

  const showAbsencePrompt = Boolean(
    engagement &&
      engagement.missedDaysOnReturn > 0 &&
      todayIso &&
      engagement.absenceAcknowledgedDate !== todayIso
  );
  const missedDays = showAbsencePrompt && engagement ? engagement.missedDaysOnReturn : 0;
  const autoCount = showAbsencePrompt && engagement ? engagement.autoLoggedDaysCount : 0;
  const autoTotal = showAbsencePrompt && engagement ? engagement.autoLoggedTotalAmount : 0;

  const absenceNote = showAbsencePrompt
    ? autoCount > 0
      ? `You didn't log in for ${missedDays} ${missedDays === 1 ? "day" : "days"}. I auto-logged ${autoCount} ${autoCount === 1 ? "day" : "days"} of daily allowance (${money(autoTotal)}) while you were away — log any missed expenses and adjust your savings plan.`
      : `You didn't log in for ${missedDays} ${missedDays === 1 ? "day" : "days"}. Record any missed expenses or income and adjust your savings goals to stay on track.`
    : null;

  // 1. Both over daily budget AND over room to spend (into safety buffer)
  if (dailyBudget > 0 && todaySpent > dailyBudget && hasExpenses && balance < profile.safetyBuffer) {
    const severity: GuardSeverity = "danger";
    return {
      signature: `${severity}:double:${Math.round(todaySpent)}:${bufferShortfall}:${missedDays}`,
      severity,
      badge: "DOUBLE ALERT",
      title: "Over daily budget & room to spend!",
      message: `You spent ${money(overDailyBy)} past your ${money(dailyBudget)} daily budget and dipped ${money(bufferShortfall)} into your safety buffer.`,
      todaySpent,
      dailyBudget,
      roomToSpend,
      overDailyBy,
      bufferShortfall,
      missedDays,
      absenceNote,
      hasWarning: true,
    };
  }

  // 2. Over room to spend (balance fell below safety buffer after expenses)
  if (hasExpenses && balance < profile.safetyBuffer) {
    const severity: GuardSeverity = "danger";
    return {
      signature: `${severity}:room:${bufferShortfall}:${Math.round(expenses)}:${missedDays}`,
      severity,
      badge: "ROOM EXCEEDED",
      title: "You went over your room to spend!",
      message:
        balance < 0
          ? `Your balance is ${money(Math.abs(balance))} below ₱0 and ${money(bufferShortfall)} past your ${money(profile.safetyBuffer)} safety buffer.`
          : `Recent spending dipped ${money(bufferShortfall)} into your ${money(profile.safetyBuffer)} safety buffer. Pause extra treats for now.`,
      todaySpent,
      dailyBudget,
      roomToSpend,
      overDailyBy,
      bufferShortfall,
      missedDays,
      absenceNote,
      hasWarning: true,
    };
  }

  // 3. Over daily budget
  if (dailyBudget > 0 && todaySpent > dailyBudget) {
    const severity: GuardSeverity = "danger";
    return {
      signature: `${severity}:daily:${Math.round(todaySpent)}:${dailyBudget}:${missedDays}`,
      severity,
      badge: "OVER DAILY BUDGET",
      title: "Over today's daily budget!",
      message: `Today's expenses (${money(todaySpent)}) passed your ${money(dailyBudget)} daily budget by ${money(overDailyBy)}.`,
      todaySpent,
      dailyBudget,
      roomToSpend,
      overDailyBy,
      bufferShortfall,
      missedDays,
      absenceNote,
      hasWarning: true,
    };
  }

  // 4. Welcome-back absence advice when user skipped 1+ days
  if (showAbsencePrompt && absenceNote) {
    const severity: GuardSeverity = "caution";
    return {
      signature: `${severity}:absence:${todayIso}:${missedDays}:${autoCount}`,
      severity,
      badge: "WELCOME BACK",
      title: `You missed ${missedDays} ${missedDays === 1 ? "day" : "days"} — adjust savings`,
      message: absenceNote,
      todaySpent,
      dailyBudget,
      roomToSpend,
      overDailyBy,
      bufferShortfall,
      missedDays,
      absenceNote: null,
      hasWarning: true,
    };
  }

  // 5. Near daily budget (>= 85%)
  if (dailyBudget > 0 && todaySpent >= dailyBudget * 0.85) {
    const remainingToday = Math.max(0, Math.round(dailyBudget - todaySpent));
    const severity: GuardSeverity = "caution";
    return {
      signature: `${severity}:near-daily:${Math.round(todaySpent)}:${dailyBudget}`,
      severity,
      badge: "DAILY HEADS-UP",
      title: "Getting close to today's limit",
      message:
        remainingToday > 0
          ? `You have ${money(remainingToday)} left in today's ${money(dailyBudget)} daily budget.`
          : `You hit your exact ${money(dailyBudget)} daily budget today. Any extra spend will go over.`,
      todaySpent,
      dailyBudget,
      roomToSpend,
      overDailyBy,
      bufferShortfall,
      missedDays: 0,
      absenceNote: null,
      hasWarning: true,
    };
  }

  // 6. Room to spend running tight (< 1 day's allowance)
  if (hasExpenses && dailyBudget > 0 && roomToSpend < dailyBudget) {
    const severity: GuardSeverity = "caution";
    return {
      signature: `${severity}:tight-room:${Math.round(roomToSpend)}:${dailyBudget}`,
      severity,
      badge: "TIGHT ROOM",
      title: "Room to spend is running low",
      message: `Only ${money(roomToSpend)} of safe room remains above your ${money(profile.safetyBuffer)} safety buffer — less than one day's budget.`,
      todaySpent,
      dailyBudget,
      roomToSpend,
      overDailyBy,
      bufferShortfall,
      missedDays: 0,
      absenceNote: null,
      hasWarning: true,
    };
  }

  // 7. Healthy / Calm
  const remainingToday = dailyBudget > 0 ? Math.max(0, Math.round(dailyBudget - todaySpent)) : 0;
  return {
    signature: `calm:${Math.round(todaySpent)}:${Math.round(roomToSpend)}`,
    severity: "calm",
    badge: "BARISTA AI",
    title: dailyBudget > 0 ? "Your café ledger looks steady" : "Set an allowance anytime",
    message:
      dailyBudget > 0
        ? `You have ${money(remainingToday)} left in today's ${money(dailyBudget)} budget and ${money(roomToSpend)} safe room to spend.`
        : `You have ${money(roomToSpend)} safe room above your buffer. Set an allowance in Settings to track daily budget warnings.`,
    todaySpent,
    dailyBudget,
    roomToSpend,
    overDailyBy,
    bufferShortfall,
    missedDays: 0,
    absenceNote: null,
    hasWarning: false,
  };
}
