# social-link-meta

Zero-dependency URL classifier, metadata extractor (**oEmbed + Open Graph**), and iframe embed resolver for **YouTube**, **Facebook** (`/share/r/`, `/share/p/`), **TikTok** (`/video/`, `/photo/`, `/@profile`), and generic web pages.

## Features

- **Zero dependencies** — uses native `fetch`, `URL`, and `AbortSignal.timeout` (Node.js 18+).
- **Smart URL classification (`classifyLink`)**:
  - YouTube video & Shorts (`watch?v=`, `youtu.be/`, `/shorts/`)
  - YouTube channels (`/@handle`, `/channel/`, `/c/`)
  - Facebook Reels & videos (`/share/r/`, `/reel/`, `/videos/`, `/watch`, `fb.watch`)
  - Facebook posts (`/share/p/`, `/posts/`, `/photos/`, `permalink.php`, `story.php`)
  - TikTok videos (`/@user/video/<id>`), photo carousels (`/@user/photo/<id>`), and profiles (`/@user`)
- **Official oEmbed first**:
  - YouTube oEmbed for videos & Shorts (`title`, `author`, `thumbnail`).
  - TikTok oEmbed for videos & photo carousels (with automatic `/photo/` → `/video/` fallback).
  - Facebook crawler User-Agent (`facebookexternalhit/1.1`) for Open Graph tags with redirect following.
- **Junk-title filtering & HTML entity decoding** (filters `"Facebook"`, `"TikTok - Make Your Day"`, `"Log in or sign up to view"`, etc.).
- **Tracking parameter stripping** (`is_from_webapp`, `sender_device`, `fbclid`, `si`, `utm_*`).
- **Accurate `getEmbedUrl`**: distinguishes Facebook `post.php` vs `video.php`, supports YouTube `/shorts/`, and embeds TikTok `/photo/` carousels.
- **TypeScript definitions included** (`types/index.d.ts`).

## Usage

```js
import {
  classifyLink,
  extractLinkMetadata,
  getEmbedUrl,
  stripTrackingParams,
} from "social-link-meta";

const info = classifyLink(
  "https://www.tiktok.com/@reviewkhachsandep/photo/7724633346638105864?is_from_webapp=1&sender_device=pc"
);
// { platform: "tiktok", contentType: "tiktok_photo", handle: "@reviewkhachsandep", mediaId: "7724633346638105864", ... }

const meta = await extractLinkMetadata("https://www.youtube.com/watch?v=PShpSfj1nhE");
// { url, canonicalUrl, platform, contentType, title, description, author, handle, thumbnail, embedUrl, suggestedKeywords }

const embed = getEmbedUrl("https://www.facebook.com/share/p/1EPqryLd9g/");
// "https://www.facebook.com/plugins/post.php?href=..."
```

## API

- `classifyLink(rawUrl)`
- `extractLinkMetadata(rawUrl, { fetchImpl, timeoutMs })`
- `getEmbedUrl(url)`
- `stripTrackingParams(rawUrl)`
- `decodeHtmlEntities(input)`
- `parseHtmlMetadata(html, platform)`

## Testing

```bash
npm test
```

## License

MIT
