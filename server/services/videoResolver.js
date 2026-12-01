// Finds the YouTube video for a Spotify song, spending as little YouTube quota
// as possible:  memory  ->  MongoDB (permanent)  ->  YouTube search (costs quota)
const youtube = require("./youtube");
const songCache = require("../songCache");

const MISS_MS = 60 * 60 * 1000; // don't search again for a song YouTube couldn't find
const QUOTA_BLOCK_MS = 10 * 60 * 1000; // after "quota used up", stop trying for a while

const memory = new Map(); // spotifyId -> videoId (fastest)
const misses = new Map(); // spotifyId -> when the search found nothing
let quotaBlockedUntil = 0;

function quotaError() {
  const err = new Error("YouTube quota used up");
  err.isQuota = true;
  return err;
}

async function resolveVideoId(spotifyId, track) {
  if (memory.has(spotifyId)) return memory.get(spotifyId);

  const stored = await songCache.get(spotifyId);
  if (stored) {
    memory.set(spotifyId, stored);
    return stored;
  }

  // from here on we would spend quota
  if (Date.now() < quotaBlockedUntil) throw quotaError();
  const missedAt = misses.get(spotifyId);
  if (missedAt && Date.now() - missedAt < MISS_MS) return null;

  try {
    const videoId = await youtube.findVideoId(`${track.title} ${track.artist}`);
    if (!videoId) {
      misses.set(spotifyId, Date.now());
      return null;
    }
    if (memory.size > 5000) memory.clear();
    memory.set(spotifyId, videoId);
    songCache.save(spotifyId, videoId, track); // remember it for good
    return videoId;
  } catch (err) {
    const reason = err.response?.data?.error?.errors?.[0]?.reason;
    if (reason === "quotaExceeded" || reason === "dailyLimitExceeded") {
      quotaBlockedUntil = Date.now() + QUOTA_BLOCK_MS;
      err.isQuota = true;
    }
    throw err;
  }
}

module.exports = { resolveVideoId };
