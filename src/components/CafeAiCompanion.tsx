"use client";

import { useState } from "react";
import { PixelIcon } from "@/components/PixelIcons";
import type { BudgetGuardStatus, GuardSeverity } from "@/lib/budgetGuard";
import { fetchGeminiBudgetNudge } from "@/lib/geminiAi";
import { analyzeSpending } from "@/lib/predictiveEngine";
import type { SfxKind, Transaction, View } from "@/lib/types";
import { money } from "@/lib/types";

function PixelBaristaSprite({ mood }: { mood: GuardSeverity }) {
  const eyeColor = mood === "danger" ? "#bd4842" : "#2c1a11";
  const apronColor = mood === "danger" ? "#bd4842" : mood === "caution" ? "#d6932b" : "#457b52";

  return (
    <svg
      width={36}
      height={36}
      viewBox="0 0 24 24"
      fill="none"
      shapeRendering="crispEdges"
      className="ai-sprite-svg"
      aria-hidden="true"
    >
      {/* Cat ears */}
      <rect x="5" y="3" width="3" height="3" fill="#3a2215" />
      <rect x="6" y="4" width="2" height="2" fill="#e89e64" />
      <rect x="16" y="3" width="3" height="3" fill="#3a2215" />
      <rect x="16" y="4" width="2" height="2" fill="#e89e64" />

      {/* Tiny barista cap */}
      <rect x="8" y="3" width="8" height="2" fill="#fff9ec" />
      <rect x="8" y="2" width="8" height="1" fill="#3a2215" />
      <rect x="7" y="5" width="10" height="1" fill="#3a2215" />

      {/* Head outline & fur */}
      <rect x="4" y="6" width="16" height="8" fill="#3a2215" />
      <rect x="5" y="6" width="14" height="7" fill="#f3c088" />
      <rect x="6" y="7" width="12" height="5" fill="#fae0b8" />

      {/* Eyes by mood */}
      {mood === "calm" && (
        <>
          <rect x="7" y="9" width="2" height="2" fill={eyeColor} />
          <rect x="15" y="9" width="2" height="2" fill={eyeColor} />
          <rect x="7" y="9" width="1" height="1" fill="#fff9ec" />
          <rect x="15" y="9" width="1" height="1" fill="#fff9ec" />
        </>
      )}
      {mood === "caution" && (
        <>
          <rect x="7" y="8" width="2" height="3" fill={eyeColor} />
          <rect x="15" y="8" width="2" height="3" fill={eyeColor} />
          <rect x="7" y="8" width="1" height="1" fill="#fff9ec" />
          <rect x="15" y="8" width="1" height="1" fill="#fff9ec" />
        </>
      )}
      {mood === "danger" && (
        <>
          {/* Worried furrowed brows + wide eyes */}
          <rect x="7" y="8" width="2" height="1" fill="#3a2215" />
          <rect x="15" y="8" width="2" height="1" fill="#3a2215" />
          <rect x="7" y="9" width="2" height="2" fill={eyeColor} />
          <rect x="15" y="9" width="2" height="2" fill={eyeColor} />
        </>
      )}

      {/* Nose & whiskers */}
      <rect x="11" y="10" width="2" height="1" fill="#bf6234" />
      <rect x="10" y="11" width="1" height="1" fill="#3a2215" />
      <rect x="13" y="11" width="1" height="1" fill="#3a2215" />
      <rect x="4" y="9" width="1" height="1" fill="#765742" />
      <rect x="19" y="9" width="1" height="1" fill="#765742" />

      {/* Body & barista apron */}
      <rect x="5" y="14" width="14" height="7" fill="#3a2215" />
      <rect x="6" y="14" width="12" height="6" fill="#fff9ec" />
      <rect x="8" y="15" width="8" height="5" fill={apronColor} />
      <rect x="10" y="16" width="4" height="2" fill="#fff9ec" />

      {/* Tiny coffee cup held */}
      <rect x="17" y="15" width="4" height="4" fill="#3a2215" />
      <rect x="18" y="16" width="2" height="2" fill="#fff9ec" />
      <rect x="18" y="16" width="2" height="1" fill="#bf6234" />
    </svg>
  );
}

type CafeAiCompanionProps = {
  status: BudgetGuardStatus;
  safetyBuffer: number;
  transactions: Transaction[];
  geminiKey: string;
  onPlaySfx: (kind: SfxKind) => void;
  onNavigate: (view: View) => void;
  onAcknowledgeAbsence: () => void;
};

export function CafeAiCompanion({
  status,
  safetyBuffer,
  transactions,
  geminiKey,
  onPlaySfx,
  onNavigate,
  onAcknowledgeAbsence,
}: CafeAiCompanionProps) {
  const [overrideState, setOverrideState] = useState<{
    signature: string;
    open: boolean;
  } | null>(null);
  const [aiTipState, setAiTipState] = useState<{
    signature: string;
    tip: string;
    isError?: boolean;
  } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const isOpen =
    overrideState?.signature === status.signature ? overrideState.open : status.hasWarning;

  const activeTip = aiTipState?.signature === status.signature ? aiTipState : null;

  const handleToggle = () => {
    onPlaySfx("tap");
    setOverrideState({ signature: status.signature, open: !isOpen });
  };

  const handleDismiss = () => {
    onPlaySfx("tap");
    setOverrideState({ signature: status.signature, open: false });
    if (status.missedDays > 0) {
      onAcknowledgeAbsence();
    }
  };

  const handleAskGemini = async () => {
    if (!geminiKey || aiLoading) return;
    onPlaySfx("sparkle");
    setAiLoading(true);
    const spending = analyzeSpending(transactions, status.dailyBudget);
    const result = await fetchGeminiBudgetNudge({
      apiKey: geminiKey,
      status,
      safetyBuffer,
      topCategory: spending.topDiscretionaryCategory,
    });
    setAiLoading(false);
    if (result.ok) {
      onPlaySfx("sparkle");
      setAiTipState({ signature: status.signature, tip: result.tip });
    } else {
      onPlaySfx("error");
      setAiTipState({ signature: status.signature, tip: result.error, isError: true });
    }
  };

  return (
    <aside className="ai-companion-dock" aria-label="Café AI budget assistant">
      {isOpen && (
        <div
          className={`ai-speech-bubble severity-${status.severity}`}
          role={status.hasWarning ? "alert" : "status"}
        >
          <div className="ai-bubble-head">
            <span className="ai-bubble-badge">
              <PixelIcon
                name={status.severity === "calm" ? "sparkle" : "alert"}
                size={12}
              />
              {status.badge}
            </span>
            <button
              type="button"
              className="delete-icon ai-bubble-close"
              aria-label="Close assistant message"
              onClick={handleDismiss}
            >
              ×
            </button>
          </div>

          <strong className="ai-bubble-title">{status.title}</strong>
          <p className="ai-bubble-msg">{status.message}</p>

          {status.absenceNote && (
            <p className="ai-bubble-absence">{status.absenceNote}</p>
          )}

          <div className="ai-bubble-metrics">
            {status.dailyBudget > 0 && (
              <span>
                Today: <b>{money(status.todaySpent)}</b> / {money(status.dailyBudget)}
              </span>
            )}
            <span>
              Room: <b>{money(status.roomToSpend)}</b>
            </span>
          </div>

          {activeTip && (
            <p className={activeTip.isError ? "ai-bubble-nudge error" : "ai-bubble-nudge"}>
              {activeTip.tip}
            </p>
          )}

          <div className="ai-bubble-actions">
            {status.hasWarning ? (
              <>
                <button
                  type="button"
                  className="small-action"
                  onClick={() => {
                    handleDismiss();
                    onNavigate("Transactions");
                  }}
                >
                  Check ledger ↗
                </button>
                {status.missedDays > 0 && (
                  <button
                    type="button"
                    className="small-action"
                    onClick={() => {
                      handleDismiss();
                      onNavigate("Goals");
                    }}
                  >
                    Adjust goals ↗
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                className="small-action"
                onClick={() => {
                  handleDismiss();
                  onNavigate("Plan a Purchase");
                }}
              >
                Plan purchase ↗
              </button>
            )}
            {geminiKey && status.hasWarning && (
              <button
                type="button"
                className="small-action"
                disabled={aiLoading}
                onClick={handleAskGemini}
              >
                {aiLoading ? "Brewing tip..." : "✦ AI tip"}
              </button>
            )}
          </div>
        </div>
      )}

      <button
        type="button"
        data-tour="ai-companion"
        className={`ai-sprite-btn mood-${status.severity}`}
        onClick={handleToggle}
        aria-label={
          status.hasWarning
            ? `Budget warning: ${status.title}. Click to toggle assistant bubble.`
            : "Open Café AI assistant"
        }
        title={status.title}
      >
        <PixelBaristaSprite mood={status.severity} />
        {status.hasWarning && !isOpen && (
          <span className="ai-alert-dot" aria-hidden="true">
            !
          </span>
        )}
      </button>
    </aside>
  );
}
