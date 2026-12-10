// Shown when the last song has finished.
export default function PartyEnded({ onExit }) {
  const focusSearch = () => {
    const el = document.querySelector(".search-container .input-glow");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.focus();
    }
  };

  return (
    <>
      <div className="ended-emoji">🎉</div>
      <h2 className="ended-title">Party ends here</h2>
      <p className="ended-text">
        That was the last song. Thanks for the vibes!
      </p>
      <button className="btn-primary ended-add" onClick={focusSearch}>
        🎵 Add more songs
      </button>
      <button className="btn-exit" onClick={onExit}>
        Exit party
      </button>
    </>
  );
}
