"use client";

import { FormEvent, useState } from "react";
import { PixelIcon } from "@/components/PixelIcons";
import { fetchGeminiProductAdvice } from "@/lib/geminiAi";
import { parseProductUrl } from "@/lib/productParser";
import {
  analyzeSpending,
  cadenceUnitLabel,
  generatePredictivePlan,
  normalizeAllowance,
  valueForCadence,
} from "@/lib/predictiveEngine";
import type {
  AiAdvisorResult,
  AllowanceFrequency,
  Goal,
  ParsedProduct,
  PlanTierName,
  SfxKind,
  Transaction,
  UserProfile,
  WishlistItem,
} from "@/lib/types";
import { createId, money, todayIsoDate } from "@/lib/types";

export type PlannerDraft = {
  url: string;
  title: string;
  price: number;
  store: string;
  category?: string;
};

type PurchasePlannerProps = {
  profile: UserProfile;
  balance: number;
  safeToSave: number;
  transactions: Transaction[];
  goals: Goal[];
  geminiKey: string;
  initialDraft?: PlannerDraft | null;
  onPlaySfx: (kind: SfxKind) => void;
  onSaveAllowance: (amount: number, frequency: AllowanceFrequency) => void;
  onSaveToWishlist: (item: WishlistItem) => void;
  onCreateGoal: (goal: Goal) => void;
  onOpenSettings: () => void;
};

export function PurchasePlanner({
  profile,
  balance,
  safeToSave,
  transactions,
  goals,
  geminiKey,
  initialDraft,
  onPlaySfx,
  onSaveAllowance,
  onSaveToWishlist,
  onCreateGoal,
  onOpenSettings,
}: PurchasePlannerProps) {
  const [urlInput, setUrlInput] = useState(initialDraft?.url ?? "");
  const [quickPriceInput, setQuickPriceInput] = useState(
    initialDraft && initialDraft.price > 0 ? String(initialDraft.price) : ""
  );
  const [parseError, setParseError] = useState("");
  const [parsedProduct, setParsedProduct] = useState<ParsedProduct | null>(() => {
    if (!initialDraft) return null;
    return {
      normalizedUrl: initialDraft.url,
      store: initialDraft.store,
      title: initialDraft.title,
      category: initialDraft.category ?? "Shopping",
      isShortLink: false,
      confidence: "high",
    };
  });

  const [productTitle, setProductTitle] = useState(initialDraft?.title ?? "");
  const [productPrice, setProductPrice] = useState(
    initialDraft && initialDraft.price > 0 ? String(initialDraft.price) : ""
  );
  const [editingProduct, setEditingProduct] = useState(false);

  const [testAllowanceAmount, setTestAllowanceAmount] = useState(
    profile.allowanceAmount > 0 ? String(profile.allowanceAmount) : ""
  );
  const [testAllowanceFreq, setTestAllowanceFreq] = useState<AllowanceFrequency>(
    profile.allowanceFrequency
  );
  const [editingAllowance, setEditingAllowance] = useState(profile.allowanceAmount <= 0);
  const [useSafeUpfront, setUseSafeUpfront] = useState(safeToSave > 0);

  const [cadenceTab, setCadenceTab] = useState<AllowanceFrequency>(profile.allowanceFrequency);
  const [selectedPlanName, setSelectedPlanName] = useState<PlanTierName>("Balanced");

  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiResult, setAiResult] = useState<AiAdvisorResult | null>(null);

  const effectiveAllowanceAmount = Math.max(0, Number(testAllowanceAmount) || 0);
  const effectivePrice = Math.max(0, Number(productPrice) || 0);
  const allowanceChanged =
    effectiveAllowanceAmount !== profile.allowanceAmount ||
    testAllowanceFreq !== profile.allowanceFrequency;

  const runGeminiAdvisor = async (params: {
    url: string;
    store: string;
    title: string;
    price: number | null;
  }) => {
    if (!geminiKey) return;
    setAiLoading(true);
    setAiError("");
    const normalized = normalizeAllowance(effectiveAllowanceAmount, testAllowanceFreq);
    const spendingSummary = analyzeSpending(transactions, normalized.daily);

    const response = await fetchGeminiProductAdvice({
      apiKey: geminiKey,
      url: params.url,
      store: params.store,
      title: params.title,
      pricePhp: params.price,
      allowanceAmount: effectiveAllowanceAmount,
      allowanceFrequency: testAllowanceFreq,
      safeToSaveNow: safeToSave,
      safetyBuffer: profile.safetyBuffer,
      topSpendingCategory: spendingSummary.topDiscretionaryCategory,
      topSpendingMonthly: spendingSummary.topDiscretionaryMonthly,
    });

    setAiLoading(false);
    if (response.ok) {
      onPlaySfx("sparkle");
      setAiResult(response.data);
      if (response.data.refinedTitle && parsedProduct?.confidence === "low") {
        setProductTitle(response.data.refinedTitle);
      }
      if ((!params.price || params.price <= 0) && response.data.estimatedPricePhp) {
        setProductPrice(String(response.data.estimatedPricePhp));
      }
    } else {
      setAiError(response.error);
    }
  };

  const handleAnalyze = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setParseError("");
    setAiResult(null);
    setAiError("");

    const result = parseProductUrl(urlInput);
    if (!result.ok) {
      onPlaySfx("error");
      setParseError(result.error);
      return;
    }

    onPlaySfx("sparkle");
    setParsedProduct(result.product);
    setProductTitle(result.product.title);
    const enteredPrice = Number(quickPriceInput);
    const resolvedPrice = Number.isFinite(enteredPrice) && enteredPrice > 0 ? enteredPrice : 0;
    if (resolvedPrice > 0) {
      setProductPrice(String(resolvedPrice));
    }
    setEditingProduct(result.product.isShortLink || result.product.confidence === "low");

    if (geminiKey) {
      await runGeminiAdvisor({
        url: result.product.normalizedUrl,
        store: result.product.store,
        title: result.product.title,
        price: resolvedPrice > 0 ? resolvedPrice : null,
      });
    }
  };

  const analysis =
    parsedProduct && effectivePrice > 0 && effectiveAllowanceAmount > 0
      ? generatePredictivePlan({
          price: effectivePrice,
          allowanceAmount: effectiveAllowanceAmount,
          allowanceFrequency: testAllowanceFreq,
          currentBalance: balance,
          safetyBuffer: profile.safetyBuffer,
          transactions,
          goals,
          useSafeBalanceUpfront: useSafeUpfront,
        })
      : null;

  const selectedPlan =
    analysis?.plans.find((plan) => plan.name === selectedPlanName) ?? analysis?.plans[1] ?? null;

  const handleSaveWishlist = () => {
    if (!parsedProduct || effectivePrice <= 0) return;
    const perPeriod = selectedPlan ? valueForCadence(selectedPlan, cadenceTab) : undefined;
    onSaveToWishlist({
      id: createId("wish"),
      title: productTitle.trim() || parsedProduct.title,
      price: effectivePrice,
      store: parsedProduct.store,
      sourceUrl: parsedProduct.normalizedUrl,
      saved: useSafeUpfront ? Math.min(safeToSave, effectivePrice) : 0,
      category: parsedProduct.category,
      chosenPlanName: selectedPlan?.name,
      recommendedPerPeriod: perPeriod,
      period: cadenceTab,
      estimatedDate: selectedPlan?.estimatedDateLabel,
      createdAt: todayIsoDate(),
    });
  };

  const handleCreateGoal = () => {
    if (!parsedProduct || effectivePrice <= 0) return;
    onCreateGoal({
      id: createId("goal"),
      title: productTitle.trim() || parsedProduct.title,
      saved: useSafeUpfront ? Math.min(safeToSave, effectivePrice) : 0,
      target: effectivePrice,
      priority: "Normal",
      due: selectedPlan ? selectedPlan.estimatedDateLabel : "No date",
      color: "orange",
      sourceUrl: parsedProduct.normalizedUrl,
    });
  };

  const allowanceNormalized = normalizeAllowance(effectiveAllowanceAmount, testAllowanceFreq);

  return (
    <>
      <div className="page-intro">
        <div>
          <p className="eyebrow">PREDICTIVE BUDGET PLANNER</p>
          <h1>
            Plan a purchase<span>.</span>
          </h1>
          <p className="intro-copy">
            Paste a link from Shopee, Lazada, Amazon, or any online shop. We forecast daily,
            monthly, and yearly savings paths tailored to your allowance.
          </p>
        </div>
      </div>

      {/* Step 01: Paste Product Link */}
      <form className="planner-wide panel" onSubmit={handleAnalyze}>
        <div className="planner-copy">
          <div className="plan-number">01</div>
          <div>
            <h3>Paste a product link</h3>
            <p>
              We extract the store, product name, and category right in your browser, then let
              you confirm the price.
            </p>
          </div>
        </div>

        <div className="planner-inputs-row" data-tour="planner-url">
          <div className="url-input">
            <span>
              <PixelIcon name="search" size={16} />
            </span>
            <input
              value={urlInput}
              onChange={(event) => setUrlInput(event.target.value)}
              placeholder="Paste a Shopee, Lazada, Amazon, or TikTok Shop link"
              aria-label="Product link"
            />
            <button type="submit" disabled={!urlInput.trim()}>
              Analyze <span>↗</span>
            </button>
          </div>

          <label className="quick-price-field">
            Price (₱, optional)
            <input
              type="number"
              min="1"
              step="any"
              value={quickPriceInput}
              onChange={(event) => {
                setQuickPriceInput(event.target.value);
                if (parsedProduct) {
                  setProductPrice(event.target.value);
                }
              }}
              placeholder="e.g. 2499"
            />
          </label>
        </div>

        <div className="supported">
          <span>Supported</span>
          <b>Shopee</b>
          <b>Lazada</b>
          <b>Amazon</b>
          <b>TikTok Shop</b>
          <b>Zalora</b>
          <b>and more</b>
        </div>

        {parseError && <p className="form-error">{parseError}</p>}

        {parsedProduct && (
          <div className="found-product">
            <div className="product-badge-box">
              <span>{parsedProduct.store.slice(0, 2).toUpperCase()}</span>
            </div>
            <div className="product-info">
              {editingProduct ? (
                <div className="product-edit">
                  <label>
                    Product name
                    <input
                      value={productTitle}
                      onChange={(event) => setProductTitle(event.target.value)}
                      placeholder="Product name"
                    />
                  </label>
                  <label>
                    Price (₱)
                    <input
                      type="number"
                      min="1"
                      step="any"
                      value={productPrice}
                      onChange={(event) => setProductPrice(event.target.value)}
                      placeholder="Enter listing price"
                    />
                  </label>
                </div>
              ) : (
                <>
                  <div className="product-meta-row">
                    <span className="eyebrow">{parsedProduct.store}</span>
                    <span className="category-pill">{parsedProduct.category}</span>
                  </div>
                  <h3>{productTitle || parsedProduct.title}</h3>
                  <strong>
                    {effectivePrice > 0 ? money(effectivePrice) : "Enter listing price to plan"}
                  </strong>
                  <p>
                    <a
                      href={parsedProduct.normalizedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-link"
                    >
                      Open listing ↗
                    </a>
                  </p>
                </>
              )}

              {parsedProduct.isShortLink && (
                <p className="short-link-note">
                  Shortened links hide the product slug in the browser. Confirm the product name
                  and listing price above.
                </p>
              )}
            </div>

            <div className="product-actions-col">
              <button
                type="button"
                className="edit-link"
                onClick={() => setEditingProduct(!editingProduct)}
              >
                {editingProduct ? "Done" : "Edit"}
              </button>
              {geminiKey && (
                <button
                  type="button"
                  className="text-button"
                  disabled={aiLoading}
                  onClick={() =>
                    runGeminiAdvisor({
                      url: parsedProduct.normalizedUrl,
                      store: parsedProduct.store,
                      title: productTitle || parsedProduct.title,
                      price: effectivePrice > 0 ? effectivePrice : null,
                    })
                  }
                >
                  {aiLoading ? "Thinking..." : "✦ Re-run AI"}
                </button>
              )}
            </div>
          </div>
        )}
      </form>

      {/* Step 02: Allowance & Cashflow Context */}
      <section className="planner-wide panel context-panel">
        <div className="context-header">
          <div className="planner-copy">
            <div className="plan-number">02</div>
            <div>
              <h3>Allowance &amp; cashflow context</h3>
              {effectiveAllowanceAmount > 0 ? (
                <p>
                  Active allowance: <strong>{money(effectiveAllowanceAmount)}</strong> /{" "}
                  {testAllowanceFreq} ({money(allowanceNormalized.daily)}/day ·{" "}
                  {money(allowanceNormalized.monthly)}/mo ·{" "}
                  {money(allowanceNormalized.yearly)}/yr)
                </p>
              ) : (
                <p>Enter your daily, monthly, or yearly allowance to generate your budget plan.</p>
              )}
            </div>
          </div>
          <button
            type="button"
            className="small-action"
            onClick={() => setEditingAllowance(!editingAllowance)}
          >
            {editingAllowance ? "Hide allowance" : "Adjust allowance"}
          </button>
        </div>

        {editingAllowance && (
          <div className="allowance-inline-editor">
            <label>
              Allowance amount (₱)
              <input
                type="number"
                min="0"
                step="any"
                value={testAllowanceAmount}
                onChange={(event) => setTestAllowanceAmount(event.target.value)}
                placeholder="e.g. 500"
              />
            </label>
            <div className="frequency-field">
              <span className="field-label">Frequency</span>
              <div className="segmented-control">
                {(["daily", "monthly", "yearly"] as AllowanceFrequency[]).map((freq) => (
                  <button
                    key={freq}
                    type="button"
                    className={testAllowanceFreq === freq ? "seg-btn active" : "seg-btn"}
                    onClick={() => {
                      onPlaySfx("tap");
                      setTestAllowanceFreq(freq);
                      setCadenceTab(freq);
                    }}
                  >
                    {freq.charAt(0).toUpperCase() + freq.slice(1)}
                  </button>
                ))}
              </div>
            </div>
            {allowanceChanged && effectiveAllowanceAmount > 0 && (
              <button
                type="button"
                className="primary-action"
                onClick={() => onSaveAllowance(effectiveAllowanceAmount, testAllowanceFreq)}
              >
                Save to profile
              </button>
            )}
          </div>
        )}

        {safeToSave > 0 && (
          <label className="upfront-toggle">
            <input
              type="checkbox"
              checked={useSafeUpfront}
              onChange={(event) => setUseSafeUpfront(event.target.checked)}
            />
            <span>
              Apply up to <strong>{money(safeToSave)}</strong> from my safe-to-save balance upfront
            </span>
          </label>
        )}
      </section>

      {/* Missing price or allowance prompt after URL is analyzed */}
      {parsedProduct && (!effectivePrice || !effectiveAllowanceAmount) && (
        <section className="planner-wide panel prompt-missing">
          <p className="eyebrow">ONE MORE DETAIL NEEDED</p>
          <h3>
            {effectivePrice <= 0
              ? "Enter the product price above to calculate your budget plan."
              : "Enter your daily, monthly, or yearly allowance above to generate your plan."}
          </h3>
          {geminiKey && effectivePrice <= 0 && !aiLoading && (
            <button
              type="button"
              className="small-action"
              onClick={() =>
                runGeminiAdvisor({
                  url: parsedProduct.normalizedUrl,
                  store: parsedProduct.store,
                  title: productTitle || parsedProduct.title,
                  price: null,
                })
              }
            >
              ✦ Estimate PHP price with Gemini AI
            </button>
          )}
        </section>
      )}

      {/* Step 03: Predictive Budget Plan */}
      {analysis && selectedPlan && (
        <section className="plan-section visible">
          <div className="section-heading">
            <div>
              <p className="eyebrow">03 · PREDICTIVE BUDGET PLAN</p>
              <h2>Three ways to reach {productTitle || parsedProduct?.title}</h2>
            </div>
            <div className="cadence-tabs" role="tablist" aria-label="Savings cadence view">
              {(["daily", "monthly", "yearly"] as AllowanceFrequency[]).map((cadence) => (
                <button
                  key={cadence}
                  type="button"
                  role="tab"
                  aria-selected={cadenceTab === cadence}
                  className={cadenceTab === cadence ? "cadence-tab active" : "cadence-tab"}
                  onClick={() => {
                    onPlaySfx("tap");
                    setCadenceTab(cadence);
                  }}
                >
                  {cadence.charAt(0).toUpperCase() + cadence.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="plan-summary">
            <span>
              Product price <b>{money(effectivePrice)}</b>
            </span>
            <span>
              Safe to save now <b>{money(safeToSave)}</b>
            </span>
            <span>
              Remaining to save{" "}
              <b>
                {money(analysis.remainingTarget)}
                {analysis.upfrontApplied > 0 ? ` (${money(analysis.upfrontApplied)} upfront)` : ""}
              </b>
            </span>
          </div>

          <div className={`affordability verdict-${analysis.verdict}`}>
            <span className="affordability-mark">
              <PixelIcon name={analysis.verdict === "buy_now" ? "check" : "alert"} size={15} />
            </span>
            <p>
              <strong>{analysis.verdictTitle}</strong> {analysis.verdictDetail}
            </p>
          </div>

          <div className="plan-grid">
            {analysis.plans.map((plan) => {
              const isSelected = plan.name === selectedPlan.name;
              const cadenceValue = valueForCadence(plan, cadenceTab);
              const unit = cadenceUnitLabel(cadenceTab);
              return (
                <button
                  type="button"
                  key={plan.name}
                  className={isSelected ? "plan-option selected" : "plan-option"}
                  onClick={() => {
                    onPlaySfx("tap");
                    setSelectedPlanName(plan.name);
                  }}
                >
                  <div className="plan-head">
                    <span>{plan.name}</span>
                    {plan.recommended ? (
                      <b>RECOMMENDED</b>
                    ) : (
                      <em className={`comfort-tag comfort-${plan.comfortLabel.toLowerCase()}`}>
                        {plan.comfortLabel}
                      </em>
                    )}
                  </div>
                  <strong>
                    {money(cadenceValue)}
                    <small>/ {unit}</small>
                  </strong>
                  <p>{plan.note}</p>
                  <div className="plan-equivalents">
                    {cadenceTab !== "daily" && <span>{money(plan.dailySave)}/day</span>}
                    {cadenceTab !== "monthly" && <span>{money(plan.monthlySave)}/mo</span>}
                    {cadenceTab !== "yearly" && <span>{money(plan.yearlySave)}/yr</span>}
                    <span>{plan.percentOfAllowance}% of allowance</span>
                  </div>
                  <div className="plan-time">
                    Ready in <b>{plan.durationLabel}</b>
                    <span>{plan.estimatedDateLabel}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Predictive Breakdown & AI Insights */}
          <div className="predictive-details-grid">
            <div className="panel predictive-card">
              <p className="eyebrow">SELECTED PLAN ({selectedPlan.name.toUpperCase()})</p>
              <h3>Your daily, monthly &amp; yearly targets</h3>
              <div className="cadence-breakdown">
                <div>
                  <small>Daily set-aside</small>
                  <strong>{money(selectedPlan.dailySave)}</strong>
                </div>
                <div>
                  <small>Monthly set-aside</small>
                  <strong>{money(selectedPlan.monthlySave)}</strong>
                </div>
                <div>
                  <small>Yearly pace</small>
                  <strong>{money(selectedPlan.yearlySave)}</strong>
                </div>
              </div>
              <ul className="predictive-tips">
                {analysis.accelerationTip && <li>{analysis.accelerationTip}</li>}
                {analysis.goalImpactNote && <li>{analysis.goalImpactNote}</li>}
                {analysis.saleSavingsNote && <li>{analysis.saleSavingsNote}</li>}
              </ul>
            </div>

            <div className="panel predictive-card ai-card">
              <div className="ai-card-head">
                <p className="eyebrow ai-title-with-icon">
                  <PixelIcon name="sparkle" size={12} /> GEMINI AI ADVISOR
                </p>
                {!geminiKey && (
                  <button type="button" className="text-button" onClick={onOpenSettings}>
                    Add Gemini key ↗
                  </button>
                )}
              </div>
              {geminiKey ? (
                aiLoading ? (
                  <p className="muted-copy">Analyzing listing &amp; budget strategy with Gemini...</p>
                ) : aiError ? (
                  <div>
                    <p className="form-error">{aiError}</p>
                    <button
                      type="button"
                      className="small-action"
                      onClick={() =>
                        runGeminiAdvisor({
                          url: parsedProduct!.normalizedUrl,
                          store: parsedProduct!.store,
                          title: productTitle || parsedProduct!.title,
                          price: effectivePrice,
                        })
                      }
                    >
                      Retry AI analysis
                    </button>
                  </div>
                ) : aiResult ? (
                  <div className="ai-result-body">
                    <h3>{aiResult.verdict}</h3>
                    <p>{aiResult.budgetStrategy}</p>
                    <p className="ai-tip">
                      <strong>Smart tip:</strong> {aiResult.smartTip}
                    </p>
                    {aiResult.estimatedPricePhp &&
                      aiResult.estimatedPricePhp !== effectivePrice && (
                        <button
                          type="button"
                          className="small-action"
                          onClick={() => setProductPrice(String(aiResult.estimatedPricePhp))}
                        >
                          Use AI price estimate ({money(aiResult.estimatedPricePhp)})
                        </button>
                      )}
                  </div>
                ) : (
                  <div>
                    <p className="muted-copy">
                      Get an AI second opinion on pricing, timing, and budget fit.
                    </p>
                    <button
                      type="button"
                      className="small-action"
                      onClick={() =>
                        runGeminiAdvisor({
                          url: parsedProduct!.normalizedUrl,
                          store: parsedProduct!.store,
                          title: productTitle || parsedProduct!.title,
                          price: effectivePrice,
                        })
                      }
                    >
                      ✦ Run AI Advisor
                    </button>
                  </div>
                )
              ) : (
                <div className="ai-result-body">
                  <h3>Built-in predictive engine active</h3>
                  <p className="muted-copy">
                    SomeDay automatically calculates your daily, monthly, and yearly plans locally
                    using your allowance and spending history. Want AI price estimation &amp; custom
                    advice? Add your own free Gemini API key in Settings.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="planner-cta-row">
            <button type="button" className="create-goal" onClick={handleSaveWishlist}>
              Save to wishlist <span>↗</span>
            </button>
            <button type="button" className="small-action planner-goal-btn" onClick={handleCreateGoal}>
              + Create savings goal
            </button>
          </div>
        </section>
      )}
    </>
  );
}
