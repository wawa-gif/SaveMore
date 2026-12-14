"use client";

import { FormEvent, ReactNode, useEffect, useState } from "react";
import { CafeAiCompanion } from "@/components/CafeAiCompanion";
import { InsightsView } from "@/components/InsightsView";
import { OnboardingSetup } from "@/components/OnboardingSetup";
import {
  CafeAmbientMotes,
  CafeAwningBar,
  PixelCoffeeMug,
  PixelEqualizer,
  PixelIcon,
  SeasonBadgeIcon,
  type PixelIconName,
} from "@/components/PixelIcons";
import { PlannerDraft, PurchasePlanner } from "@/components/PurchasePlanner";
import { QuickGuideModal } from "@/components/QuickGuideModal";
import { SettingsView } from "@/components/SettingsView";
import { evaluateBudgetGuard } from "@/lib/budgetGuard";
import { cafeAudio, getSeasonTrackLabel } from "@/lib/cafeAudio";
import { estimateReadyDateFromPace, normalizeAllowance } from "@/lib/predictiveEngine";
import { resolveSeasonTheme } from "@/lib/seasonTheme";
import {
  createSampleState,
  DEFAULT_STATE,
  syncDailyCheckInAndAllowance,
  useAppState,
  useGeminiApiKey,
} from "@/lib/storage";
import type {
  AllowanceFrequency,
  AppState,
  AudioSettings,
  Goal,
  GoalColor,
  GoalPriority,
  SeasonPreference,
  SfxKind,
  Transaction,
  UserProfile,
  View,
  WishlistItem,
} from "@/lib/types";
import { CATEGORIES, createId, money, todayIsoDate } from "@/lib/types";

const NAV_ITEMS: Array<{ view: View; icon: PixelIconName }> = [
  { view: "Dashboard", icon: "dashboard" },
  { view: "Transactions", icon: "transactions" },
  { view: "Goals", icon: "goals" },
  { view: "Wishlist", icon: "wishlist" },
  { view: "Insights", icon: "insights" },
  { view: "Plan a Purchase", icon: "planner" },
];

const PRIORITY_COLOR_MAP: Record<GoalPriority, GoalColor> = {
  Essential: "green",
  High: "orange",
  Normal: "blue",
  Low: "blue",
};

const TRANSACTIONS_PER_PAGE = 7;

function buildPageNumbers(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 5) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }
  const pages = Array.from(
    new Set([
      1,
      total,
      Math.max(1, current - 1),
      Math.min(total, Math.max(1, current)),
      Math.min(total, current + 1),
    ])
  ).sort((a, b) => a - b);

  const items: Array<number | "ellipsis"> = [];
  for (const num of pages) {
    const prev = items[items.length - 1];
    if (typeof prev === "number" && num - prev > 1) {
      items.push("ellipsis");
    }
    items.push(num);
  }
  return items;
}

export default function Home() {
  const { state, setState, isClient } = useAppState();
  const [geminiKey, setGeminiKey] = useGeminiApiKey();

  const [active, setActive] = useState<View>("Dashboard");
  const [notice, setNotice] = useState("");
  const [txFilter, setTxFilter] = useState<"all" | "income" | "expense">("all");
  const [txPage, setTxPage] = useState(1);
  const [plannerDraft, setPlannerDraft] = useState<PlannerDraft | null>(null);
  const [plannerInstanceKey, setPlannerInstanceKey] = useState(0);
  const [settingsInstanceKey, setSettingsInstanceKey] = useState(0);
  const [guideManualOpen, setGuideManualOpen] = useState(false);

  const seasonTheme = resolveSeasonTheme(state.seasonPreference, isClient);
  const isGuideOpen =
    isClient && state.profile.setupCompleted && (!state.guideCompleted || guideManualOpen);

  useEffect(() => {
    document.documentElement.classList.toggle("dark-mode", state.dark);
    document.documentElement.dataset.season = seasonTheme.id;
  }, [state.dark, seasonTheme.id]);

  useEffect(() => {
    cafeAudio.setSeason(seasonTheme.id);
    cafeAudio.setMusicVolume(state.audio.musicVolume);
    cafeAudio.setSfxVolume(state.audio.sfxVolume);
  }, [seasonTheme.id, state.audio.musicVolume, state.audio.sfxVolume]);

  useEffect(() => {
    if (!state.audio.musicEnabled) {
      cafeAudio.stopMusic();
      return;
    }
    if (cafeAudio.isPlaying()) return;

    const resumeOnGesture = () => {
      void cafeAudio.startMusic(seasonTheme.id, state.audio.musicVolume);
    };

    window.addEventListener("pointerdown", resumeOnGesture, { once: true });
    window.addEventListener("keydown", resumeOnGesture, { once: true });
    return () => {
      window.removeEventListener("pointerdown", resumeOnGesture);
      window.removeEventListener("keydown", resumeOnGesture);
    };
  }, [state.audio.musicEnabled, state.audio.musicVolume, seasonTheme.id]);

  useEffect(() => {
    if (!isClient || !state.profile.setupCompleted) return;
    const result = syncDailyCheckInAndAllowance(todayIsoDate());
    if (result.autoLoggedCount > 0) {
      const timer = window.setTimeout(() => {
        setNotice(
          `Auto-logged ${result.autoLoggedCount} ${result.autoLoggedCount === 1 ? "day" : "days"} of daily allowance.`
        );
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [
    isClient,
    state.profile.setupCompleted,
    state.profile.allowanceAmount,
    state.profile.allowanceFrequency,
    state.automation.autoLogDailyAllowance,
  ]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => {
      setNotice("");
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const playSfx = (kind: SfxKind) => {
    cafeAudio.playSfx(kind, state.audio.sfxEnabled, state.audio.sfxVolume);
  };

  const handleToggleMusic = () => {
    const nextEnabled = !state.audio.musicEnabled;
    if (nextEnabled) {
      void cafeAudio.startMusic(seasonTheme.id, state.audio.musicVolume);
      playSfx("toggle");
      showNotice(`Playing ${getSeasonTrackLabel(seasonTheme.id)}.`);
    } else {
      cafeAudio.stopMusic();
      playSfx("toggle");
      showNotice("Café music paused.");
    }
    setState((prev) => ({
      ...prev,
      audio: { ...prev.audio, musicEnabled: nextEnabled },
    }));
  };

  const handleUpdateAudio = (patch: Partial<AudioSettings>) => {
    setState((prev) => ({
      ...prev,
      audio: { ...prev.audio, ...patch },
    }));
    if (typeof patch.sfxEnabled === "boolean") {
      cafeAudio.playSfx("toggle", patch.sfxEnabled, patch.sfxVolume ?? state.audio.sfxVolume);
    }
  };

  const showNotice = (message: string) => {
    setNotice(message);
  };

  const navigate = (view: View) => {
    playSfx("tap");
    if (view === "Plan a Purchase" && active !== "Plan a Purchase") {
      setPlannerDraft(null);
      setPlannerInstanceKey((prev) => prev + 1);
    }
    setActive(view);
  };

  const openGuideTour = () => {
    setActive("Dashboard");
    setGuideManualOpen(true);
  };

  const handleCompleteOnboarding = (profile: UserProfile, autoLogDailyAllowance: boolean) => {
    playSfx("success");
    setState((prev) => ({
      ...prev,
      profile,
      automation: {
        autoLogDailyAllowance,
        lastAutoLoggedDate: null,
      },
      guideCompleted: false,
    }));
    openGuideTour();
    setSettingsInstanceKey((prev) => prev + 1);
    showNotice("Allowance profile saved locally.");
  };

  const handleToggleAutoLog = () => {
    const nextEnabled = !state.automation.autoLogDailyAllowance;
    playSfx("toggle");
    const today = todayIsoDate();
    setState((prev) => ({
      ...prev,
      automation: {
        autoLogDailyAllowance: nextEnabled,
        lastAutoLoggedDate: nextEnabled ? null : prev.automation.lastAutoLoggedDate,
      },
    }));
    showNotice(
      nextEnabled
        ? "Auto-logging of daily allowance enabled."
        : "Auto-logging of daily allowance turned off."
    );
    if (nextEnabled) {
      window.setTimeout(() => {
        syncDailyCheckInAndAllowance(today);
      }, 0);
    }
  };

  const handleLoadSample = () => {
    playSfx("sparkle");
    const wasNewSetup = !state.profile.setupCompleted;
    const sample = createSampleState();
    setState((prev) => ({
      ...sample,
      audio: prev.audio,
      guideCompleted: wasNewSetup ? false : prev.guideCompleted,
    }));
    if (wasNewSetup) {
      setGuideManualOpen(true);
    }
    setSettingsInstanceKey((prev) => prev + 1);
    setPlannerInstanceKey((prev) => prev + 1);
    setActive("Dashboard");
    showNotice("Sample data loaded into browser local storage.");
  };

  const handleSkipOnboarding = () => {
    playSfx("tap");
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        name: prev.profile.name || "Friend",
        setupCompleted: true,
      },
      guideCompleted: false,
    }));
    openGuideTour();
  };

  if (isClient && !state.profile.setupCompleted) {
    return (
      <OnboardingSetup
        dark={state.dark}
        seasonTheme={seasonTheme}
        musicEnabled={state.audio.musicEnabled}
        onToggleDark={() => {
          playSfx("toggle");
          setState((prev) => ({ ...prev, dark: !prev.dark }));
        }}
        onToggleMusic={handleToggleMusic}
        onPlaySfx={playSfx}
        onComplete={handleCompleteOnboarding}
        onLoadSample={handleLoadSample}
        onSkip={handleSkipOnboarding}
      />
    );
  }

  const income = state.transactions
    .filter((item) => item.kind === "income")
    .reduce((sum, item) => sum + item.amount, 0);
  const expenses = state.transactions
    .filter((item) => item.kind === "expense")
    .reduce((sum, item) => sum + item.amount, 0);
  const balance = state.profile.startingBalance + income - expenses;
  const safeToSave = Math.max(balance - state.profile.safetyBuffer, 0);

  const displayName = state.profile.name.trim() || "Friend";
  const normalizedAllowance = normalizeAllowance(
    state.profile.allowanceAmount,
    state.profile.allowanceFrequency
  );

  const todayDisplay = isClient
    ? new Date().toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Local Workspace";

  const guardStatus = evaluateBudgetGuard({
    profile: state.profile,
    transactions: state.transactions,
    todayIso: isClient ? todayIsoDate() : "",
    engagement: state.engagement,
  });

  const handleAddTransaction = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const title = String(data.get("title") || "").trim();
    const amount = Number(data.get("amount"));
    const kind = data.get("kind") === "income" ? "income" : "expense";
    const category = String(data.get("category") || "Other");
    const occurredOn = String(data.get("occurredOn") || todayIsoDate());

    if (!title || !Number.isFinite(amount) || amount <= 0) return;

    const newTx: Transaction = {
      id: createId("tx"),
      title,
      category,
      amount,
      kind,
      occurredOn,
    };

    const nextTransactions = [newTx, ...state.transactions];
    const nextGuard = evaluateBudgetGuard({
      profile: state.profile,
      transactions: nextTransactions,
      todayIso: todayIsoDate(),
    });

    setState((prev) => ({
      ...prev,
      transactions: [newTx, ...prev.transactions],
    }));
    setTxPage(1);
    form.reset();
    if (newTx.kind === "expense" && nextGuard.hasWarning) {
      playSfx("error");
    } else {
      playSfx("coin");
    }
    showNotice("Transaction saved to browser storage.");
  };

  const handleLogAllowance = () => {
    if (state.profile.allowanceAmount <= 0) return;
    const freqLabel =
      state.profile.allowanceFrequency.charAt(0).toUpperCase() +
      state.profile.allowanceFrequency.slice(1);
    const newTx: Transaction = {
      id: createId("tx"),
      title: `${freqLabel} allowance`,
      category: "Allowance",
      amount: state.profile.allowanceAmount,
      kind: "income",
      occurredOn: todayIsoDate(),
    };
    setState((prev) => ({
      ...prev,
      transactions: [newTx, ...prev.transactions],
    }));
    setTxPage(1);
    playSfx("coin");
    showNotice(`Logged ${money(state.profile.allowanceAmount)} allowance.`);
  };

  const handleDeleteTransaction = (id: string) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((item) => item.id !== id),
    }));
    playSfx("delete");
    showNotice("Transaction removed.");
  };

  const handleAddGoal = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const title = String(data.get("title") || "").trim();
    const target = Number(data.get("target"));
    const priority = (String(data.get("priority") || "Normal") as GoalPriority) || "Normal";
    const due = String(data.get("due") || "").trim() || "No date";

    if (!title || !Number.isFinite(target) || target <= 0) return;

    const newGoal: Goal = {
      id: createId("goal"),
      title,
      saved: 0,
      target,
      priority,
      due,
      color: PRIORITY_COLOR_MAP[priority] ?? "blue",
    };

    setState((prev) => ({
      ...prev,
      goals: [newGoal, ...prev.goals],
    }));
    form.reset();
    playSfx("success");
    showNotice("Savings goal created.");
  };

  const handleContributeGoal = (goalId: string, delta: number) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((goal) =>
        goal.id === goalId
          ? { ...goal, saved: Math.min(goal.target, goal.saved + delta) }
          : goal
      ),
    }));
    playSfx("coin");
    showNotice(`Added ${money(delta)} toward your goal.`);
  };

  const handleDeleteGoal = (goalId: string) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.filter((goal) => goal.id !== goalId),
    }));
    playSfx("delete");
    showNotice("Goal removed.");
  };

  const handleSaveToWishlist = (item: WishlistItem) => {
    setState((prev) => ({
      ...prev,
      wishlist: [item, ...prev.wishlist],
    }));
    setActive("Wishlist");
    playSfx("success");
    showNotice("Saved product & predictive plan to your wishlist.");
  };

  const handleCreateGoalFromPlanner = (goal: Goal) => {
    setState((prev) => ({
      ...prev,
      goals: [goal, ...prev.goals],
    }));
    setActive("Goals");
    playSfx("success");
    showNotice("Savings goal created from your purchase plan.");
  };

  const handlePromoteWishlistToGoal = (item: WishlistItem) => {
    const liveSaved = item.price > 0 ? Math.min(item.price, Math.max(0, safeToSave)) : 0;
    const remaining = Math.max(0, item.price - liveSaved);
    const liveDue =
      remaining === 0
        ? "Today"
        : item.recommendedPerPeriod && item.period
          ? estimateReadyDateFromPace(remaining, item.recommendedPerPeriod, item.period)
          : item.estimatedDate || "No date";
    const newGoal: Goal = {
      id: createId("goal"),
      title: item.title,
      saved: liveSaved,
      target: item.price,
      priority: "Normal",
      due: liveDue,
      color: remaining === 0 ? "green" : "orange",
      sourceUrl: item.sourceUrl,
    };
    setState((prev) => ({
      ...prev,
      goals: [newGoal, ...prev.goals],
    }));
    setActive("Goals");
    playSfx("success");
    showNotice(`Promoted "${item.title}" to Savings Goals.`);
  };

  const handleReplanWishlistItem = (item: WishlistItem) => {
    setPlannerDraft({
      url: item.sourceUrl || `https://${item.store.toLowerCase()}.ph`,
      title: item.title,
      price: item.price,
      store: item.store,
      category: item.category,
    });
    setPlannerInstanceKey((prev) => prev + 1);
    setActive("Plan a Purchase");
  };

  const handleRemoveWishlistItem = (id: string) => {
    setState((prev) => ({
      ...prev,
      wishlist: prev.wishlist.filter((item) => item.id !== id),
    }));
    playSfx("delete");
    showNotice("Removed from wishlist.");
  };

  const handleSaveAllowanceFromPlanner = (amount: number, frequency: AllowanceFrequency) => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        allowanceAmount: amount,
        allowanceFrequency: frequency,
        setupCompleted: true,
      },
    }));
    setSettingsInstanceKey((prev) => prev + 1);
    playSfx("success");
    showNotice(`Allowance updated to ${money(amount)} / ${frequency}.`);
  };

  const handleResetAll = () => {
    cafeAudio.stopMusic();
    playSfx("delete");
    setGuideManualOpen(false);
    setState(() => DEFAULT_STATE);
    setGeminiKey("");
    setSettingsInstanceKey((prev) => prev + 1);
    setPlannerInstanceKey((prev) => prev + 1);
    setActive("Dashboard");
    showNotice("All local data cleared.");
  };

  const handleCloseGuide = (completed: boolean) => {
    setGuideManualOpen(false);
    setState((prev) => ({
      ...prev,
      guideCompleted: true,
    }));
    if (completed) {
      showNotice("You're all set! Open Quick Guide anytime from the sidebar.");
    }
  };

  return (
    <main
      className={state.dark ? "app-shell dark-mode" : "app-shell"}
      data-season={seasonTheme.id}
    >
      <CafeAmbientMotes season={seasonTheme.id} />
      <aside className="sidebar">
        <CafeAwningBar />
        <div className="sidebar-inner">
          <div className="brand">
            <PixelCoffeeMug steaming size={28} />
            <div>
              <span className="brand-text">
                Some<span>Day</span>
              </span>
              <span className="brand-sub">RETRO CAFÉ</span>
            </div>
          </div>
          <button
            type="button"
            className="season-pill"
            onClick={() => navigate("Settings")}
            title={seasonTheme.greeting}
          >
            <SeasonBadgeIcon season={seasonTheme.id} size={13} />
            <span>{seasonTheme.badge}</span>
          </button>
          <div className="sidebar-label">CAFÉ LEDGER</div>

          <nav className="nav-list" aria-label="Primary navigation">
            {NAV_ITEMS.map(({ view, icon }) => (
              <button
                type="button"
                key={view}
                className={active === view ? "nav-item active" : "nav-item"}
                onClick={() => navigate(view)}
              >
                <span className="nav-icon">
                  <PixelIcon name={icon} size={16} />
                </span>
                {view}
              </button>
            ))}
          </nav>

          <div className="sidebar-bottom-links">
            <button
              type="button"
              className="nav-item"
              onClick={() => {
                playSfx("tap");
                openGuideTour();
              }}
            >
              <span className="nav-icon">
                <PixelIcon name="sparkle" size={16} />
              </span>
              Quick Guide
            </button>

            <button
              type="button"
              className={active === "Settings" ? "nav-item active" : "nav-item"}
              onClick={() => navigate("Settings")}
            >
              <span className="nav-icon">
                <PixelIcon name="settings" size={16} />
              </span>
              Settings
            </button>
          </div>

          <div className="sidebar-foot">
            <div className="avatar">{displayName.slice(0, 2).toUpperCase()}</div>
            <div>
              <strong>{displayName}</strong>
              <small>
                {state.profile.allowanceAmount > 0
                  ? `${money(state.profile.allowanceAmount)} / ${state.profile.allowanceFrequency}`
                  : "Browser localStorage"}
              </small>
            </div>
          </div>
        </div>
      </aside>

      <section className="content">
        <header className="topbar">
          <div className="crumb">
            {active} <span>/</span> {todayDisplay}
          </div>
          <div className="top-actions" data-tour="topbar-controls">
            {state.engagement.currentStreak > 0 && (
              <div
                className="streak-pill"
                title={`Consecutive login streak: ${state.engagement.currentStreak} ${state.engagement.currentStreak === 1 ? "day" : "days"} (Best: ${state.engagement.longestStreak}d)`}
              >
                <PixelIcon name="flame" size={14} />
                <span>{state.engagement.currentStreak}d</span>
              </div>
            )}
            <button
              type="button"
              className="small-action top-plan-btn"
              onClick={() => navigate("Plan a Purchase")}
            >
              <PixelIcon name="planner" size={14} /> Plan a purchase
            </button>
            <button
              type="button"
              className="icon-button mobile-settings-btn"
              aria-label="Open Settings"
              onClick={() => navigate("Settings")}
            >
              <PixelIcon name="settings" size={16} />
            </button>
            <button
              type="button"
              className="guide-pill"
              aria-label="Open Quick Guide"
              title="Open Quick Guide"
              onClick={() => {
                playSfx("tap");
                openGuideTour();
              }}
            >
              <b>?</b>
              <span>Guide</span>
            </button>
            <button
              type="button"
              className={state.audio.musicEnabled ? "audio-pill playing" : "audio-pill"}
              aria-label={state.audio.musicEnabled ? "Pause café music" : "Play café music"}
              title={`Now brewing: ${getSeasonTrackLabel(seasonTheme.id)}`}
              onClick={handleToggleMusic}
            >
              {state.audio.musicEnabled ? (
                <PixelEqualizer active />
              ) : (
                <PixelIcon name="music-off" size={14} />
              )}
              <span>BGM</span>
            </button>
            <button
              type="button"
              className="theme-pill"
              aria-label={state.dark ? "Switch to Morning Roast light mode" : "Switch to Midnight Café dark mode"}
              title={state.dark ? "Morning Roast (Light)" : "Midnight Café (Dark)"}
              onClick={() => {
                playSfx("toggle");
                setState((prev) => ({ ...prev, dark: !prev.dark }));
              }}
            >
              <PixelIcon name={state.dark ? "sun" : "moon"} size={14} />
              <span>{state.dark ? "Light" : "Dark"}</span>
            </button>
          </div>
        </header>

        {notice && (
          <div className="toast" role="status">
            {notice}
          </div>
        )}

        <div key={active} className="view-stage">

        {active === "Dashboard" && (
          <DashboardView
            name={displayName}
            balance={balance}
            startingBalance={state.profile.startingBalance}
            income={income}
            expenses={expenses}
            safetyBuffer={state.profile.safetyBuffer}
            safeToSave={safeToSave}
            allowanceAmount={state.profile.allowanceAmount}
            allowanceFrequency={state.profile.allowanceFrequency}
            normalizedAllowance={normalizedAllowance}
            goals={state.goals}
            transactions={state.transactions}
            currentStreak={state.engagement.currentStreak}
            longestStreak={state.engagement.longestStreak}
            onNavigate={navigate}
          />
        )}

        {active === "Transactions" && (
          <TransactionsView
            transactions={state.transactions}
            filter={txFilter}
            setFilter={(nextFilter) => {
              playSfx("tap");
              setTxFilter(nextFilter);
              setTxPage(1);
            }}
            page={txPage}
            setPage={(nextPage) => {
              playSfx("tap");
              setTxPage(nextPage);
            }}
            allowanceAmount={state.profile.allowanceAmount}
            allowanceFrequency={state.profile.allowanceFrequency}
            autoLogEnabled={state.automation.autoLogDailyAllowance}
            onToggleAutoLog={handleToggleAutoLog}
            onAdd={handleAddTransaction}
            onLogAllowance={handleLogAllowance}
            onDelete={handleDeleteTransaction}
          />
        )}

        {active === "Goals" && (
          <GoalsView
            goals={state.goals}
            onAdd={handleAddGoal}
            onContribute={handleContributeGoal}
            onDelete={handleDeleteGoal}
          />
        )}

        {active === "Wishlist" && (
          <WishlistView
            wishlist={state.wishlist}
            safeToSave={safeToSave}
            safetyBuffer={state.profile.safetyBuffer}
            onPlan={() => navigate("Plan a Purchase")}
            onPromote={handlePromoteWishlistToGoal}
            onReplan={handleReplanWishlistItem}
            onRemove={handleRemoveWishlistItem}
          />
        )}

        {active === "Insights" && (
          <InsightsView
            profile={state.profile}
            transactions={state.transactions}
            goals={state.goals}
            safeToSave={safeToSave}
            onNavigateTransactions={() => navigate("Transactions")}
          />
        )}

        {active === "Plan a Purchase" && (
          <PurchasePlanner
            key={plannerInstanceKey}
            profile={state.profile}
            balance={balance}
            safeToSave={safeToSave}
            transactions={state.transactions}
            goals={state.goals}
            geminiKey={geminiKey}
            initialDraft={plannerDraft}
            onPlaySfx={playSfx}
            onSaveAllowance={handleSaveAllowanceFromPlanner}
            onSaveToWishlist={handleSaveToWishlist}
            onCreateGoal={handleCreateGoalFromPlanner}
            onOpenSettings={() => navigate("Settings")}
          />
        )}

        {active === "Settings" && (
          <SettingsView
            key={settingsInstanceKey}
            state={state}
            geminiKey={geminiKey}
            onToggleDark={() => {
              playSfx("toggle");
              setState((prev) => ({ ...prev, dark: !prev.dark }));
            }}
            onToggleAutoLog={handleToggleAutoLog}
            onToggleMusic={handleToggleMusic}
            onUpdateAudio={handleUpdateAudio}
            onPlaySfx={playSfx}
            onSaveProfile={(profile) => {
              playSfx("success");
              setState((prev) => ({ ...prev, profile }));
            }}
            onSaveGeminiKey={setGeminiKey}
            onLoadSample={handleLoadSample}
            onImportState={(nextState: AppState) => {
              playSfx("sparkle");
              setState(() => nextState);
              setSettingsInstanceKey((prev) => prev + 1);
            }}
            onResetAll={handleResetAll}
            onOpenGuide={() => {
              playSfx("tap");
              openGuideTour();
            }}
            onNotify={showNotice}
            activeSeason={seasonTheme}
            onChangeSeason={(pref: SeasonPreference) => {
              playSfx("toggle");
              setState((prev) => ({ ...prev, seasonPreference: pref }));
              const nextTheme = resolveSeasonTheme(pref, isClient);
              showNotice(
                pref === "auto"
                  ? `Season set to Auto (${nextTheme.label}).`
                  : `Theme switched to ${nextTheme.label}.`
              );
            }}
          />
        )}
        </div>
      </section>

      {isClient && (
        <CafeAiCompanion
          status={guardStatus}
          safetyBuffer={state.profile.safetyBuffer}
          transactions={state.transactions}
          geminiKey={geminiKey}
          onPlaySfx={playSfx}
          onNavigate={navigate}
          onAcknowledgeAbsence={() => {
            const today = todayIsoDate();
            setState((prev) => ({
              ...prev,
              engagement: {
                ...prev.engagement,
                absenceAcknowledgedDate: today,
              },
            }));
          }}
        />
      )}
      {isGuideOpen && (
        <QuickGuideModal
          onClose={handleCloseGuide}
          onSelectView={(view) => setActive(view)}
          onPlaySfx={playSfx}
        />
      )}
    </main>
  );
}

function Header({
  eyebrow,
  title,
  copy,
  action,
}: {
  eyebrow: string;
  title: string;
  copy?: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-intro">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>
          {title}
          <span>.</span>
        </h1>
        {copy && <p className="intro-copy">{copy}</p>}
      </div>
      {action}
    </div>
  );
}

function DashboardView({
  name,
  balance,
  startingBalance,
  income,
  expenses,
  safetyBuffer,
  safeToSave,
  allowanceAmount,
  allowanceFrequency,
  normalizedAllowance,
  goals,
  transactions,
  currentStreak,
  longestStreak,
  onNavigate,
}: {
  name: string;
  balance: number;
  startingBalance: number;
  income: number;
  expenses: number;
  safetyBuffer: number;
  safeToSave: number;
  allowanceAmount: number;
  allowanceFrequency: AllowanceFrequency;
  normalizedAllowance: { daily: number; monthly: number; yearly: number };
  goals: Goal[];
  transactions: Transaction[];
  currentStreak: number;
  longestStreak: number;
  onNavigate: (view: View) => void;
}) {
  const safeRatio =
    balance > 0 ? Math.min(100, Math.max(0, Math.round((safeToSave / balance) * 100))) : 0;
  const totalSavedInGoals = goals.reduce((sum, goal) => sum + goal.saved, 0);

  return (
    <>
      <Header
        eyebrow="YOUR PRIVATE MONEY SPACE"
        title={`Welcome, ${name}`}
        copy="Everything stays in your browser. Paste a Shopee or Lazada link to forecast a purchase plan from your allowance."
        action={
          <button
            type="button"
            className="primary-action"
            onClick={() => onNavigate("Plan a Purchase")}
          >
            <span>＋</span> Plan a purchase
          </button>
        }
      />

      <section className="overview-grid" data-tour="overview-cards">
        <div className="balance-card panel">
          <div className="card-top">
            <span className="eyebrow">AVAILABLE BALANCE</span>
            <span className="live-dot pixel-blink">● Local</span>
          </div>
          <div className="big-number">
            {money(balance)}
            <span>.00</span>
          </div>
          <div className="balance-note">
            Starting {money(startingBalance)} + recorded net cash flow
          </div>
          <div className="balance-breakdown">
            <div>
              <small>Money received</small>
              <strong>{money(income)}</strong>
            </div>
            <div>
              <small>Expenses</small>
              <strong className="coral">− {money(expenses)}</strong>
            </div>
            <div>
              <small>Safety buffer</small>
              <strong>{money(safetyBuffer)}</strong>
            </div>
          </div>
        </div>

        <div className="save-card panel">
          <div className="card-top">
            <span className="eyebrow">SAFE TO SAVE</span>
            <span className="spark pixel-twinkle">
              <PixelIcon name="sparkle" size={14} />
            </span>
          </div>
          <div className="save-amount">{money(safeToSave)}</div>
          <p>After guarding your {money(safetyBuffer)} safety buffer, this is your flexible room.</p>
          <div className="meter">
            <span style={{ width: `${safeRatio}%` }} />
          </div>
          <div className="meter-label">
            <span>Buffer {money(safetyBuffer)}</span>
            <span>Room {money(safeToSave)}</span>
          </div>
        </div>

        <div className="mini-stats panel">
          <div>
            <span className="stat-icon mint">
              <PixelIcon name="coin" size={14} />
            </span>
            <small>Allowance baseline</small>
            <strong>
              {allowanceAmount > 0 ? `${money(allowanceAmount)}` : "Not set"}
            </strong>
            <em>
              {allowanceAmount > 0
                ? `${allowanceFrequency} · ≈ ${money(normalizedAllowance.monthly)}/mo`
                : "Set in Settings"}
            </em>
          </div>
          <div>
            <span className="stat-icon peach">
              <PixelIcon name="flame" size={14} />
            </span>
            <small>Login streak &amp; goals</small>
            <strong>
              {currentStreak > 0 ? `${currentStreak}d streak` : `${goals.length} goals`}
            </strong>
            <em>
              Best {longestStreak}d · {goals.length} active goals · {money(totalSavedInGoals)} saved
            </em>
          </div>
        </div>
      </section>

      <div className="dashboard-columns">
        <section>
          <div className="section-heading">
            <div>
              <p className="eyebrow">KEEPING MOMENTUM</p>
              <h2>Active goals</h2>
            </div>
            <button type="button" className="text-button" onClick={() => onNavigate("Goals")}>
              View all ↗
            </button>
          </div>
          <div className="goals-list panel">
            {goals.length > 0 ? (
              goals.slice(0, 4).map((goal) => {
                const percent = Math.min(100, Math.round((goal.saved / goal.target) * 100));
                return (
                  <div className="goal-row" key={goal.id}>
                    <div className={`goal-mark ${goal.color}`} />
                    <div className="goal-details">
                      <div className="goal-title">
                        <strong>{goal.title}</strong>
                        <span>
                          {goal.priority} · {goal.due}
                        </span>
                      </div>
                      <div className="goal-meter">
                        <i className={goal.color} style={{ width: `${percent}%` }} />
                      </div>
                    </div>
                    <div className="goal-total">
                      <strong>
                        {money(goal.saved)} <small>/ {money(goal.target)}</small>
                      </strong>
                      <span>{percent}%</span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="empty-inline">
                <p className="muted-copy">No savings goals yet. Create one or plan a purchase.</p>
                <button
                  type="button"
                  className="small-action"
                  onClick={() => onNavigate("Goals")}
                >
                  Create a goal ↗
                </button>
              </div>
            )}
          </div>
        </section>

        <section>
          <div className="section-heading">
            <div>
              <p className="eyebrow">RECENT ACTIVITY</p>
              <h2>Cash flow</h2>
            </div>
          </div>
          <div className="activity panel">
            {transactions.length > 0 ? (
              <>
                {transactions.slice(0, 4).map((item) => {
                  const isIncome = item.kind === "income";
                  return (
                    <div className="activity-row" key={item.id}>
                      <span className={isIncome ? "activity-icon positive" : "activity-icon"}>
                        <PixelIcon name={isIncome ? "arrow-in" : "arrow-out"} size={14} />
                      </span>
                      <div>
                        <strong>{item.title}</strong>
                        <small>
                          {item.category} · {item.occurredOn}
                        </small>
                      </div>
                      <b className={isIncome ? "positive-text" : ""}>
                        {isIncome ? "+" : "−"} {money(item.amount)}
                      </b>
                    </div>
                  );
                })}
                <button
                  type="button"
                  className="activity-more"
                  onClick={() => onNavigate("Transactions")}
                >
                  See all transactions <span>→</span>
                </button>
              </>
            ) : (
              <div className="empty-inline">
                <p className="muted-copy">No transactions yet. Log income or expenses to track pacing.</p>
                <button
                  type="button"
                  className="small-action"
                  onClick={() => onNavigate("Transactions")}
                >
                  Add transaction ↗
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </>
  );
}

function TransactionsView({
  transactions,
  filter,
  setFilter,
  page,
  setPage,
  allowanceAmount,
  allowanceFrequency,
  autoLogEnabled,
  onToggleAutoLog,
  onAdd,
  onLogAllowance,
  onDelete,
}: {
  transactions: Transaction[];
  filter: "all" | "income" | "expense";
  setFilter: (value: "all" | "income" | "expense") => void;
  page: number;
  setPage: (value: number) => void;
  allowanceAmount: number;
  allowanceFrequency: AllowanceFrequency;
  autoLogEnabled: boolean;
  onToggleAutoLog: () => void;
  onAdd: (event: FormEvent<HTMLFormElement>) => void;
  onLogAllowance: () => void;
  onDelete: (id: string) => void;
}) {
  const filtered =
    filter === "all" ? transactions : transactions.filter((item) => item.kind === filter);
  const totalPages = Math.max(1, Math.ceil(filtered.length / TRANSACTIONS_PER_PAGE));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (safePage - 1) * TRANSACTIONS_PER_PAGE;
  const paginated = filtered.slice(startIndex, startIndex + TRANSACTIONS_PER_PAGE);
  const pageNumbers = buildPageNumbers(safePage, totalPages);

  return (
    <>
      <Header
        eyebrow="MONEY IN, MONEY OUT"
        title="Transactions"
        copy="Track your allowance, side income, and daily expenses locally."
        action={
          <div className="tx-actions-bar" data-tour="tx-autolog">
            <button
              type="button"
              className={autoLogEnabled ? "audio-pill playing" : "audio-pill"}
              onClick={onToggleAutoLog}
              title="Automatically log daily allowance each day even without logging in"
            >
              <span>Auto-log daily: {autoLogEnabled ? "On" : "Off"}</span>
            </button>
            {allowanceAmount > 0 && (
              <button type="button" className="primary-action" onClick={onLogAllowance}>
                <span>＋</span> Log {allowanceFrequency} allowance ({money(allowanceAmount)})
              </button>
            )}
          </div>
        }
      />

      <div className="view-grid">
        <section className="panel table-panel">
          <div className="section-heading">
            <div>
              <p className="eyebrow">LOCAL LEDGER</p>
              <h2>{filtered.length ? "Recorded entries" : "No matching entries"}</h2>
            </div>
            <div className="filter-pills">
              {(["all", "income", "expense"] as const).map((kind) => (
                <button
                  type="button"
                  key={kind}
                  className={filter === kind ? "filter-pill active" : "filter-pill"}
                  onClick={() => setFilter(kind)}
                >
                  {kind === "all" ? "All" : kind === "income" ? "Income" : "Expenses"}
                </button>
              ))}
            </div>
          </div>

          {paginated.length > 0 ? (
            <>
              {paginated.map((item) => {
                const isIncome = item.kind === "income";
                return (
                  <div className="activity-row" key={item.id}>
                    <span className={isIncome ? "activity-icon positive" : "activity-icon"}>
                      <PixelIcon name={isIncome ? "arrow-in" : "arrow-out"} size={14} />
                    </span>
                    <div>
                      <strong>{item.title}</strong>
                      <small>
                        {item.category} · {item.occurredOn}
                      </small>
                    </div>
                    <b className={isIncome ? "positive-text" : ""}>
                      {isIncome ? "+" : "−"} {money(item.amount)}
                    </b>
                    <button
                      type="button"
                      className="delete-icon"
                      aria-label={`Remove ${item.title}`}
                      onClick={() => onDelete(item.id)}
                    >
                      ×
                    </button>
                  </div>
                );
              })}

              {totalPages > 1 && (
                <nav className="ledger-pagination" aria-label="Recorded entries pages">
                  <span className="ledger-page-summary">
                    Showing {startIndex + 1}–{Math.min(startIndex + TRANSACTIONS_PER_PAGE, filtered.length)} of{" "}
                    {filtered.length}
                  </span>
                  <div className="ledger-page-controls">
                    <button
                      type="button"
                      className="ledger-page-btn"
                      disabled={safePage <= 1}
                      onClick={() => setPage(safePage - 1)}
                    >
                      ← Prev
                    </button>
                    {pageNumbers.map((entry, index) =>
                      entry === "ellipsis" ? (
                        <span
                          key={`ellipsis-${index}`}
                          className="ledger-page-ellipsis"
                          aria-hidden="true"
                        >
                          …
                        </span>
                      ) : (
                        <button
                          key={entry}
                          type="button"
                          className={
                            entry === safePage ? "ledger-page-btn active" : "ledger-page-btn"
                          }
                          aria-current={entry === safePage ? "page" : undefined}
                          onClick={() => setPage(entry)}
                        >
                          {entry}
                        </button>
                      )
                    )}
                    <button
                      type="button"
                      className="ledger-page-btn"
                      disabled={safePage >= totalPages}
                      onClick={() => setPage(safePage + 1)}
                    >
                      Next →
                    </button>
                  </div>
                </nav>
              )}
            </>
          ) : (
            <p className="muted-copy">
              Start tracking your cash flow by recording an allowance, income, or expense.
            </p>
          )}
        </section>

        <form className="form-card panel" data-tour="tx-form" onSubmit={onAdd}>
          <p className="eyebrow">QUICK ENTRY</p>
          <h2>Add transaction</h2>
          <label>
            Description
            <input name="title" placeholder="e.g. Lunch, Commute, Allowance" required />
          </label>
          <label>
            Amount (₱)
            <input name="amount" type="number" min="1" step="any" placeholder="0" required />
          </label>
          <label>
            Type
            <select name="kind" defaultValue="expense">
              <option value="expense">Expense</option>
              <option value="income">Money received</option>
            </select>
          </label>
          <label>
            Category
            <select name="category" defaultValue="Food">
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>
          <label>
            Date
            <input name="occurredOn" type="date" defaultValue={todayIsoDate()} required />
          </label>
          <button className="primary-action" type="submit">
            Save transaction ↗
          </button>
        </form>
      </div>
    </>
  );
}

function GoalsView({
  goals,
  onAdd,
  onContribute,
  onDelete,
}: {
  goals: Goal[];
  onAdd: (event: FormEvent<HTMLFormElement>) => void;
  onContribute: (id: string, delta: number) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <>
      <Header
        eyebrow="YOUR PRIORITIES"
        title="Savings goals"
        copy="Give every peso a clear destination, essentials first."
      />

      <div className="view-grid">
        <section className="goal-cards">
          {goals.length > 0 ? (
            goals.map((goal) => {
              const percent = Math.min(100, Math.round((goal.saved / goal.target) * 100));
              return (
                <div className="goal-card panel" key={goal.id}>
                  <div className="card-top">
                    <span className={`goal-chip ${goal.color}`}>{goal.priority}</span>
                    <div className="goal-card-top-right">
                      <span className="eyebrow">{goal.due}</span>
                      <button
                        type="button"
                        className="delete-icon"
                        aria-label={`Delete ${goal.title}`}
                        onClick={() => onDelete(goal.id)}
                      >
                        ×
                      </button>
                    </div>
                  </div>
                  <h2>{goal.title}</h2>
                  <div className="goal-card-total">
                    <strong>{money(goal.saved)}</strong>
                    <span>
                      of {money(goal.target)} ({percent}%)
                    </span>
                  </div>
                  <div className="goal-meter">
                    <i className={goal.color} style={{ width: `${percent}%` }} />
                  </div>
                  <div className="goal-actions-row">
                    <button
                      type="button"
                      className="small-action"
                      onClick={() => onContribute(goal.id, 100)}
                    >
                      ＋ ₱100
                    </button>
                    <button
                      type="button"
                      className="small-action"
                      onClick={() => onContribute(goal.id, 500)}
                    >
                      ＋ ₱500
                    </button>
                    {goal.sourceUrl && (
                      <a
                        href={goal.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-button"
                      >
                        View product ↗
                      </a>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="empty-state panel">
              <h2>Nothing you&apos;re saving for yet.</h2>
              <p>Create a savings goal on the right, or promote a planned purchase from Wishlist.</p>
            </div>
          )}
        </section>

        <form className="form-card panel" data-tour="goal-form" onSubmit={onAdd}>
          <p className="eyebrow">QUICK ENTRY</p>
          <h2>Create a goal</h2>
          <label>
            Goal name
            <input name="title" placeholder="e.g. Emergency fund, New laptop" required />
          </label>
          <label>
            Target amount (₱)
            <input name="target" type="number" min="1" step="any" placeholder="0" required />
          </label>
          <label>
            Priority
            <select name="priority" defaultValue="Normal">
              <option value="Essential">Essential</option>
              <option value="High">High</option>
              <option value="Normal">Normal</option>
              <option value="Low">Low</option>
            </select>
          </label>
          <label>
            Target date (optional)
            <input name="due" placeholder="e.g. Dec 2026" />
          </label>
          <button className="primary-action" type="submit">
            Create goal ↗
          </button>
        </form>
      </div>
    </>
  );
}

function WishlistView({
  wishlist,
  safeToSave,
  safetyBuffer,
  onPlan,
  onPromote,
  onReplan,
  onRemove,
}: {
  wishlist: WishlistItem[];
  safeToSave: number;
  safetyBuffer: number;
  onPlan: () => void;
  onPromote: (item: WishlistItem) => void;
  onReplan: (item: WishlistItem) => void;
  onRemove: (id: string) => void;
}) {
  return (
    <>
      <Header
        eyebrow="PLANNED PURCHASES"
        title="Wishlist"
        copy={`Progress updates automatically from your ${money(safeToSave)} safe-to-save balance above your ${money(safetyBuffer)} buffer.`}
        action={
          <button type="button" className="primary-action" onClick={onPlan}>
            <span>＋</span> Plan a purchase
          </button>
        }
      />

      <div className="wishlist-grid">
        {wishlist.map((item) => {
          const liveSaved = item.price > 0 ? Math.min(item.price, Math.max(0, safeToSave)) : 0;
          const remaining = Math.max(0, item.price - liveSaved);
          const pct =
            item.price > 0 ? Math.min(100, Math.round((liveSaved / item.price) * 100)) : 0;
          const isReady = item.price > 0 && remaining === 0;
          const liveReadyLabel = isReady
            ? "Ready now"
            : item.recommendedPerPeriod && item.period
              ? `Ready ${estimateReadyDateFromPace(remaining, item.recommendedPerPeriod, item.period)}`
              : item.estimatedDate
                ? `Ready ${item.estimatedDate}`
                : "";
          return (
            <div className="wishlist-card panel" key={item.id}>
              <div className="card-top">
                <span className="eyebrow">
                  {item.store}
                  {item.category ? ` · ${item.category}` : ""}
                </span>
                <button
                  type="button"
                  className="delete-icon"
                  aria-label={`Remove ${item.title}`}
                  onClick={() => onRemove(item.id)}
                >
                  ×
                </button>
              </div>
              <h2>{item.title}</h2>
              <strong>{money(item.price)}</strong>

              {item.chosenPlanName && item.recommendedPerPeriod && item.period && (
                <div className="wishlist-plan-pill">
                  {item.chosenPlanName} plan · {money(item.recommendedPerPeriod)}/{item.period}
                  {liveReadyLabel ? ` · ${liveReadyLabel}` : ""}
                </div>
              )}

              <div className="wishlist-progress">
                <span>
                  {isReady
                    ? `${money(liveSaved)} saved · Ready!`
                    : `${money(liveSaved)} / ${money(item.price)} saved`}
                </span>
                <span>{pct}%</span>
              </div>
              <div className="goal-meter">
                <i className={isReady ? "green" : "orange"} style={{ width: `${pct}%` }} />
              </div>

              {item.sourceUrl && (
                <small>
                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-link"
                  >
                    {item.sourceUrl}
                  </a>
                </small>
              )}

              <div className="wishlist-card-actions">
                <button
                  type="button"
                  className="small-action"
                  onClick={() => onPromote(item)}
                >
                  + Make Goal
                </button>
                <button
                  type="button"
                  className="small-action"
                  onClick={() => onReplan(item)}
                >
                  Re-plan
                </button>
              </div>
            </div>
          );
        })}

        <button type="button" className="empty-add panel" onClick={onPlan}>
          ＋<strong>Plan another purchase</strong>
          <span>Paste a Shopee, Lazada, or Amazon link</span>
        </button>
      </div>
    </>
  );
}
