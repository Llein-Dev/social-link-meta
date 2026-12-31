const JUNK_TITLES = new Set([
  "facebook",
  "log in or sign up to view",
  "facebook - log in or sign up",
  "tiktok - make your day",
  "tiktok",
  "youtube",
  "just a moment...",
  "attention required!",
  "error",
]);

/**
 * Decode common named HTML entities as well as decimal and hexadecimal numeric entities.
 * @param {string} input
 * @returns {string}
 */
export function decodeHtmlEntities(input) {
  if (!input) return "";
  return String(input)
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&mdash;/g, "—")
    .replace(/&ndash;/g, "–")
    .replace(/&nbsp;/g, " ")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .trim();
}

export function isJunkTitle(title) {
  if (!title) return true;
  const clean = String(title).trim().toLowerCase();
  if (!clean) return true;
  return JUNK_TITLES.has(clean);
}

export function cleanPlatformTitle(title, platform = "web") {
  const decoded = decodeHtmlEntities(title);
  if (!decoded) return "";
  let cleaned = decoded;
  if (platform === "youtube") {
    cleaned = cleaned.replace(/\s*-\s*YouTube$/i, "").trim();
  } else if (platform === "tiktok") {
    cleaned = cleaned.replace(/\s*\|\s*TikTok$/i, "").replace(/\s*on\s*TikTok$/i, "").trim();
  } else if (platform === "facebook") {
    cleaned = cleaned.replace(/\s*\|\s*Facebook$/i, "").trim();
  }
  return isJunkTitle(cleaned) ? "" : cleaned;
}

function extractMetaContent(html, key) {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(`<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']*)["'][^>]*>`, "i"),
    new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+(?:property|name)=["']${escaped}["'][^>]*>`, "i"),
  ];
  for (const re of patterns) {
    const match = html.match(re);
    if (match && match[1]) {
      return decodeHtmlEntities(match[1]);
    }
  }
  return "";
}

/**
 * Parse Open Graph, Twitter Card, and standard HTML meta tags.
 * @param {string} html
 * @param {string} [platform="web"]
 * @returns {{ title: string, description: string, thumbnail: string, canonicalUrl: string }}
 */
export function parseHtmlMetadata(html, platform = "web") {
  if (!html) {
    return { title: "", description: "", thumbnail: "", canonicalUrl: "" };
  }

  const rawTitle =
    extractMetaContent(html, "og:title") ||
    extractMetaContent(html, "twitter:title") ||
    (html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] ?? "");

  const description =
    extractMetaContent(html, "og:description") ||
    extractMetaContent(html, "twitter:description") ||
    extractMetaContent(html, "description");

  const thumbnail =
    extractMetaContent(html, "og:image") ||
    extractMetaContent(html, "twitter:image");

  const canonicalUrl = extractMetaContent(html, "og:url") || "";
  const title = cleanPlatformTitle(rawTitle, platform);

  return {
    title,
    description: decodeHtmlEntities(description),
    thumbnail: decodeHtmlEntities(thumbnail),
    canonicalUrl: decodeHtmlEntities(canonicalUrl),
  };
}
