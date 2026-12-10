// Shown before the first tap: browsers block autoplay with sound until the
// user interacts with the page.
export default function JoinOverlay({ song, onStart }) {
  return (
    <div className="join-overlay">
      <img src={song.thumbnail} alt="" className="join-thumb" />
      <p className="join-title">{song.title}</p>
      <button onClick={onStart} className="btn-primary join-btn">
        ▶ Join the Party
      </button>
    </div>
  );
}
