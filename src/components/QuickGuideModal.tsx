"use client";

import { useEffect, useState } from "react";
import { CafeAwningBar, PixelIcon, type PixelIconName } from "@/components/PixelIcons";
import type { SfxKind, View } from "@/lib/types";

type GuideStep = {
  eyebrow: string;
  title: string;
  subtitle: string;
  icon: PixelIconName;
  targetView: View;
  targetLabel: string;
  tips: string[];
};

const GUIDE_STEPS: GuideStep[] = [
  {
    eyebrow: "STEP 01 · WELCOME TO SAVEMORE CAFÉ",
    title: "Your private money space",
    subtitle: "Everything stays in your browser's localStorage — no account or cloud database needed.",
    icon: "dashboard",
    targetView: "Dashboard",
    targetLabel: "View Dashboard",
    tips: [
      "Available Balance tracks your starting balance plus recorded income minus expenses.",
      "Safety Buffer keeps emergency pesos untouched; everything above it is your Room to Spend.",
      "Export or restore a .json backup anytime inside Settings.",
    ],
  },
  {
    eyebrow: "STEP 02 · ALLOWANCE & DAILY LEDGER",
    title: "Log allowance and spending",
    subtitle: "Keep your cash flow accurate so predictions and warnings stay sharp.",
    icon: "transactions",
    targetView: "Transactions",
    targetLabel: "Open Transactions",
    tips: [
      "Add expenses or income in Transactions, or use the one-click Log allowance button.",
      "Auto-log daily allowance is OFF by default — turn it On in Transactions or Settings if you want SaveMore to log your daily allowance automatically even on days you don't visit.",
      "Filter entries between All, Income, and Expenses anytime.",
    ],
  },
  {
    eyebrow: "STEP 03 · PREDICTIVE AI PLANNER",
    title: "Plan Shopee & Lazada purchases",
    subtitle: "Paste any product link to see how fast you can save without touching your buffer.",
    icon: "planner",
    targetView: "Plan a Purchase",
    targetLabel: "Try Purchase Planner",
    tips: [
      "Paste a link from Shopee, Lazada, Amazon, TikTok Shop, or other stores and enter the price.",
      "Compare Fast, Balanced, and Relaxed savings plans across Daily, Monthly, and Yearly cadences.",
      "Optionally add your own Gemini API key in Settings for AI price estimates and tailored tips.",
    ],
  },
  {
    eyebrow: "STEP 04 · STREAKS & BARISTA AI",
    title: "Meet your corner Barista buddy",
    subtitle: "Your pixel companion watches your daily budget and room to spend from the bottom-right corner.",
    icon: "flame",
    targetView: "Goals",
    targetLabel: "View Savings Goals",
    tips: [
      "Visit daily to grow your consecutive login streak badge in the top bar.",
      "If spending goes over your daily budget or dips into your safety buffer, the corner sprite pops a speech-bubble warning.",
      "If you miss days without logging in, the Barista welcomes you back and advises adjusting your savings.",
    ],
  },
  {
    eyebrow: "STEP 05 · MAKE IT COZY",
    title: "Themes, seasons & café music",
    subtitle: "Personalize SaveMore's look and sound to match your vibe.",
    icon: "sparkle",
    targetView: "Settings",
    targetLabel: "Open Settings",
    tips: [
      "Switch between Midnight Café (dark) and Morning Roast (light) from the top bar.",
      "Themes automatically shift across Spring, Summer, Autumn, Winter, and Holidays — or pick one manually.",
      "Tap BGM in the top bar for seasonal lo-fi café music and gentle UI sound effects.",
    ],
  },
];

type QuickGuideModalProps = {
  onClose: (completed: boolean) => void;
  onNavigate: (view: View) => void;
  onPlaySfx: (kind: SfxKind) => void;
};

export function QuickGuideModal({
  onClose,
  onNavigate,
  onPlaySfx,
}: QuickGuideModalProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const current = GUIDE_STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === GUIDE_STEPS.length - 1;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const handleNext = () => {
    if (isLast) {
      onPlaySfx("success");
      onClose(true);
      return;
    }
    onPlaySfx("tap");
    setStepIndex((prev) => Math.min(GUIDE_STEPS.length - 1, prev + 1));
  };

  const handlePrev = () => {
    onPlaySfx("tap");
    setStepIndex((prev) => Math.max(0, prev - 1));
  };

  const handleJump = () => {
    onPlaySfx("tap");
    onClose(true);
    onNavigate(current.targetView);
  };

  return (
    <div
      className="guide-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-guide-title"
    >
      <div className="guide-modal panel">
        <CafeAwningBar />
        <div className="guide-body">
          <div className="guide-top-row">
            <span className="eyebrow">{current.eyebrow}</span>
            <button
              type="button"
              className="delete-icon"
              aria-label="Skip quick guide"
              onClick={() => {
                onPlaySfx("tap");
                onClose(false);
              }}
            >
              ×
            </button>
          </div>

          <div className="guide-step-dots" aria-label={`Step ${stepIndex + 1} of ${GUIDE_STEPS.length}`}>
            {GUIDE_STEPS.map((step, idx) => (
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
                aria-label={`Go to step ${idx + 1}: ${step.title}`}
                onClick={() => {
                  onPlaySfx("tap");
                  setStepIndex(idx);
                }}
              />
            ))}
          </div>

          <div className="guide-hero">
            <div className="guide-hero-icon">
              <PixelIcon name={current.icon} size={24} />
            </div>
            <div>
              <h2 id="quick-guide-title">{current.title}</h2>
              <p className="guide-subtitle">{current.subtitle}</p>
            </div>
          </div>

          <ul className="guide-tips-list">
            {current.tips.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>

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
              <button type="button" className="small-action" onClick={handleJump}>
                {current.targetLabel} ↗
              </button>
            </div>

            <button type="button" className="primary-action" onClick={handleNext}>
              {isLast ? "Start using SaveMore ✓" : "Next →"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
