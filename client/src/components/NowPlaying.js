// Title and artist under the video.
export default function NowPlaying({ song }) {
  if (!song) return null;

  return (
    <div className="now-playing">
      <div className="now-playing-title">🎵 {song.title}</div>
      <div className="now-playing-artist">{song.artist}</div>
    </div>
  );
}
