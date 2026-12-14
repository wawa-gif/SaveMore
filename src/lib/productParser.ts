import type { ParsedProduct } from "@/lib/types";

const SHORT_LINK_HOSTS = [
  "shp.ee",
  "amzn.to",
  "vt.tiktok.com",
  "bit.ly",
  "tinyurl.com",
];

const GENERIC_SEGMENTS = new Set([
  "product",
  "products",
  "item",
  "items",
  "p",
  "dp",
  "gp",
  "shop",
  "store",
  "ph",
  "en",
  "catalog",
  "detail",
  "details",
  "index",
  "search",
  "category",
  "mall",
]);

function detectStore(hostname: string): string {
  const host = hostname.toLowerCase();
  if (host.includes("shopee") || host === "shp.ee" || host.endsWith(".shp.ee")) return "Shopee";
  if (host.includes("lazada")) return "Lazada";
  if (host.includes("amazon") || host === "amzn.to" || host.endsWith(".amzn.to")) return "Amazon";
  if (host.includes("tiktok")) return "TikTok Shop";
  if (host.includes("zalora")) return "Zalora";
  if (host.includes("shein")) return "Shein";
  if (host.includes("datablitz")) return "DataBlitz";
  if (host.includes("abenson")) return "Abenson";
  if (host === "apple.com" || host.endsWith(".apple.com")) return "Apple";
  if (host.includes("ebay")) return "eBay";

  const parts = host.replace(/^www\./, "").replace(/^m\./, "").split(".");
  const meaningful = parts.find(
    (part) => part.length > 1 && !["com", "ph", "co", "net", "org", "shop", "store"].includes(part)
  );
  if (!meaningful) return "Online Store";
  return meaningful.charAt(0).toUpperCase() + meaningful.slice(1);
}

function isShortenerHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (SHORT_LINK_HOSTS.some((shortHost) => host === shortHost || host.endsWith(`.${shortHost}`))) {
    return true;
  }
  if (host.startsWith("s.lazada.") || host.startsWith("s.shopee.")) {
    return true;
  }
  return false;
}

function safeDecode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

function formatSmartTitle(rawSlug: string): string {
  const cleaned = safeDecode(rawSlug)
    .replace(/\.(html?|php|aspx?)$/i, "")
    .replace(/[-_+]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return "";

  const words = cleaned.split(" ").filter(Boolean).slice(0, 14);
  return words
    .map((word) => {
      // Preserve technical model numbers, storage specs, and acronyms
      if (/^[A-Z0-9-]{2,}$/.test(word) && /\d/.test(word)) return word;
      if (/^(USB|LED|OLED|QLED|LCD|RGB|SSD|HDD|RAM|CPU|GPU|HDR|4K|5G|WI-FI|WIFI|ANC|PRO|MAX|ULTRA|MINI|SE|XL|XS|XXL|PC|TV)$/i.test(word)) {
        return word.toUpperCase();
      }
      if (/^(iphone|ipad|ipod|imac|macbook|airpods)$/i.test(word)) {
        const lower = word.toLowerCase();
        if (lower.startsWith("i")) return `i${lower.charAt(1).toUpperCase()}${lower.slice(2)}`;
        if (lower === "macbook") return "MacBook";
        return "AirPods";
      }
      if (/\d/.test(word) && /[a-zA-Z]/.test(word)) {
        return word.toUpperCase();
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(" ");
}

function extractSlugFromUrl(url: URL, store: string): { slug: string; confidence: "high" | "medium" | "low" } {
  const rawPath = url.pathname;
  const segments = rawPath.split("/").filter(Boolean);

  if (store === "Shopee") {
    // Format: /Product-Name-Slug-i.12345.67890
    for (const segment of segments) {
      const match = segment.match(/^(.+)-i\.\d+\.\d+$/i);
      if (match && match[1]) {
        return { slug: match[1], confidence: "high" };
      }
    }
  }

  if (store === "Lazada") {
    // Format: /products/product-name-slug-i123456-s789012.html
    const productsIndex = segments.findIndex((seg) => seg.toLowerCase() === "products");
    if (productsIndex !== -1 && segments[productsIndex + 1]) {
      const stripped = segments[productsIndex + 1]
        .replace(/\.(html?|php)$/i, "")
        .replace(/-i\d+(-s\d+)?$/i, "");
      if (stripped) return { slug: stripped, confidence: "high" };
    }
  }

  if (store === "Amazon") {
    // Format: /Product-Name-Slug/dp/B09XS7JWHH
    const dpIndex = segments.findIndex((seg) => ["dp", "gp"].includes(seg.toLowerCase()));
    if (dpIndex > 0) {
      const candidate = segments[dpIndex - 1];
      if (candidate && !GENERIC_SEGMENTS.has(candidate.toLowerCase())) {
        return { slug: candidate, confidence: "high" };
      }
    }
  }

  // Generic path heuristics: segment right after /products/, /product/, /item/, /p/
  for (let i = 0; i < segments.length - 1; i++) {
    const lower = segments[i].toLowerCase();
    if (["products", "product", "item", "p"].includes(lower)) {
      const next = segments[i + 1]
        .replace(/\.(html?|php)$/i, "")
        .replace(/-i\.\d+\.\d+$/i, "")
        .replace(/-i\d+(-s\d+)?$/i, "")
        .replace(/-\d{5,}$/i, "");
      if (next && !/^\d+$/.test(next)) {
        return { slug: next, confidence: "medium" };
      }
    }
  }

  // Fallback: longest non-numeric, non-generic segment
  const candidates = segments
    .map((seg) =>
      seg
        .replace(/\.(html?|php)$/i, "")
        .replace(/-i\.\d+\.\d+$/i, "")
        .replace(/-i\d+(-s\d+)?$/i, "")
    )
    .filter((seg) => {
      const lower = seg.toLowerCase();
      return (
        seg.length >= 4 &&
        !GENERIC_SEGMENTS.has(lower) &&
        !/^\d+$/.test(seg) &&
        !/^b0[a-z0-9]{8}$/i.test(seg)
      );
    })
    .sort((a, b) => b.length - a.length);

  if (candidates.length > 0) {
    return { slug: candidates[0], confidence: "medium" };
  }

  return { slug: "", confidence: "low" };
}

export function inferProductCategory(title: string): string {
  const lower = title.toLowerCase();

  if (
    /\b(headphone|earphone|earbud|airpod|speaker|laptop|macbook|phone|iphone|samsung|xiaomi|tablet|ipad|monitor|keyboard|mouse|camera|charger|powerbank|watch|smartwatch|ssd|router|tv|sony|logitech|anker|ugreen)\b/.test(
      lower
    )
  ) {
    return "Electronics";
  }
  if (/\b(nintendo|switch|ps5|playstation|xbox|steam|gaming|controller|console|gpu|rtx|keycap)\b/.test(lower)) {
    return "Gaming";
  }
  if (
    /\b(shoe|sneaker|shirt|hoodie|jacket|dress|pants|jeans|bag|backpack|wallet|cap|hat|sandal|nike|adidas|uniqlo|watch strap)\b/.test(
      lower
    )
  ) {
    return "Fashion";
  }
  if (
    /\b(chair|desk|table|lamp|pillow|mattress|bedsheet|blender|airfryer|fryer|kettle|mug|storage|organizer|vacuum|fan|aircon|humidifier)\b/.test(
      lower
    )
  ) {
    return "Home & Living";
  }
  if (/\b(book|notebook|pen|pencil|calculator|textbook|study|course|stand|tablet pen)\b/.test(lower)) {
    return "Education";
  }
  if (/\b(skincare|sunscreen|serum|cleanser|moisturizer|perfume|shampoo|vitamin|supplement|toothbrush)\b/.test(lower)) {
    return "Health & Beauty";
  }

  return "Shopping";
}

export function parseProductUrl(
  rawInput: string
): { ok: true; product: ParsedProduct } | { ok: false; error: string } {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, error: "Paste a product link from Shopee, Lazada, Amazon, or another store." };
  }

  const hasProtocol = /^[a-zA-Z][a-zA-Z\d+.-]*:/.test(trimmed);
  const candidateUrl = hasProtocol ? trimmed : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(candidateUrl);
  } catch {
    return { ok: false, error: "That doesn't look like a valid web link. Try copying the full URL." };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, error: "Only http:// and https:// product links are supported." };
  }

  if (!parsed.hostname.includes(".")) {
    return { ok: false, error: "Include a full store domain (for example shopee.ph or lazada.com.ph)." };
  }

  const store = detectStore(parsed.hostname);
  const shortLink = isShortenerHost(parsed.hostname);
  const { slug, confidence } = shortLink
    ? { slug: "", confidence: "low" as const }
    : extractSlugFromUrl(parsed, store);

  const formatted = slug ? formatSmartTitle(slug) : "";
  const title = formatted || `${store} Item`;
  const category = inferProductCategory(title);

  return {
    ok: true,
    product: {
      normalizedUrl: parsed.toString(),
      store,
      title,
      category,
      isShortLink: shortLink,
      confidence: formatted ? confidence : "low",
    },
  };
}
