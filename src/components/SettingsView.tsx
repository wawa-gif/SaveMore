"use client";

import { ChangeEvent, FormEvent, useState } from "react";
import { PixelEqualizer, PixelIcon, SeasonBadgeIcon } from "@/components/PixelIcons";
import { getSeasonTrackLabel } from "@/lib/cafeAudio";
import { normalizeAllowance } from "@/lib/predictiveEngine";
import { SEASON_OPTIONS, type SeasonThemeMeta } from "@/lib/seasonTheme";
import { sanitizeImportedState } from "@/lib/storage";
import type {
  AllowanceFrequency,
  AppState,
  AudioSettings,
  SeasonPreference,
  SfxKind,
  UserProfile,
} from "@/lib/types";
import { money, todayIsoDate } from "@/lib/types";

type SettingsViewProps = {
  state: AppState;
  activeSeason: SeasonThemeMeta;
  geminiKey: string;
  onToggleDark: () => void;
  onToggleAutoLog: () => void;
  onToggleMusic: () => void;
  onUpdateAudio: (patch: Partial<AudioSettings>) => void;
  onPlaySfx: (kind: SfxKind) => void;
  onChangeSeason: (pref: SeasonPreference) => void;
  onSaveProfile: (profile: UserProfile) => void;
  onSaveGeminiKey: (key: string) => void;
  onLoadSample: () => void;
  onImportState: (nextState: AppState) => void;
  onResetAll: () => void;
  onOpenGuide: () => void;
  onNotify: (message: string) => void;
};

export function SettingsView({
  state,
  activeSeason,
  geminiKey,
  onToggleDark,
  onToggleAutoLog,
  onToggleMusic,
  onUpdateAudio,
  onPlaySfx,
  onChangeSeason,
  onSaveProfile,
  onSaveGeminiKey,
  onLoadSample,
  onImportState,
  onResetAll,
  onOpenGuide,
  onNotify,
}: SettingsViewProps) {
  const [name, setName] = useState(state.profile.name);
  const [allowanceAmount, setAllowanceAmount] = useState(
    state.profile.allowanceAmount > 0 ? String(state.profile.allowanceAmount) : "0"
  );
  const [allowanceFrequency, setAllowanceFrequency] = useState<AllowanceFrequency>(
    state.profile.allowanceFrequency
  );
  const [safetyBuffer, setSafetyBuffer] = useState(String(state.profile.safetyBuffer));
  const [startingBalance, setStartingBalance] = useState(String(state.profile.startingBalance));

  const [keyDraft, setKeyDraft] = useState(geminiKey);
  const [showKey, setShowKey] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const previewAllowance = Math.max(0, Number(allowanceAmount) || 0);
  const normalized = normalizeAllowance(previewAllowance, allowanceFrequency);

  const handleSaveProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSaveProfile({
      name: name.trim() || "Friend",
      allowanceAmount: Math.max(0, Number(allowanceAmount) || 0),
      allowanceFrequency,
      safetyBuffer: Math.max(0, Number(safetyBuffer) || 0),
      startingBalance: Math.max(0, Number(startingBalance) || 0),
      setupCompleted: true,
    });
    onNotify("Profile and allowance preferences saved.");
  };

  const handleSaveKey = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSaveGeminiKey(keyDraft);
    onNotify(keyDraft.trim() ? "Gemini API key saved locally in browser." : "Gemini API key cleared.");
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `savemore-backup-${todayIsoDate()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    onNotify("JSON backup downloaded.");
  };

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const sanitized = sanitizeImportedState(parsed);
      if (!sanitized) {
        onNotify("Invalid backup file format.");
        return;
      }
      onImportState(sanitized);
      setName(sanitized.profile.name);
      setAllowanceAmount(String(sanitized.profile.allowanceAmount));
      setAllowanceFrequency(sanitized.profile.allowanceFrequency);
      setSafetyBuffer(String(sanitized.profile.safetyBuffer));
      setStartingBalance(String(sanitized.profile.startingBalance));
      onNotify("Backup restored into browser local storage.");
    } catch {
      onNotify("Could not read that JSON file.");
    }
  };

  return (
    <>
      <div className="page-intro">
        <div>
          <p className="eyebrow">PREFERENCES &amp; LOCAL STORAGE</p>
          <h1>
            Settings<span>.</span>
          </h1>
          <p className="intro-copy">
            All data lives locally in your browser. Tune your allowance, optional AI key, or export
            a backup anytime.
          </p>
        </div>
      </div>

      <div className="settings-stack">
        <div className="settings-list panel">
          <div className="setting-row">
            <div>
              <strong>Appearance</strong>
              <small>Switch between Morning Roast (light) and Midnight Café (dark).</small>
            </div>
            <button type="button" className="toggle" onClick={onToggleDark}>
              {state.dark ? "Midnight Café" : "Morning Roast"}
              <PixelIcon name={state.dark ? "moon" : "sun"} size={15} />
            </button>
          </div>
          <div className="setting-row">
            <div>
              <strong>Season &amp; Holiday Theme</strong>
              <small>
                Automatically adapts with the calendar, or pick any season/holiday to preview.
                <span className="season-active-note">
                  <SeasonBadgeIcon season={activeSeason.id} size={13} /> Active:{" "}
                  {state.seasonPreference === "auto"
                    ? `Auto (${activeSeason.label})`
                    : activeSeason.label}
                </span>
              </small>
            </div>
            <select
              className="season-select"
              aria-label="Season and holiday theme"
              value={state.seasonPreference}
              onChange={(event) => onChangeSeason(event.target.value as SeasonPreference)}
            >
              {SEASON_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div className="setting-row">
            <div>
              <strong>Auto-log Daily Allowance</strong>
              <small>
                Automatically logs your daily allowance ({money(normalized.daily)}/day) each
                calendar day — even when you don&apos;t open SaveMore.
              </small>
            </div>
            <button
              type="button"
              className={state.automation.autoLogDailyAllowance ? "audio-pill playing" : "audio-pill"}
              onClick={onToggleAutoLog}
            >
              <span>{state.automation.autoLogDailyAllowance ? "On" : "Off"}</span>
            </button>
          </div>
          <div className="setting-row">
            <div>
              <strong>Currency</strong>
              <small>Used across balances, budgets, and goals.</small>
            </div>
            <strong>PHP ₱</strong>
          </div>
          <div className="setting-row">
            <div>
              <strong>Quick Guide / Tutorial</strong>
              <small>Re-open the 5-step walkthrough on allowance, AI planning, and streaks.</small>
            </div>
            <button type="button" className="small-action" onClick={onOpenGuide}>
              Open guide ↗
            </button>
          </div>
          <div className="setting-row">
            <div>
              <strong>Storage mode</strong>
              <small>Persisted automatically in browser localStorage (no external server).</small>
            </div>
            <strong>Local Browser</strong>
          </div>
        </div>

        <div className="form-card panel">
          <p className="eyebrow">AUDIO &amp; AMBIENCE</p>
          <h2>Café background music &amp; sound effects</h2>

          <div className="setting-row">
            <div>
              <strong>Café Background Music</strong>
              <small>Now brewing: {getSeasonTrackLabel(activeSeason.id)}</small>
            </div>
            <div className="audio-control-group">
              <button
                type="button"
                className={state.audio.musicEnabled ? "audio-pill playing" : "audio-pill"}
                onClick={onToggleMusic}
              >
                {state.audio.musicEnabled ? (
                  <PixelEqualizer active />
                ) : (
                  <PixelIcon name="music-off" size={14} />
                )}
                <span>{state.audio.musicEnabled ? "Playing" : "Paused"}</span>
              </button>
              <input
                type="range"
                className="volume-slider"
                min="0"
                max="100"
                aria-label="Background music volume"
                value={Math.round(state.audio.musicVolume * 100)}
                onChange={(event) =>
                  onUpdateAudio({ musicVolume: Number(event.target.value) / 100 })
                }
              />
              <span className="volume-readout">
                {Math.round(state.audio.musicVolume * 100)}%
              </span>
            </div>
          </div>

          <div className="setting-row">
            <div>
              <strong>UI Sound Effects</strong>
              <small>Soft chimes for coins, goals, purchase plans, and taps.</small>
            </div>
            <div className="audio-control-group">
              <button
                type="button"
                className={state.audio.sfxEnabled ? "audio-pill playing" : "audio-pill"}
                onClick={() => onUpdateAudio({ sfxEnabled: !state.audio.sfxEnabled })}
              >
                <PixelIcon name="volume" size={14} />
                <span>{state.audio.sfxEnabled ? "On" : "Off"}</span>
              </button>
              <input
                type="range"
                className="volume-slider"
                min="0"
                max="100"
                aria-label="Sound effects volume"
                value={Math.round(state.audio.sfxVolume * 100)}
                onChange={(event) =>
                  onUpdateAudio({ sfxVolume: Number(event.target.value) / 100 })
                }
              />
              <span className="volume-readout">
                {Math.round(state.audio.sfxVolume * 100)}%
              </span>
              <button
                type="button"
                className="small-action"
                onClick={() => onPlaySfx("sparkle")}
              >
                Test chime
              </button>
            </div>
          </div>
        </div>

        <form className="form-card panel" onSubmit={handleSaveProfile}>
          <p className="eyebrow">ALLOWANCE &amp; SAFETY BUFFER</p>
          <h2>Profile &amp; budget baseline</h2>

          <label>
            Your name
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Alex"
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
              />
            </label>

            <div className="frequency-field">
              <span className="field-label">Allowance frequency</span>
              <div className="segmented-control">
                {(["daily", "monthly", "yearly"] as AllowanceFrequency[]).map((freq) => (
                  <button
                    key={freq}
                    type="button"
                    className={allowanceFrequency === freq ? "seg-btn active" : "seg-btn"}
                    onClick={() => setAllowanceFrequency(freq)}
                  >
                    {freq.charAt(0).toUpperCase() + freq.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {previewAllowance > 0 && (
            <div className="allowance-preview">
              <span>Normalized baseline:</span>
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
              />
            </label>

            <label>
              Starting balance (₱)
              <input
                type="number"
                min="0"
                step="any"
                value={startingBalance}
                onChange={(event) => setStartingBalance(event.target.value)}
              />
            </label>
          </div>

          <button type="submit" className="primary-action">
            Save preferences ↗
          </button>
        </form>

        <form className="form-card panel" onSubmit={handleSaveKey}>
          <p className="eyebrow">PREDICTIVE AI (OPTIONAL)</p>
          <h2>Gemini AI Advisor</h2>
          <p className="muted-copy">
            SaveMore&apos;s built-in predictive budget engine always works offline. Optionally add
            your own Google Gemini API key to get AI price estimates and tailored purchase advice.
            Your key is kept only in this browser&apos;s localStorage and never included in JSON
            exports.
          </p>
          <div className="ai-status-line">
            <span>Status:</span>
            <strong className={geminiKey ? "positive-text" : ""}>
              {geminiKey ? "Connected (stored locally)" : "Using built-in predictive engine"}
            </strong>
          </div>
          <label>
            Gemini API Key
            <div className="key-input-row">
              <input
                type={showKey ? "text" : "password"}
                value={keyDraft}
                onChange={(event) => setKeyDraft(event.target.value)}
                placeholder="AIza..."
                autoComplete="off"
              />
              <button
                type="button"
                className="small-action"
                onClick={() => setShowKey(!showKey)}
              >
                {showKey ? "Hide" : "Show"}
              </button>
            </div>
          </label>
          <div className="settings-btn-row">
            <button type="submit" className="primary-action">
              Save API key
            </button>
            {geminiKey && (
              <button
                type="button"
                className="small-action"
                onClick={() => {
                  setKeyDraft("");
                  onSaveGeminiKey("");
                  onNotify("Gemini API key removed.");
                }}
              >
                Clear key
              </button>
            )}
          </div>
        </form>

        <div className="form-card panel">
          <p className="eyebrow">DATA MANAGEMENT</p>
          <h2>Backup &amp; reset</h2>
          <p className="muted-copy">
            Export your transactions, goals, and wishlist as a JSON file before clearing browser
            data or switching devices.
          </p>
          <div className="settings-btn-row">
            <button type="button" className="small-action" onClick={handleExport}>
              Export backup (.json)
            </button>
            <label className="small-action file-upload-btn">
              Import backup (.json)
              <input type="file" accept="application/json,.json" onChange={handleImport} hidden />
            </label>
            <button type="button" className="small-action" onClick={onLoadSample}>
              Load sample data
            </button>
          </div>

          <div className="reset-zone">
            {!confirmReset ? (
              <button
                type="button"
                className="danger-action"
                onClick={() => setConfirmReset(true)}
              >
                Reset all local data
              </button>
            ) : (
              <div className="confirm-reset-row">
                <span>Clear all transactions, goals, wishlist, and profile?</span>
                <button
                  type="button"
                  className="danger-action"
                  onClick={() => {
                    onResetAll();
                    setConfirmReset(false);
                  }}
                >
                  Confirm reset
                </button>
                <button
                  type="button"
                  className="small-action"
                  onClick={() => setConfirmReset(false)}
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
