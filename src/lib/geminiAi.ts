import type { BudgetGuardStatus } from "@/lib/budgetGuard";
import type { AiAdvisorResult, AllowanceFrequency } from "@/lib/types";
import { normalizeAllowance } from "@/lib/predictiveEngine";

export type GeminiAdviceParams = {
  apiKey: string;
  url: string;
  store: string;
  title: string;
  pricePhp: number | null;
  allowanceAmount: number;
  allowanceFrequency: AllowanceFrequency;
  safeToSaveNow: number;
  safetyBuffer: number;
  topSpendingCategory: string | null;
  topSpendingMonthly: number;
};

export async function fetchGeminiProductAdvice(
  params: GeminiAdviceParams
): Promise<{ ok: true; data: AiAdvisorResult } | { ok: false; error: string }> {
  const key = params.apiKey.trim();
  if (!key) {
    return { ok: false, error: "No Gemini API key configured." };
  }

  const normalized = normalizeAllowance(params.allowanceAmount, params.allowanceFrequency);
  const prompt = [
    "You are SaveMore's calm, practical personal finance & purchase-planning AI advisor for users in the Philippines (currency: PHP ₱).",
    "Analyze the product URL and the user's allowance snapshot below, and respond ONLY with a JSON object matching this schema:",
    "{",
    '  "refinedTitle": "string (clean, readable product name inferred from URL/title)",',
    '  "estimatedPricePhp": number (typical Philippine retail price in PHP if price is unknown or 0; otherwise echo or refine cautiously),',
    '  "category": "string (one of: Electronics, Gaming, Fashion, Home & Living, Education, Health & Beauty, Shopping)",',
    '  "verdict": "string (1 concise sentence assessing affordability vs allowance & safety buffer)",',
    '  "budgetStrategy": "string (2 concise sentences giving a practical daily/monthly/yearly saving strategy)",',
    '  "smartTip": "string (1 concise shopping/timing tip such as Shopee/Lazada payday vouchers or avoiding impulse add-ons)"',
    "}",
    "",
    `Product URL: ${params.url}`,
    `Detected Store: ${params.store}`,
    `Parsed Product Name: ${params.title}`,
    `User-entered Price (PHP): ${params.pricePhp && params.pricePhp > 0 ? params.pricePhp : "Unknown — please estimate realistic PHP market price"}`,
    `User Allowance: ₱${Math.round(params.allowanceAmount)} ${params.allowanceFrequency} (≈ ₱${Math.round(normalized.daily)}/day, ₱${Math.round(normalized.monthly)}/month, ₱${Math.round(normalized.yearly)}/year)`,
    `Safe-to-Save Balance Now: ₱${Math.round(params.safeToSaveNow)} (Safety Buffer: ₱${Math.round(params.safetyBuffer)})`,
    params.topSpendingCategory
      ? `Top Spending Category: ${params.topSpendingCategory} (≈ ₱${Math.round(params.topSpendingMonthly)}/month)`
      : "Spending History: No expenses logged yet",
  ].join("\n");

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`;

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.3,
        },
      }),
    });

    if (!response.ok) {
      let message = `Gemini API returned status ${response.status}.`;
      try {
        const errBody = (await response.json()) as { error?: { message?: string } };
        if (errBody?.error?.message) {
          message = errBody.error.message;
        }
      } catch {
        // Keep generic HTTP error
      }
      return { ok: false, error: message };
    }

    const payload = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return { ok: false, error: "Gemini returned an empty response." };
    }

    const cleanedText = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    const parsed = JSON.parse(cleanedText) as Record<string, unknown>;

    const verdict = typeof parsed.verdict === "string" ? parsed.verdict.trim() : "";
    const budgetStrategy =
      typeof parsed.budgetStrategy === "string" ? parsed.budgetStrategy.trim() : "";
    const smartTip = typeof parsed.smartTip === "string" ? parsed.smartTip.trim() : "";

    if (!verdict || !budgetStrategy) {
      return { ok: false, error: "Gemini returned an incomplete recommendation." };
    }

    const estimatedPriceRaw = Number(parsed.estimatedPricePhp);
    const estimatedPricePhp =
      Number.isFinite(estimatedPriceRaw) && estimatedPriceRaw > 0
        ? Math.round(estimatedPriceRaw)
        : undefined;

    return {
      ok: true,
      data: {
        refinedTitle:
          typeof parsed.refinedTitle === "string" && parsed.refinedTitle.trim()
            ? parsed.refinedTitle.trim()
            : undefined,
        estimatedPricePhp,
        category:
          typeof parsed.category === "string" && parsed.category.trim()
            ? parsed.category.trim()
            : undefined,
        verdict,
        budgetStrategy,
        smartTip:
          smartTip || "Compare seller vouchers and shipping fees before checking out.",
      },
    };
  } catch {
    return {
      ok: false,
      error: "Could not reach Gemini API. Check your internet connection or API key.",
    };
  }
}

export async function fetchGeminiBudgetNudge(params: {
  apiKey: string;
  status: BudgetGuardStatus;
  safetyBuffer: number;
  topCategory: string | null;
}): Promise<{ ok: true; tip: string } | { ok: false; error: string }> {
  const key = params.apiKey.trim();
  if (!key) {
    return { ok: false, error: "No Gemini API key configured." };
  }

  const prompt = [
    "You are SaveMore's cozy pixel café barista AI buddy helping a user in the Philippines (PHP ₱) recover from overspending.",
    "Reply with ONLY a JSON object: { \"tip\": \"string (1 to 2 warm, practical sentences)\" }.",
    "",
    `Warning Type: ${params.status.badge} — ${params.status.title}`,
    `Today Spent: ₱${Math.round(params.status.todaySpent)} / Daily Budget: ₱${Math.round(params.status.dailyBudget)}`,
    `Safe Room to Spend: ₱${Math.round(params.status.roomToSpend)} (Safety Buffer: ₱${Math.round(params.safetyBuffer)})`,
    params.topCategory ? `Top Spending Category: ${params.topCategory}` : "Top Spending Category: None yet",
  ].join("\n");

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`;

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.4,
        },
      }),
    });

    if (!response.ok) {
      return { ok: false, error: `Gemini API returned status ${response.status}.` };
    }

    const payload = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return { ok: false, error: "Gemini returned an empty tip." };
    }

    const cleaned = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    const parsed = JSON.parse(cleaned) as Record<string, unknown>;
    const tip = typeof parsed.tip === "string" ? parsed.tip.trim() : "";
    if (!tip) {
      return { ok: false, error: "Could not read AI tip." };
    }

    return { ok: true, tip };
  } catch {
    return {
      ok: false,
      error: "Could not reach Gemini API right now.",
    };
  }
}
