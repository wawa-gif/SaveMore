"use client";

import { useEffect, useState } from "react";
import { CafeAwningBar, PixelIcon, type PixelIconName } from "@/components/PixelIcons";
import type { SfxKind, View } from "@/lib/types";

type TourTarget =
  | "overview-cards"
  | "tx-form"
  | "tx-autolog"
  | "planner-url"
  | "goal-form"
  | "ai-companion"
  | "topbar-controls";

type TourStep = {
  eyebrow: string;
  title: string;
  description: string;
  actionHint: string;
  icon: PixelIconName;
  view: View;
  target: TourTarget;
};

const TOUR_STEPS: TourStep[] = [
  {
    eyebrow: "STEP 01 / 07 · DASHBOARD",
    title: "Check your balance & room to spend",
    description:
      "These three cards summarize your Available Balance, your Safe to Save room above your safety buffer, and your allowance baseline.",
    actionHint: "Look at Safe to Save — keep your balance above your safety buffer to stay protected.",
    icon: "dashboard",
    view: "Dashboard",
    target: "overview-cards",
  },
  {
    eyebrow: "STEP 02 / 07 · TRANSACTIONS",
    title: "Log expenses & income here",
    description:
      "Record every peso in or out using Quick Entry. Everything saves straight into your browser's localStorage.",
    actionHint: "Try it: type a description and amount right now, or click Save transaction ↗.",
    icon: "transactions",
    view: "Transactions",
    target: "tx-form",
  },
  {
    eyebrow: "STEP 03 / 07 · ALLOWANCE AUTOMATION",
    title: "Daily allowance & auto-log toggle",
    description:
      "Auto-log daily is OFF by default. Click the toggle to turn automatic daily logging On or Off, or click Log allowance manually.",
    actionHint: "Try it: click Auto-log daily or Log allowance in the highlighted bar.",
    icon: "coin",
    view: "Transactions",
    target: "tx-autolog",
  },
  {
    eyebrow: "STEP 04 / 07 · PREDICTIVE AI",
    title: "Paste Shopee, Lazada, or Amazon links",
    description:
      "Paste any product URL and optional price here. SaveMore predicts Fast, Balanced, and Relaxed daily, monthly, and yearly saving plans.",
    actionHint: "Try it: paste a product link above and click Analyze ↗.",
    icon: "planner",
    view: "Plan a Purchase",
    target: "planner-url",
  },
  {
    eyebrow: "STEP 05 / 07 · SAVINGS GOALS",
    title: "Create & fund savings goals",
    description:
      "Give your savings a clear target and priority. You can also turn any wishlist item into a goal later.",
    actionHint: "Try it: enter a goal name and target amount in the highlighted form.",
    icon: "goals",
    view: "Goals",
    target: "goal-form",
  },
  {
    eyebrow: "STEP 06 / 07 · BARISTA AI BUDDY",
    title: "Meet your corner Barista AI",
    description:
      "Your corner companion warns you in a speech bubble whenever spending passes your daily budget, exceeds your room to spend, or after missed days.",
    actionHint: "Try it: click the highlighted Barista sprite in the bottom-right corner!",
    icon: "sparkle",
    view: "Dashboard",
    target: "ai-companion",
  },
  {
    eyebrow: "STEP 07 / 07 · TOP BAR",
    title: "Streaks, Guide, BGM & Themes",
    description:
      "Track your consecutive login streak, reopen this ? Guide anytime, toggle seasonal café BGM, or switch between Midnight Café and Morning Roast.",
    actionHint: "Try it: click BGM to hear cozy café music or switch Light/Dark!",
    icon: "flame",
    view: "Dashboard",
    target: "topbar-controls",
  },
];

type SpotlightBox = {
  top: number;
  left: number;
  width: number;
  height: number;
  viewportW: number;
  viewportH: number;
};

type QuickGuideModalProps = {
  onClose: (completed: boolean) => void;
  onSelectView: (view: View) => void;
  onPlaySfx: (kind: SfxKind) => void;
};

export function QuickGuideModal({
  onClose,
  onSelectView,
  onPlaySfx,
}: QuickGuideModalProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [spot, setSpot] = useState<SpotlightBox | null>(null);

  const current = TOUR_STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  useEffect(() => {
    let rafId = 0;

    const measure = () => {
      const el = document.querySelector<HTMLElement>(`[data-tour="${current.target}"]`);
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const pad = 8;
      setSpot({
        top: Math.max(4, rect.top - pad),
        left: Math.max(4, rect.left - pad),
        width: Math.min(window.innerWidth - 8, rect.width + pad * 2),
        height: rect.height + pad * 2,
        viewportW: window.innerWidth,
        viewportH: window.innerHeight,
      });
    };

    const scrollAndMeasure = () => {
      const el = document.querySelector<HTMLElement>(`[data-tour="${current.target}"]`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      measure();
    };

    rafId = window.requestAnimationFrame(scrollAndMeasure);
    const settleTimer = window.setTimeout(measure, 240);

    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(settleTimer);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [current.target]);

  const goToStep = (nextIndex: number) => {
    const clamped = Math.max(0, Math.min(TOUR_STEPS.length - 1, nextIndex));
    onPlaySfx("tap");
    setStepIndex(clamped);
    onSelectView(TOUR_STEPS[clamped].view);
  };

  const handleNext = () => {
    if (isLast) {
      onPlaySfx("success");
      onSelectView("Dashboard");
      onClose(true);
      return;
    }
    goToStep(stepIndex + 1);
  };

  const handlePrev = () => {
    goToStep(stepIndex - 1);
  };

  // Compute smart non-overlapping tooltip position beside the highlighted element
  const tooltipStyle = (() => {
    if (!spot) {
      return {
        top: "50%",
        left: "50%",
        transform: "translate(-50%, -50%)",
      };
    }

    const width = Math.min(390, spot.viewportW - 24);
    const estHeight = 290;
    const gap = 14;

    const centeredLeft = spot.left + spot.width / 2 - width / 2;
    const clampedLeft = Math.max(12, Math.min(spot.viewportW - width - 12, centeredLeft));

    const spaceBelow = spot.viewportH - (spot.top + spot.height + gap);
    const spaceAbove = spot.top - gap;

    let top = 16;
    if (spaceBelow >= estHeight) {
      top = spot.top + spot.height + gap;
    } else if (spaceAbove >= estHeight) {
      top = spot.top - estHeight - gap;
    } else if (spot.top > spot.viewportH / 2) {
      top = 14;
    } else {
      top = Math.max(14, spot.viewportH - estHeight - 14);
    }

    return {
      top: `${Math.round(top)}px`,
      left: `${Math.round(clampedLeft)}px`,
      width: `${Math.round(width)}px`,
    };
  })();

  return (
    <div className="tour-layer" role="dialog" aria-modal="false" aria-labelledby="tour-step-title">
      {spot ? (
        <div
          className="tour-spotlight-ring"
          style={{
            top: `${spot.top}px`,
            left: `${spot.left}px`,
            width: `${spot.width}px`,
            height: `${spot.height}px`,
          }}
          aria-hidden="true"
        />
      ) : (
        <div className="tour-fallback-scrim" aria-hidden="true" />
      )}

      <div className="tour-tooltip panel" style={tooltipStyle}>
        <CafeAwningBar />
        <div className="guide-body">
          <div className="guide-top-row">
            <span className="eyebrow">{current.eyebrow}</span>
            <button
              type="button"
              className="delete-icon"
              aria-label="Close interactive guide"
              onClick={() => {
                onPlaySfx("tap");
                onClose(false);
              }}
            >
              ×
            </button>
          </div>

          <div
            className="guide-step-dots tour-dots-7"
            aria-label={`Step ${stepIndex + 1} of ${TOUR_STEPS.length}`}
          >
            {TOUR_STEPS.map((step, idx) => (
              <button
                type="button"
                key={step.eyebrow}
                className={
                  idx === stepIndex
                    ? "guide-dot active"
                    : idx < stepIndex
                      ? "guide-dot done"
                      : "guide-dot"
                }
                aria-label={`Jump to step ${idx + 1}: ${step.title}`}
                onClick={() => goToStep(idx)}
              />
            ))}
          </div>

          <div className="guide-hero">
            <div className="guide-hero-icon">
              <PixelIcon name={current.icon} size={22} />
            </div>
            <div>
              <h2 id="tour-step-title">{current.title}</h2>
              <p className="guide-subtitle">{current.description}</p>
            </div>
          </div>

          <div className="tour-action-hint">
            <span className="tour-try-badge">TRY IT</span>
            <p>{current.actionHint}</p>
          </div>

          <div className="guide-footer">
            <div className="guide-footer-left">
              {!isFirst ? (
                <button type="button" className="small-action" onClick={handlePrev}>
                  ← Back
                </button>
              ) : (
                <button
                  type="button"
                  className="text-button"
                  onClick={() => {
                    onPlaySfx("tap");
                    onClose(false);
                  }}
                >
                  Skip tour
                </button>
              )}
            </div>

            <button type="button" className="primary-action" onClick={handleNext}>
              {isLast ? "Finish tour ✓" : "Next →"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
