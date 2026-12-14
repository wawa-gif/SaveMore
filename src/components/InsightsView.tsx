"use client";

import { PixelIcon } from "@/components/PixelIcons";
import { analyzeSpending, normalizeAllowance } from "@/lib/predictiveEngine";
import type { Goal, Transaction, UserProfile } from "@/lib/types";
import { money } from "@/lib/types";

type InsightsViewProps = {
  profile: UserProfile;
  transactions: Transaction[];
  goals: Goal[];
  safeToSave: number;
  onNavigateTransactions: () => void;
};

export function InsightsView({
  profile,
  transactions,
  goals,
  safeToSave,
  onNavigateTransactions,
}: InsightsViewProps) {
  const normalized = normalizeAllowance(profile.allowanceAmount, profile.allowanceFrequency);
  const spending = analyzeSpending(transactions, normalized.daily);
  const expenses = transactions.filter((item) => item.kind === "expense");
  const totalExpenses = expenses.reduce((sum, item) => sum + item.amount, 0);

  const categoryTotals = Array.from(
    expenses.reduce((map, item) => {
      map.set(item.category, (map.get(item.category) ?? 0) + item.amount);
      return map;
    }, new Map<string, number>())
  ).sort((a, b) => b[1] - a[1]);

  const totalGoalTarget = goals.reduce((sum, goal) => sum + goal.target, 0);
  const totalGoalSaved = goals.reduce((sum, goal) => sum + goal.saved, 0);

  return (
    <>
      <div className="page-intro">
        <div>
          <p className="eyebrow">PATTERNS FROM YOUR LOCAL LEDGER</p>
          <h1>
            Insights<span>.</span>
          </h1>
          <p className="intro-copy">
            Every figure below is computed directly from your allowance and recorded transactions.
          </p>
        </div>
      </div>

      <div className="insight-grid">
        <div className="insight panel">
          <div className="insight-icon">
            <PixelIcon name="sparkle" size={16} />
          </div>
          <div>
            <p className="eyebrow">ALLOWANCE BASELINE</p>
            {profile.allowanceAmount > 0 ? (
              <p>
                Your <strong>{money(profile.allowanceAmount)}</strong>{" "}
                {profile.allowanceFrequency} allowance scales to{" "}
                <strong>{money(normalized.daily)}/day</strong>,{" "}
                <strong>{money(normalized.monthly)}/mo</strong>, and{" "}
                <strong>{money(normalized.yearly)}/yr</strong>.
              </p>
            ) : (
              <p>
                No allowance set yet. Configure your daily, monthly, or yearly allowance in Settings
                or the Purchase Planner.
              </p>
            )}
          </div>
        </div>

        <div className="insight panel">
          <div className="insight-icon">
            <PixelIcon name="coin" size={16} />
          </div>
          <div>
            <p className="eyebrow">SPENDING PACING</p>
            {spending.hasSpendingHistory ? (
              <p>
                Your logged expenses average{" "}
                <strong>{money(spending.observedDailySpend)}/day</strong> across {expenses.length}{" "}
                {expenses.length === 1 ? "entry" : "entries"}.{" "}
                {profile.allowanceAmount > 0 &&
                  (spending.isOverspending
                    ? "That is close to or above your daily allowance — keep your safety buffer guarded."
                    : `Leaving roughly ${money(Math.max(0, normalized.daily - spending.observedDailySpend))}/day of headroom.`)}
              </p>
            ) : (
              <p>
                Your flexible saving ceiling right now is <strong>{money(safeToSave)}</strong> after
                protecting your {money(profile.safetyBuffer)} safety buffer.
              </p>
            )}
          </div>
        </div>

        <div className="insight panel">
          <div className="insight-icon">
            <PixelIcon name="jar" size={16} />
          </div>
          <div>
            <p className="eyebrow">TOP CATEGORY &amp; GOALS</p>
            {spending.topDiscretionaryCategory ? (
              <p>
                Highest discretionary category: <strong>{spending.topDiscretionaryCategory}</strong>{" "}
                (~{money(spending.topDiscretionaryMonthly)}/mo). Goals funded:{" "}
                <strong>{money(totalGoalSaved)}</strong> of {money(totalGoalTarget)}.
              </p>
            ) : (
              <p>
                Log expenses to uncover your highest spending category. Goals currently hold{" "}
                <strong>{money(totalGoalSaved)}</strong> across {goals.length}{" "}
                {goals.length === 1 ? "goal" : "goals"}.
              </p>
            )}
          </div>
        </div>
      </div>

      {categoryTotals.length > 0 ? (
        <section className="panel category-breakdown-panel">
          <p className="eyebrow">EXPENSE DISTRIBUTION</p>
          <h2>Where your money goes</h2>
          <div className="category-bars">
            {categoryTotals.map(([category, amount]) => {
              const pct = totalExpenses > 0 ? Math.round((amount / totalExpenses) * 100) : 0;
              return (
                <div className="category-bar-row" key={category}>
                  <div className="category-bar-head">
                    <strong>{category}</strong>
                    <span>
                      {money(amount)} ({pct}%)
                    </span>
                  </div>
                  <div className="goal-meter">
                    <i className="green" style={{ width: `${Math.min(100, pct)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        <div className="empty-state panel">
          <p className="eyebrow">BUILD YOUR BASELINE</p>
          <h2>No expenses recorded yet.</h2>
          <p>
            Add a few daily expenses in Transactions to unlock category breakdowns and faster
            cutback predictions in the Purchase Planner.
          </p>
          <button type="button" className="primary-action" onClick={onNavigateTransactions}>
            Add transaction ↗
          </button>
        </div>
      )}

      <div className="panel principles">
        <p className="eyebrow">HOW SAVEMORE THINKS</p>
        <h2>Plans should bend with real life.</h2>
        <p>
          We protect your safety buffer first, normalize your daily, monthly, or yearly allowance
          into one clear saving rhythm, and store everything privately inside your browser.
        </p>
      </div>
    </>
  );
}
