const TRACKING_PARAMS = new Set([
  "is_from_webapp",
  "sender_device",
  "sender_web_id",
  "web_id",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "fbclid",
  "si",
]);

/**
 * Strip common tracking and share query parameters from a URL.
 * @param {string} rawUrl
 * @returns {string}
 */
export function stripTrackingParams(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    for (const key of Array.from(parsed.searchParams.keys())) {
      if (TRACKING_PARAMS.has(key.toLowerCase())) {
        parsed.searchParams.delete(key);
      }
    }
    return parsed.toString();
  } catch {
    return String(rawUrl || "").trim();
  }
}

/**
 * Classify a URL into platform, contentType, handle, mediaId, cleanUrl, and suggested keywords.
 * Supports YouTube (video/shorts/channel), Facebook (reel/post/other), TikTok (video/photo/profile/other), and generic web.
 * @param {string} rawUrl
 */
export function classifyLink(rawUrl) {
  const cleanUrl = stripTrackingParams(rawUrl);
  let parsed;
  try {
    parsed = new URL(cleanUrl);
  } catch {
    return {
      platform: "web",
      contentType: "web",
      handle: "",
      mediaId: "",
      cleanUrl: String(rawUrl || "").trim(),
      suggestedKeywords: [],
    };
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\.|^m\.|^web\./, "");
  const pathname = parsed.pathname;

  // YouTube
  if (host === "youtube.com" || host === "youtu.be" || host === "youtube-nocookie.com") {
    const ytVideoMatch =
      host === "youtu.be"
        ? pathname.match(/^\/([a-zA-Z0-9_-]{11})/)
        : pathname.match(/^\/shorts\/([a-zA-Z0-9_-]{11})/) ||
          (pathname === "/watch" && parsed.searchParams.get("v")?.match(/^([a-zA-Z0-9_-]{11})$/)) ||
          pathname.match(/^\/embed\/([a-zA-Z0-9_-]{11})/);

    if (ytVideoMatch) {
      return {
        platform: "youtube",
        contentType: "youtube_video",
        handle: "",
        mediaId: ytVideoMatch[1],
        cleanUrl,
        suggestedKeywords: ["youtube", "video"],
      };
    }

    const ytChannelMatch = pathname.match(/^\/(@[^/]+|channel\/[^/]+|c\/[^/]+)/);
    if (ytChannelMatch) {
      return {
        platform: "youtube",
        contentType: "youtube_channel",
        handle: ytChannelMatch[1].startsWith("@") ? ytChannelMatch[1] : "",
        mediaId: "",
        cleanUrl,
        suggestedKeywords: ["youtube", "channel"],
      };
    }

    return {
      platform: "youtube",
      contentType: "youtube",
      handle: "",
      mediaId: "",
      cleanUrl,
      suggestedKeywords: ["youtube"],
    };
  }

  // Facebook
  if (host === "facebook.com" || host === "fb.com" || host === "fb.watch") {
    if (host === "fb.watch" || /^\/(share\/r\/|reel\/|videos\/|watch)/.test(pathname)) {
      return {
        platform: "facebook",
        contentType: "facebook_reel",
        handle: "",
        mediaId: "",
        cleanUrl,
        suggestedKeywords: ["facebook", "video"],
      };
    }

    if (
      /^\/(share\/p\/|posts\/|photos\/|story\.php|permalink\.php)/.test(pathname) ||
      pathname.includes("/posts/") ||
      pathname.includes("/photos/")
    ) {
      return {
        platform: "facebook",
        contentType: "facebook_post",
        handle: "",
        mediaId: "",
        cleanUrl,
        suggestedKeywords: ["facebook", "post"],
      };
    }

    return {
      platform: "facebook",
      contentType: "facebook",
      handle: "",
      mediaId: "",
      cleanUrl,
      suggestedKeywords: ["facebook"],
    };
  }

  // TikTok
  if (host === "tiktok.com" || host.endsWith(".tiktok.com")) {
    const ttPhotoMatch = pathname.match(/^\/@([^/]+)\/photo\/(\d+)/);
    if (ttPhotoMatch) {
      return {
        platform: "tiktok",
        contentType: "tiktok_photo",
        handle: `@${ttPhotoMatch[1]}`,
        mediaId: ttPhotoMatch[2],
        cleanUrl,
        suggestedKeywords: ["tiktok", "photo"],
      };
    }

    const ttVideoMatch = pathname.match(/^\/@([^/]+)\/video\/(\d+)/);
    if (ttVideoMatch) {
      return {
        platform: "tiktok",
        contentType: "tiktok_video",
        handle: `@${ttVideoMatch[1]}`,
        mediaId: ttVideoMatch[2],
        cleanUrl,
        suggestedKeywords: ["tiktok", "video"],
      };
    }

    const ttProfileMatch = pathname.match(/^\/@([^/]+)\/?$/);
    if (ttProfileMatch) {
      return {
        platform: "tiktok",
        contentType: "tiktok_profile",
        handle: `@${ttProfileMatch[1]}`,
        mediaId: "",
        cleanUrl,
        suggestedKeywords: ["tiktok", "profile"],
      };
    }

    return {
      platform: "tiktok",
      contentType: "tiktok",
      handle: "",
      mediaId: "",
      cleanUrl,
      suggestedKeywords: ["tiktok"],
    };
  }

  return {
    platform: "web",
    contentType: "web",
    handle: "",
    mediaId: "",
    cleanUrl,
    suggestedKeywords: [],
  };
}
