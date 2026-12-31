import test from "node:test";
import assert from "node:assert/strict";
import {
  classifyLink,
  stripTrackingParams,
  extractLinkMetadata,
  getEmbedUrl,
  decodeHtmlEntities,
  parseHtmlMetadata,
} from "../src/index.js";

test("decodeHtmlEntities decodes named, decimal, and hex entities", () => {
  assert.equal(decodeHtmlEntities("A &amp; B &#x1F525; &#39;ok&#39; &mdash; end"), "A & B 🔥 'ok' — end");
  assert.equal(decodeHtmlEntities(""), "");
});

test("stripTrackingParams removes share & UTM params while keeping real params", () => {
  const cleaned = stripTrackingParams(
    "https://www.youtube.com/watch?v=PShpSfj1nhE&si=abc123&utm_source=share"
  );
  assert.equal(cleaned, "https://www.youtube.com/watch?v=PShpSfj1nhE");
});

test("classifyLink identifies all 7 social URL types accurately", () => {
  const ytVideo = classifyLink("https://www.youtube.com/watch?v=PShpSfj1nhE");
  assert.equal(ytVideo.platform, "youtube");
  assert.equal(ytVideo.contentType, "youtube_video");
  assert.equal(ytVideo.mediaId, "PShpSfj1nhE");

  const ytShorts = classifyLink("https://www.youtube.com/shorts/PShpSfj1nhE");
  assert.equal(ytShorts.contentType, "youtube_video");
  assert.equal(ytShorts.mediaId, "PShpSfj1nhE");

  const ytChannel = classifyLink("https://www.youtube.com/@lebaoofficial");
  assert.equal(ytChannel.platform, "youtube");
  assert.equal(ytChannel.contentType, "youtube_channel");
  assert.equal(ytChannel.handle, "@lebaoofficial");

  const fbReel = classifyLink("https://www.facebook.com/share/r/1ESHMNEZfo/");
  assert.equal(fbReel.platform, "facebook");
  assert.equal(fbReel.contentType, "facebook_reel");

  const fbPost = classifyLink("https://www.facebook.com/share/p/1EPqryLd9g/");
  assert.equal(fbPost.platform, "facebook");
  assert.equal(fbPost.contentType, "facebook_post");

  const ttVideo = classifyLink(
    "https://www.tiktok.com/@lebong95/video/7723472979958582536?is_from_webapp=1&sender_device=pc"
  );
  assert.equal(ttVideo.platform, "tiktok");
  assert.equal(ttVideo.contentType, "tiktok_video");
  assert.equal(ttVideo.handle, "@lebong95");
  assert.equal(ttVideo.mediaId, "7723472979958582536");
  assert.equal(ttVideo.cleanUrl.includes("is_from_webapp"), false);

  const ttProfile = classifyLink(
    "https://www.tiktok.com/@lebong95?is_from_webapp=1&sender_device=pc"
  );
  assert.equal(ttProfile.platform, "tiktok");
  assert.equal(ttProfile.contentType, "tiktok_profile");
  assert.equal(ttProfile.handle, "@lebong95");

  const ttPhoto = classifyLink(
    "https://www.tiktok.com/@reviewkhachsandep/photo/7724633346638105864?is_from_webapp=1&sender_device=pc"
  );
  assert.equal(ttPhoto.platform, "tiktok");
  assert.equal(ttPhoto.contentType, "tiktok_photo");
  assert.equal(ttPhoto.handle, "@reviewkhachsandep");
  assert.equal(ttPhoto.mediaId, "7724633346638105864");
});

test("getEmbedUrl handles YouTube shorts, Facebook post vs reel, and TikTok photo", () => {
  assert.equal(
    getEmbedUrl("https://www.youtube.com/shorts/PShpSfj1nhE"),
    "https://www.youtube.com/embed/PShpSfj1nhE"
  );
  assert.match(
    getEmbedUrl("https://www.facebook.com/share/p/1EPqryLd9g/"),
    /plugins\/post\.php/
  );
  assert.match(
    getEmbedUrl("https://www.facebook.com/share/r/1ESHMNEZfo/"),
    /plugins\/video\.php/
  );
  assert.equal(getEmbedUrl("https://www.facebook.com/somepage"), null);
  assert.equal(
    getEmbedUrl("https://www.tiktok.com/@reviewkhachsandep/photo/7724633346638105864"),
    "https://www.tiktok.com/embed/v2/7724633346638105864"
  );
});

test("parseHtmlMetadata strips platform suffixes and filters junk titles", () => {
  const yt = parseHtmlMetadata("<title>My Video - YouTube</title>", "youtube");
  assert.equal(yt.title, "My Video");

  const ttJunk = parseHtmlMetadata("<title>TikTok - Make Your Day</title>", "tiktok");
  assert.equal(ttJunk.title, "");

  const fbOg = parseHtmlMetadata(
    '<meta property="og:title" content="Post Title | Facebook" /><meta property="og:description" content="Hello &amp; world" />',
    "facebook"
  );
  assert.equal(fbOg.title, "Post Title");
  assert.equal(fbOg.description, "Hello & world");
});

test("extractLinkMetadata extracts YouTube oEmbed, TikTok photo fallback, Facebook OG, and offline fallback", async () => {
  const ytMeta = await extractLinkMetadata("https://www.youtube.com/watch?v=PShpSfj1nhE", {
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({
        title: "Demo Video",
        author_name: "Lê Bảo Official",
        thumbnail_url: "https://i.ytimg.com/vi/PShpSfj1nhE/hqdefault.jpg",
      }),
    }),
  });
  assert.equal(ytMeta.title, "Demo Video");
  assert.equal(ytMeta.author, "Lê Bảo Official");
  assert.equal(ytMeta.embedUrl, "https://www.youtube.com/embed/PShpSfj1nhE");

  const ttCalls = [];
  const ttMeta = await extractLinkMetadata(
    "https://www.tiktok.com/@reviewkhachsandep/photo/7724633346638105864",
    {
      fetchImpl: async (url) => {
        ttCalls.push(url);
        if (url.includes("%2Fphoto%2F")) return { ok: false };
        return {
          ok: true,
          json: async () => ({
            title: "Hotel Review",
            author_name: "Review Khách Sạn Đẹp",
            thumbnail_url: "https://p16.tiktokcdn.com/thumb.jpg",
          }),
        };
      },
    }
  );
  assert.equal(ttCalls.length, 2);
  assert.equal(ttMeta.title, "Hotel Review");
  assert.equal(ttMeta.author, "Review Khách Sạn Đẹp");

  const offlineMeta = await extractLinkMetadata("https://www.facebook.com/share/p/1EPqryLd9g/", {
    fetchImpl: async () => {
      throw new Error("network down");
    },
  });
  assert.equal(offlineMeta.title, "Facebook Post");
  assert.equal(offlineMeta.contentType, "facebook_post");
});
