// "Now Playing in <room>" row with the HOST badge, Skip and Leave buttons.
export default function RoomHeader({
  roomCode,
  isHost,
  onSkip,
  onLeave,
  canVoteSkip,
  skipVotes,
  skipNeeded,
  hasVotedSkip,
  onVoteSkip,
  participants,
}) {
  return (
    <div className="room-header">
      <h2 className="room-title">
        <span>
          Now Playing in <span className="room-code">{roomCode}</span>
        </span>
        <span className="room-badges">
          {isHost && <span className="badge-host">HOST</span>}
          <span className="badge-live">
            <span className="live-dot" />
            {participants} {participants === 1 ? "person" : "people"} here
          </span>
        </span>
      </h2>

      <div className="room-actions">
        {/* Only host sees Skip (server also checks) */}
        {isHost && (
          <button className="pill-btn pill-primary" onClick={onSkip}>
            ⏭ Skip
          </button>
        )}
        {/* Host sees how many guests want to skip */}
        {isHost && canVoteSkip && skipVotes > 0 && (
          <span className="skip-count">
            {skipVotes}/{skipNeeded} want to skip
          </span>
        )}

        {/* Guests vote to skip; a majority skips the song */}
        {!isHost && canVoteSkip && (
          <button
            className="pill-btn pill-primary"
            onClick={onVoteSkip}
            disabled={hasVotedSkip}
          >
            {hasVotedSkip ? "Voted to skip" : "Vote to skip"} ({skipVotes}/
            {skipNeeded})
          </button>
        )}

        <button
          className="pill-btn pill-ghost"
          onClick={onLeave}
          title="Leave this party"
        >
          Leave
        </button>
      </div>
    </div>
  );
}
