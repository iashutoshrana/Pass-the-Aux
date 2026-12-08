// YouTube: used for both searching and getting a song's details.
// A search costs 100 quota units (the free limit is 10,000 per day).
const axios = require("axios");
const { YOUTUBE_API_KEY, SEARCH_LIMIT } = require("../config");

const trackCache = new Map(); // videoId -> { title, artist, thumbnail }

// YouTube sends titles with codes like &amp; and &#39;, so turn them back into text
function decode(text = "") {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function toTrack(snippet) {
  return {
    title: decode(snippet.title),
    artist: decode(snippet.channelTitle).replace(/ - Topic$/, ""),
    thumbnail:
      snippet.thumbnails?.medium?.url || snippet.thumbnails?.default?.url || "",
  };
}

function remember(id, track) {
  if (trackCache.size > 5000) trackCache.clear();
  trackCache.set(id, track);
}

// search by text -> [{ spotifyId, videoId, title, artist, thumbnail }]
// (spotifyId now holds the YouTube video id, so the client needs no changes)
async function searchTracks(q) {
  const res = await axios.get("https://www.googleapis.com/youtube/v3/search", {
    params: {
      part: "snippet",
      q,
      type: "video",
      videoCategoryId: "10", // music only
      videoEmbeddable: "true", // skip videos that can't play in our player
      maxResults: SEARCH_LIMIT || 8,
      key: YOUTUBE_API_KEY,
    },
  });
  return (res.data.items || [])
    .filter((item) => item.id?.videoId)
    .map((item) => {
      const id = item.id.videoId;
      const track = toTrack(item.snippet);
      remember(id, track); // so add-song needn't ask YouTube again
      return { spotifyId: id, videoId: id, ...track };
    });
}

// trusted details for one video (never use what the client sends)
// returns null if the video doesn't exist or can't be embedded
async function getTrack(videoId) {
  if (trackCache.has(videoId)) return trackCache.get(videoId);
  const res = await axios.get("https://www.googleapis.com/youtube/v3/videos", {
    params: { part: "snippet,status", id: videoId, key: YOUTUBE_API_KEY }, // costs 1 unit
  });
  const item = res.data.items?.[0];
  if (!item || item.status?.embeddable === false) return null;
  const track = toTrack(item.snippet);
  remember(videoId, track);
  return track;
}

module.exports = { searchTracks, getTrack };
