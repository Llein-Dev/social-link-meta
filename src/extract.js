import { classifyLink } from "./classify.js";
import { getEmbedUrl } from "./embed.js";
import { cleanPlatformTitle, decodeHtmlEntities, parseHtmlMetadata } from "./html.js";

const DEFAULT_CHROME_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36";
const DEFAULT_FB_UA =
  "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)";

async function fetchJsonSafe(fetchImpl, url, timeoutMs) {
  try {
    const res = await fetchImpl(url, {
      headers: { "User-Agent": DEFAULT_CHROME_UA, Accept: "application/json" },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function fetchHtmlSafe(fetchImpl, url, userAgent, timeoutMs) {
  try {
    const res = await fetchImpl(url, {
      headers: {
        "User-Agent": userAgent,
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    const html = await res.text();
    return { html, finalUrl: res.url || url };
  } catch {
    return null;
  }
}

function buildFallbackTitle(info) {
  switch (info.contentType) {
    case "youtube_channel":
      return info.handle ? `YouTube Channel ${info.handle}` : "YouTube Channel";
    case "tiktok_profile":
      return info.handle ? `TikTok Profile ${info.handle}` : "TikTok Profile";
    case "tiktok_photo":
      return info.handle ? `TikTok Photos by ${info.handle}` : "TikTok Photos";
    case "tiktok_video":
      return info.handle ? `TikTok Video by ${info.handle}` : "TikTok Video";
    case "facebook_reel":
      return "Facebook Video";
    case "facebook_post":
      return "Facebook Post";
    default:
      return "";
  }
}

/**
 * Extract rich metadata (title, description, author, thumbnail, canonicalUrl, embedUrl, etc.)
 * from YouTube, Facebook, TikTok, and generic web URLs with zero external dependencies.
 * @param {string} rawUrl
 * @param {{ fetchImpl?: typeof fetch, timeoutMs?: number }} [options]
 */
export async function extractLinkMetadata(rawUrl, options = {}) {
  const { fetchImpl = fetch, timeoutMs = 5000 } = options;
  const info = classifyLink(rawUrl);

  const result = {
    url: String(rawUrl || "").trim(),
    canonicalUrl: info.cleanUrl,
    platform: info.platform,
    contentType: info.contentType,
    title: "",
    description: "",
    author: "",
    handle: info.handle,
    thumbnail: "",
    embedUrl: getEmbedUrl(info.cleanUrl),
    suggestedKeywords: [...info.suggestedKeywords],
  };

  if (!info.cleanUrl) {
    return result;
  }

  // 1. YouTube Video / Shorts via official oEmbed
  if (info.contentType === "youtube_video") {
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(info.cleanUrl)}&format=json`;
    const data = await fetchJsonSafe(fetchImpl, oembedUrl, timeoutMs);
    if (data && data.title) {
      result.title = cleanPlatformTitle(data.title, "youtube");
      result.author = decodeHtmlEntities(data.author_name || "");
      result.thumbnail = decodeHtmlEntities(data.thumbnail_url || "");
      return result;
    }
  }

  // 2. TikTok Video & Photo Carousel via official oEmbed (avoids anti-bot walls)
  if (info.contentType === "tiktok_video" || info.contentType === "tiktok_photo") {
    const candidates = [info.cleanUrl];
    if (info.contentType === "tiktok_photo" && info.handle && info.mediaId) {
      candidates.push(`https://www.tiktok.com/${info.handle}/video/${info.mediaId}`);
    }

    for (const candidateUrl of candidates) {
      const oembedUrl = `https://www.tiktok.com/oembed?url=${encodeURIComponent(candidateUrl)}`;
      const data = await fetchJsonSafe(fetchImpl, oembedUrl, timeoutMs);
      if (data && (data.title || data.author_name)) {
        result.title = cleanPlatformTitle(data.title || "", "tiktok") || buildFallbackTitle(info);
        result.author = decodeHtmlEntities(data.author_name || "");
        result.thumbnail = decodeHtmlEntities(data.thumbnail_url || "");
        return result;
      }
    }
  }

  // 3. Facebook Reel & Post (crawler UA gets Open Graph tags without login wall)
  if (info.platform === "facebook") {
    const fetched =
      (await fetchHtmlSafe(fetchImpl, info.cleanUrl, DEFAULT_FB_UA, timeoutMs)) ||
      (await fetchHtmlSafe(fetchImpl, info.cleanUrl, DEFAULT_CHROME_UA, timeoutMs));
    if (fetched?.html) {
      const meta = parseHtmlMetadata(fetched.html, "facebook");
      result.canonicalUrl = meta.canonicalUrl || fetched.finalUrl || info.cleanUrl;
      result.embedUrl = getEmbedUrl(result.canonicalUrl) || result.embedUrl;
      result.title = meta.title;
      result.description = meta.description;
      result.thumbnail = meta.thumbnail;
    }
    if (!result.title) {
      result.title = buildFallbackTitle(info);
    }
    return result;
  }

  // 4. YouTube Channel, TikTok Profile, fallbacks & Generic Web via HTML OG/title
  const fetched = await fetchHtmlSafe(fetchImpl, info.cleanUrl, DEFAULT_CHROME_UA, timeoutMs);
  if (fetched?.html) {
    const meta = parseHtmlMetadata(fetched.html, info.platform);
    result.canonicalUrl = meta.canonicalUrl || fetched.finalUrl || info.cleanUrl;
    result.embedUrl = getEmbedUrl(result.canonicalUrl) || result.embedUrl;
    result.title = meta.title;
    result.description = meta.description;
    result.thumbnail = meta.thumbnail;
  }

  if (!result.title) {
    result.title = buildFallbackTitle(info);
  }

  return result;
}
