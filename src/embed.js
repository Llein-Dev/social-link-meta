/**
 * Compute an iframe-ready embed URL for supported platforms.
 * Supports YouTube (watch, youtu.be, shorts, embed), Facebook (post vs reel/video),
 * TikTok (video and photo carousels), Figma, Google Drive, and Google Maps.
 * @param {string} url
 * @returns {string | null}
 */
export function getEmbedUrl(url) {
  if (!url) return null;
  const raw = String(url).trim();

  // 1. YouTube
  if (raw.includes("youtube.com") || raw.includes("youtu.be") || raw.includes("youtube-nocookie.com")) {
    const shortsMatch = raw.match(/youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/);
    if (shortsMatch && shortsMatch[1]) {
      return `https://www.youtube.com/embed/${shortsMatch[1]}`;
    }
    const ytMatch = raw.match(/^.*(youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/);
    if (ytMatch && ytMatch[2]) {
      const cleanId = ytMatch[2].trim().replace(/\//g, "");
      if (cleanId.length === 11) {
        return `https://www.youtube.com/embed/${cleanId}`;
      }
    }
    return null;
  }

  // 2. Facebook (distinguish posts vs reels/videos)
  if (raw.includes("facebook.com") || raw.includes("fb.watch") || raw.includes("fb.com")) {
    if (/\/(share\/p\/|posts\/|photos\/|story\.php|permalink\.php)/.test(raw)) {
      return `https://www.facebook.com/plugins/post.php?href=${encodeURIComponent(raw)}&show_text=true&width=500`;
    }
    if (raw.includes("fb.watch") || /\/(share\/r\/|reel\/|videos\/|watch)/.test(raw)) {
      return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(raw)}&show_text=0&width=560`;
    }
    return null;
  }

  // 3. TikTok (support both /video/ and /photo/ carousels)
  const ttMatch = raw.match(/tiktok\.com\/@[^/]+\/(?:video|photo)\/(\d+)/);
  if (ttMatch) {
    return `https://www.tiktok.com/embed/v2/${ttMatch[1]}`;
  }

  // 4. Figma
  if (raw.includes("figma.com")) {
    return `https://www.figma.com/embed?embed_host=share&url=${encodeURIComponent(raw)}`;
  }

  // 5. Google Drive
  const gdMatch = raw.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (gdMatch) {
    return `https://drive.google.com/file/d/${gdMatch[1]}/preview`;
  }

  // 6. Google Maps
  if (raw.includes("google.com/maps") || raw.includes("maps.google.com") || raw.includes("maps.app.goo.gl")) {
    return `https://maps.google.com/maps?q=${encodeURIComponent(raw)}&output=embed`;
  }

  return null;
}
