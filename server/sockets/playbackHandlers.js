// next-song (host Skip), song-ended (player finished), and host playback controls
const { rooms } = require("../roomStore");
const { advance, afterRoomChange, withPosition } = require("../roomLogic");

module.exports = function playbackHandlers(io, socket) {
  // host pressed Skip
  socket.on("next-song", async (roomId) => {
    const room = rooms[roomId];
    if (!room || !room.currentSong) return;
    if (socket.id !== room.hostId) return; // only the host may skip
    await advance(io, roomId);
  });

  // a guest votes to skip. The client sends the id of the song it is looking
  // at, so a late vote for the previous song can't count against the next one.
  socket.on("vote-skip", async ({ roomId, videoId } = {}) => {
    const room = rooms[roomId];
    if (!room || !room.currentSong || !socket.rooms.has(roomId)) return;
    if (room.currentSong.videoId !== videoId) return;

    if (!room.skipVoters) room.skipVoters = [];
    if (!room.skipVoters.includes(socket.id)) room.skipVoters.push(socket.id);
    await afterRoomChange(io, roomId);
  });

  // a player reached the end (or failed to load). Any member can report it,
  // but only the first report for the current song counts.
  socket.on("song-ended", async ({ roomId, videoId } = {}) => {
    const room = rooms[roomId];
    if (!room || !socket.rooms.has(roomId)) return;
    if (!room.currentSong || room.currentSong.videoId !== videoId) return;
    await advance(io, roomId);
  });

  // ---- host-only playback controls ----
  // ---- playback controls (anyone in the room) ----
  const hostRoom = (roomId) => {
    const room = rooms[roomId];
    if (!room || !room.currentSong) return null;
    if (!socket.rooms.has(roomId)) return null; // must be in the room
    return room;
  };
  const broadcast = (roomId, room) =>
    io.to(roomId).emit("play-song", withPosition(room));

  socket.on("pause-song", (roomId) => {
    const room = hostRoom(roomId);
    if (!room || room.paused) return;
    room.pausedPosition = Math.max(0, (Date.now() - room.startedAt) / 1000);
    room.paused = true;
    room.lastActivity = Date.now();
    broadcast(roomId, room);
  });

  socket.on("resume-song", (roomId) => {
    const room = hostRoom(roomId);
    if (!room || !room.paused) return;
    room.startedAt = Date.now() - (room.pausedPosition || 0) * 1000;
    room.paused = false;
    room.lastActivity = Date.now();
    broadcast(roomId, room);
  });

  socket.on("seek-song", ({ roomId, seconds } = {}) => {
    const room = hostRoom(roomId);
    const t = Number(seconds);
    if (!room || !Number.isFinite(t) || t < 0 || t > 60 * 60 * 12) return;
    if (room.paused) room.pausedPosition = t;
    else room.startedAt = Date.now() - t * 1000;
    room.lastActivity = Date.now();
    broadcast(roomId, room);
  });
};
