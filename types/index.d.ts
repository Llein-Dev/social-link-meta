export type Platform = "youtube" | "facebook" | "tiktok" | "web";

export type ContentType =
  | "youtube_video"
  | "youtube_channel"
  | "youtube"
  | "facebook_reel"
  | "facebook_post"
  | "facebook"
  | "tiktok_video"
  | "tiktok_photo"
  | "tiktok_profile"
  | "tiktok"
  | "web";

export interface LinkClassification {
  platform: Platform;
  contentType: ContentType;
  handle: string;
  mediaId: string;
  cleanUrl: string;
  suggestedKeywords: string[];
}

export interface LinkMetadata {
  url: string;
  canonicalUrl: string;
  platform: Platform;
  contentType: ContentType;
  title: string;
  description: string;
  author: string;
  handle: string;
  thumbnail: string;
  embedUrl: string | null;
  suggestedKeywords: string[];
}

export interface HtmlMetadata {
  title: string;
  description: string;
  thumbnail: string;
  canonicalUrl: string;
}

export interface ExtractOptions {
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export function decodeHtmlEntities(input: string): string;
export function parseHtmlMetadata(html: string, platform?: string): HtmlMetadata;
export function stripTrackingParams(rawUrl: string): string;
export function classifyLink(rawUrl: string): LinkClassification;
export function getEmbedUrl(url: string): string | null;
export function extractLinkMetadata(
  rawUrl: string,
  options?: ExtractOptions
): Promise<LinkMetadata>;
