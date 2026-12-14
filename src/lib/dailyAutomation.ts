import { normalizeAllowance } from "@/lib/predictiveEngine";
import type { AppState, Transaction } from "@/lib/types";

const MAX_BACKFILL_DAYS = 365;

function parseIsoUtc(iso: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const ms = Date.UTC(year, month - 1, day);
  return Number.isFinite(ms) ? ms : null;
}

export function diffCalendarDays(fromIso: string, toIso: string): number {
  const fromMs = parseIsoUtc(fromIso);
  const toMs = parseIsoUtc(toIso);
  if (fromMs === null || toMs === null) return 0;
  return Math.round((toMs - fromMs) / (1000 * 60 * 60 * 24));
}

export function addCalendarDays(iso: string, offsetDays: number): string {
  const baseMs = parseIsoUtc(iso);
  if (baseMs === null) return iso;
  const next = new Date(baseMs + offsetDays * 86_400_000);
  const year = next.getUTCFullYear();
  const month = String(next.getUTCMonth() + 1).padStart(2, "0");
  const day = String(next.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function applyDailySync(
  state: AppState,
  todayIso: string
): {
  nextState: AppState;
  changed: boolean;
  autoLoggedCount: number;
  missedDays: number;
} {
  if (!state.profile.setupCompleted || !todayIso || parseIsoUtc(todayIso) === null) {
    return { nextState: state, changed: false, autoLoggedCount: 0, missedDays: 0 };
  }

  let changed = false;
  const engagement = { ...state.engagement };
  const automation = { ...state.automation };
  let transactions = state.transactions;
  let dayDiff = 0;

  // A. Track consecutive login streak & missed days
  if (!engagement.lastVisitDate) {
    engagement.currentStreak = 1;
    engagement.longestStreak = Math.max(1, engagement.longestStreak);
    engagement.lastVisitDate = todayIso;
    engagement.missedDaysOnReturn = 0;
    engagement.autoLoggedDaysCount = 0;
    engagement.autoLoggedTotalAmount = 0;
    changed = true;
  } else {
    dayDiff = diffCalendarDays(engagement.lastVisitDate, todayIso);
    if (dayDiff === 1) {
      engagement.currentStreak = Math.max(1, engagement.currentStreak) + 1;
      engagement.longestStreak = Math.max(engagement.longestStreak, engagement.currentStreak);
      engagement.lastVisitDate = todayIso;
      engagement.missedDaysOnReturn = 0;
      engagement.autoLoggedDaysCount = 0;
      engagement.autoLoggedTotalAmount = 0;
      changed = true;
    } else if (dayDiff >= 2) {
      const missed = dayDiff - 1;
      engagement.currentStreak = 1;
      engagement.longestStreak = Math.max(1, engagement.longestStreak);
      engagement.lastVisitDate = todayIso;
      engagement.missedDaysOnReturn = missed;
      engagement.absenceAcknowledgedDate = null;
      engagement.autoLoggedDaysCount = 0;
      engagement.autoLoggedTotalAmount = 0;
      changed = true;
    } else if (engagement.currentStreak <= 0) {
      engagement.currentStreak = 1;
      engagement.longestStreak = Math.max(1, engagement.longestStreak);
      changed = true;
    }
  }

  // B. Automated daily allowance logging (runs independently of login streak)
  const dailyAmount =
    state.profile.allowanceAmount > 0
      ? Math.round(
          normalizeAllowance(state.profile.allowanceAmount, state.profile.allowanceFrequency).daily
        )
      : 0;

  let autoLoggedCount = 0;

  if (automation.autoLogDailyAllowance && dailyAmount > 0) {
    let targetDates: string[] = [];

    if (!automation.lastAutoLoggedDate) {
      const alreadyHasTodayAllowance = transactions.some(
        (tx) =>
          tx.kind === "income" &&
          tx.category === "Allowance" &&
          tx.occurredOn === todayIso
      );
      if (!alreadyHasTodayAllowance) {
        targetDates = [todayIso];
      } else {
        automation.lastAutoLoggedDate = todayIso;
        changed = true;
      }
    } else {
      const autoDiff = diffCalendarDays(automation.lastAutoLoggedDate, todayIso);
      if (autoDiff > 0) {
        const clamped = Math.min(autoDiff, MAX_BACKFILL_DAYS);
        const startOffset = autoDiff - clamped + 1;
        for (let offset = startOffset; offset <= autoDiff; offset++) {
          targetDates.push(addCalendarDays(automation.lastAutoLoggedDate, offset));
        }
      }
    }

    if (targetDates.length > 0) {
      const existingIds = new Set(transactions.map((tx) => tx.id));
      const newEntries: Transaction[] = [];

      for (const dateIso of targetDates) {
        const id = `auto-allowance-${dateIso}`;
        if (existingIds.has(id)) continue;
        newEntries.push({
          id,
          title: "Auto daily allowance",
          category: "Allowance",
          amount: dailyAmount,
          kind: "income",
          occurredOn: dateIso,
        });
      }

      if (newEntries.length > 0) {
        // Prepend newest date first
        transactions = [...newEntries.reverse(), ...transactions];
        autoLoggedCount = newEntries.length;
        if (engagement.missedDaysOnReturn > 0 || dayDiff >= 2) {
          engagement.autoLoggedDaysCount = autoLoggedCount;
          engagement.autoLoggedTotalAmount = autoLoggedCount * dailyAmount;
        }
        changed = true;
      }

      if (automation.lastAutoLoggedDate !== todayIso) {
        automation.lastAutoLoggedDate = todayIso;
        changed = true;
      }
    }
  }

  if (!changed) {
    return {
      nextState: state,
      changed: false,
      autoLoggedCount: 0,
      missedDays: engagement.missedDaysOnReturn,
    };
  }

  return {
    nextState: {
      ...state,
      transactions,
      automation,
      engagement,
    },
    changed: true,
    autoLoggedCount,
    missedDays: engagement.missedDaysOnReturn,
  };
}
