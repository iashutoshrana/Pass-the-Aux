import { useEffect, useRef, useState } from "react";
import { socket } from "./socket";

let apiPromise;
function loadYT() {
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve) => {
    if (window.YT && window.YT.Player) return resolve(window.YT);
    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    window.onYouTubeIframeAPIReady = () => resolve(window.YT);
    document.body.appendChild(tag);
  });
  return apiPromise;
}

const DRIFT_LIMIT = 3; // seconds
const BASE_W = 1280; // the player always lives at this fixed size...
const BASE_H = 720; // ...and is scaled to fit the box with CSS
const VIDEO_ZOOM = 1.6; // 1 = no zoom. Lower it if the video is cropped too much

const FILL_CSS = `
  .player-frame { position: relative; }
  .sp-holder { position: absolute; top: 0; left: 0; right: 0; bottom: 0; overflow: hidden; }
  .sp-stage { position: absolute; width: ${BASE_W}px; height: ${BASE_H}px; transform-origin: 0 0; }
  .player-frame .sp-stage iframe {
    position: static !important;
    width: ${BASE_W}px !important;
    height: ${BASE_H}px !important;
    border: 0 !important;
  }
`;

const fmt = (s) => {
  s = Math.max(0, Math.floor(s || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

// song = { videoId, position, paused, receivedAt, ... }
export default function SyncedPlayer({ song, roomId }) {
  const holderRef = useRef(null);
  const stageRef = useRef(null);
  const playerRef = useRef(null);
  const songRef = useRef(song);
  const roomRef = useRef(roomId);
  const loadedRef = useRef(song.videoId);
  const pauseTimers = useRef([]);
  roomRef.current = roomId;

  const [time, setTime] = useState({ now: 0, total: 0 });
  const [drag, setDrag] = useState(null); // seconds while dragging the bar

  // where the song should be right now
  const expected = () => {
    const s = songRef.current;
    if (s.paused) return s.position || 0;
    return (
      (s.position || 0) + (Date.now() - (s.receivedAt || Date.now())) / 1000
    );
  };

  const reportEnded = () =>
    socket.emit("song-ended", {
      roomId: roomRef.current,
      videoId: songRef.current.videoId,
    });

  // scale the fixed-size player so it exactly fills the box
  const rescale = () => {
    const el = holderRef.current;
    const st = stageRef.current;
    if (!el || !st) return;
    const w = el.clientWidth;
    const h = el.clientHeight;
    if (!w || !h) return;

    const base = Math.min(w / BASE_W, h / BASE_H);
    const isPhone = window.innerWidth <= 900;

    if (isPhone) {
      // phones: zoom in so the picture fills the box (crop falls on the right/bottom)
      st.style.transform = `scale(${base * VIDEO_ZOOM})`;
      st.style.left = "0px";
      st.style.top = "0px";
    } else {
      // laptop: no zoom, just fit and center, exactly like before
      st.style.transform = `scale(${base})`;
      st.style.left = `${(w - BASE_W * base) / 2}px`;
      st.style.top = `${(h - BASE_H * base) / 2}px`;
    }
  };

  // Hold the video paused at the exact paused position.
  const holdPaused = () => {
    const p = playerRef.current;
    if (!p || !p.pauseVideo) return;
    pauseTimers.current.forEach(clearTimeout);
    pauseTimers.current = [];

    const target = expected();
    p.pauseVideo();
    if (Math.abs((p.getCurrentTime?.() || 0) - target) > 1) {
      p.seekTo(target, true);
    }
    pauseTimers.current = [
      setTimeout(() => songRef.current.paused && p.pauseVideo(), 250),
      setTimeout(() => {
        if (!songRef.current.paused) return;
        p.pauseVideo();
        if (Math.abs((p.getCurrentTime?.() || 0) - expected()) > 1) {
          p.seekTo(expected(), true);
          p.pauseVideo();
        }
      }, 1000),
    ];
  };

  // create the player once, at the fixed size
  useEffect(() => {
    let destroyed = false;

    loadYT().then((YT) => {
      if (destroyed || !stageRef.current) return;
      const mount = document.createElement("div");
      stageRef.current.appendChild(mount);
      playerRef.current = new YT.Player(mount, {
        width: BASE_W,
        height: BASE_H,
        videoId: songRef.current.videoId,
        playerVars: {
          autoplay: 1,
          start: Math.floor(expected()),
          controls: 0,
          rel: 0,
          playsinline: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: (e) => {
            rescale();
            e.target.playVideo();
            if (songRef.current.paused) setTimeout(holdPaused, 800);
          },
          onStateChange: (e) => {
            if (e.data === 0) reportEnded(); // ended
            // the room is paused but YouTube started playing: stop it again
            if (e.data === 1 && songRef.current.paused) {
              e.target.pauseVideo();
            }
          },
          onError: () => reportEnded(),
        },
      });
    });

    // drift check every 5 seconds (never while paused)
    const interval = setInterval(() => {
      const p = playerRef.current;
      if (!p || !p.getCurrentTime || songRef.current.paused) return;
      const target = expected();
      if (Math.abs(p.getCurrentTime() - target) > DRIFT_LIMIT) {
        p.seekTo(target, true);
      }
    }, 5000);

    return () => {
      destroyed = true;
      clearInterval(interval);
      pauseTimers.current.forEach(clearTimeout);
      playerRef.current?.destroy?.();
      playerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // rescale whenever the box changes size
  useEffect(() => {
    const el = holderRef.current;
    if (!el) return;
    rescale();
    let ro;
    if (window.ResizeObserver) {
      ro = new ResizeObserver(rescale);
      ro.observe(el);
    }
    window.addEventListener("resize", rescale);
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener("resize", rescale);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // time bar numbers (while paused, show the server's paused position)
  useEffect(() => {
    const t = setInterval(() => {
      const p = playerRef.current;
      if (!p || !p.getCurrentTime) return;
      setTime({
        now: songRef.current.paused
          ? songRef.current.position || 0
          : p.getCurrentTime(),
        total: p.getDuration() || 0,
      });
    }, 500);
    return () => clearInterval(t);
  }, []);

  // the server sent a new song, or a pause / resume / seek
  useEffect(() => {
    songRef.current = song;
    const p = playerRef.current;
    if (!p || !p.loadVideoById) return;

    if (loadedRef.current !== song.videoId) {
      loadedRef.current = song.videoId;
      pauseTimers.current.forEach(clearTimeout);
      p.loadVideoById({ videoId: song.videoId, startSeconds: expected() });
    } else if (song.paused) {
      holdPaused();
    } else {
      pauseTimers.current.forEach(clearTimeout);
      p.seekTo(expected(), true);
      p.playVideo();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [song]);

  const togglePause = () =>
    socket.emit(song.paused ? "resume-song" : "pause-song", roomId);

  const sendSeek = () => {
    if (drag !== null) {
      socket.emit("seek-song", { roomId, seconds: drag });
      setDrag(null);
    }
  };

  const shown = drag !== null ? drag : time.now;

  return (
    <>
      <style>{FILL_CSS}</style>
      <div ref={holderRef} className="sp-holder">
        <div ref={stageRef} className="sp-stage" />
      </div>
      <div className="host-controls">
        <button className="hc-btn" onClick={togglePause}>
          {song.paused ? "▶" : "⏸"}
        </button>
        <span className="hc-time">{fmt(shown)}</span>
        <input
          className="hc-range"
          type="range"
          min="0"
          max={Math.max(1, Math.floor(time.total))}
          value={Math.floor(shown)}
          onChange={(e) => setDrag(Number(e.target.value))}
          onPointerUp={sendSeek}
          onKeyUp={sendSeek}
        />
        <span className="hc-time">{fmt(time.total)}</span>
      </div>
    </>
  );
}
