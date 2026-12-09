// One row in the "Up Next" list.
export default function SongCard({ song, isPlaying, hasVoted, onVote }) {
  return (
    <div className={`song-card ${isPlaying ? "song-card-playing" : ""}`}>
      <div className="thumb-wrap">
        <img src={song.thumbnail} alt="" className="thumbnail" />
        {isPlaying && <div className="thumb-playing">▶</div>}
      </div>

      <div className="song-info">
        <p className="song-title">{song.title}</p>
        <div className="song-meta">
          <span className="song-votes">🔥 {song.votes}</span>
          <button className="vote-btn" onClick={onVote} disabled={hasVoted}>
            {hasVoted ? "✓ Voted" : "VOTE"}
          </button>
        </div>
      </div>
    </div>
  );
}
