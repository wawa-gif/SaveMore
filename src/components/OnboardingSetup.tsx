"use client";

import { FormEvent, useState } from "react";
import {
  CafeAmbientMotes,
  CafeAwningBar,
  PixelCoffeeMug,
  PixelEqualizer,
  PixelIcon,
  SeasonBadgeIcon,
} from "@/components/PixelIcons";
import { getSeasonTrackLabel } from "@/lib/cafeAudio";
import { normalizeAllowance } from "@/lib/predictiveEngine";
import type { SeasonThemeMeta } from "@/lib/seasonTheme";
import type { AllowanceFrequency, SfxKind, UserProfile } from "@/lib/types";
import { money } from "@/lib/types";

type OnboardingSetupProps = {
  dark: boolean;
  seasonTheme: SeasonThemeMeta;
  musicEnabled: boolean;
  onToggleDark: () => void;
  onToggleMusic: () => void;
  onPlaySfx: (kind: SfxKind) => void;
  onComplete: (profile: UserProfile, autoLogDailyAllowance: boolean) => void;
  onLoadSample: () => void;
  onSkip: () => void;
};

export function OnboardingSetup({
  dark,
  seasonTheme,
  musicEnabled,
  onToggleDark,
  onToggleMusic,
  onPlaySfx,
  onComplete,
  onLoadSample,
  onSkip,
}: OnboardingSetupProps) {
  const [name, setName] = useState("");
  const [allowanceAmount, setAllowanceAmount] = useState("500");
  const [frequency, setFrequency] = useState<AllowanceFrequency>("daily");
  const [safetyBuffer, setSafetyBuffer] = useState("1000");
  const [startingBalance, setStartingBalance] = useState("0");
  const [autoLogDaily, setAutoLogDaily] = useState(true);

  const parsedAllowance = Math.max(0, Number(allowanceAmount) || 0);
  const normalized = normalizeAllowance(parsedAllowance, frequency);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onComplete(
      {
        name: name.trim() || "Friend",
        allowanceAmount: parsedAllowance,
        allowanceFrequency: frequency,
        safetyBuffer: Math.max(0, Number(safetyBuffer) || 0),
        startingBalance: Math.max(0, Number(startingBalance) || 0),
        setupCompleted: true,
      },
      autoLogDaily
    );
  };

  return (
    <main className={dark ? "auth-shell dark-mode" : "auth-shell"} data-season={seasonTheme.id}>
      <CafeAmbientMotes season={seasonTheme.id} />
      <div className="auth-card onboarding-card panel">
        <CafeAwningBar />
        <div className="onboarding-body">
          <div className="onboarding-head-row">
            <div className="brand">
              <PixelCoffeeMug steaming size={32} />
              <div>
                <span className="brand-text">
                  save<span>more</span>
                </span>
                <span className="brand-sub season-sub">
                  <SeasonBadgeIcon season={seasonTheme.id} size={12} /> {seasonTheme.badge}
                </span>
              </div>
            </div>
            <div className="top-actions">
              <button
                type="button"
                className={musicEnabled ? "audio-pill playing" : "audio-pill"}
                onClick={onToggleMusic}
                aria-label={musicEnabled ? "Pause café music" : "Play café music"}
                title={`Now brewing: ${getSeasonTrackLabel(seasonTheme.id)}`}
              >
                {musicEnabled ? (
                  <PixelEqualizer active />
                ) : (
                  <PixelIcon name="music-off" size={14} />
                )}
                <span>BGM</span>
              </button>
              <button
                type="button"
                className="theme-pill"
                onClick={onToggleDark}
                aria-label={dark ? "Switch to Morning Roast light mode" : "Switch to Midnight Café dark mode"}
              >
                <PixelIcon name={dark ? "sun" : "moon"} size={14} />
                <span>{dark ? "Light" : "Dark"}</span>
              </button>
            </div>
          </div>
          <p className="eyebrow">PULL UP A CHAIR · {seasonTheme.badge}</p>
          <h1>Set up your allowance</h1>
          <p className="intro-copy">
            {seasonTheme.greeting}. Your numbers stay privately in this browser so our predictive
            planner can brew realistic purchase budgets.
          </p>

        <form onSubmit={handleSubmit}>
          <label>
            Your name
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Nathan"
              autoComplete="name"
            />
          </label>

          <div className="onboarding-row">
            <label>
              Allowance amount (₱)
              <input
                type="number"
                min="0"
                step="any"
                value={allowanceAmount}
                onChange={(event) => setAllowanceAmount(event.target.value)}
                placeholder="500"
                required
              />
            </label>

            <div className="frequency-field">
              <span className="field-label">Allowance frequency</span>
              <div className="segmented-control" role="group" aria-label="Allowance frequency">
                {(["daily", "monthly", "yearly"] as AllowanceFrequency[]).map((option) => (
                  <button
                    key={option}
                    type="button"
                    className={frequency === option ? "seg-btn active" : "seg-btn"}
                    onClick={() => {
                      onPlaySfx("tap");
                      setFrequency(option);
                    }}
                  >
                    {option.charAt(0).toUpperCase() + option.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {parsedAllowance > 0 && (
            <div className="allowance-preview">
              <span>Predictive baseline:</span>
              <strong>
                {money(normalized.daily)}/day · {money(normalized.monthly)}/mo ·{" "}
                {money(normalized.yearly)}/yr
              </strong>
            </div>
          )}

          <div className="onboarding-row">
            <label>
              Safety buffer (₱)
              <input
                type="number"
                min="0"
                step="any"
                value={safetyBuffer}
                onChange={(event) => setSafetyBuffer(event.target.value)}
                placeholder="1000"
              />
            </label>

            <label>
              Starting balance (₱, optional)
              <input
                type="number"
                min="0"
                step="any"
                value={startingBalance}
                onChange={(event) => setStartingBalance(event.target.value)}
                placeholder="0"
              />
            </label>
          </div>

          <label className="upfront-toggle onboarding-autolog">
            <input
              type="checkbox"
              checked={autoLogDaily}
              onChange={(event) => {
                onPlaySfx("tap");
                setAutoLogDaily(event.target.checked);
              }}
            />
            <span>
              Automatically log my daily allowance each day (even if I don&apos;t log in)
            </span>
          </label>

          <button className="primary-action" type="submit">
            Start planning ↗
          </button>
        </form>

        <div className="onboarding-actions">
          <button type="button" className="small-action" onClick={onLoadSample}>
            Load sample data
          </button>
          <button type="button" className="text-button" onClick={onSkip}>
            Skip for now
          </button>
        </div>
        </div>
      </div>
    </main>
  );
}
