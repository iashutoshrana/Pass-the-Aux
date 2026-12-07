// Entry point: sets things up and starts the server.
const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]); // helps with DNS problems on some ISPs

const { PORT, CLIENT_ORIGINS } = require("./config");

const express = require("express");
const http = require("http");
const cors = require("cors");
const mongoose = require("mongoose");
const { Server } = require("socket.io");

const {
  connectDB,
  loadRooms,
  saveAllRooms,
  startCleanup,
} = require("./roomStore");
const { initSpotify } = require("./services/spotify");
const { ipFromHeaders } = require("./limits");
const searchRoutes = require("./routes/search");
const registerSockets = require("./sockets");

// ---- tell the owner about missing settings (never prints the values) ----
const REQUIRED_ENV = [
  "MONGODB_URI",
  "SPOTIFY_CLIENT_ID",
  "SPOTIFY_CLIENT_SECRET",
  "YOUTUBE_API_KEY",
];
const missing = REQUIRED_ENV.filter((name) => !process.env[name]);
if (missing.length) {
  console.error(`Missing environment variables: ${missing.join(", ")}`);
}
if (CLIENT_ORIGINS === "*") {
  console.warn(
    "CLIENT_URL is not set: any website can use this server. Set it to your site's address before going live."
  );
}

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1); // needed behind Render/Railway/Nginx

// basic security headers (this server sends data only, never web pages)
app.use((req, res, next) => {
  res.set({
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
  });
  next();
});

app.use(cors({ origin: CLIENT_ORIGINS }));

// used by the hosting service and uptime monitors to check the server is alive
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    database: mongoose.connection.readyState === 1 ? "connected" : "not connected",
  });
});

// Only while checking the visitor-address settings after deploying:
// set DEBUG_IP=true, open /debug/ip, then remove the setting again.
if (process.env.DEBUG_IP === "true") {
  console.warn("DEBUG_IP is on: /debug/ip is public. Turn it off after checking.");
  app.get("/debug/ip", (req, res) => {
    res.json({
      detected: ipFromHeaders(req.headers, req.socket.remoteAddress),
      forwardedFor: req.headers["x-forwarded-for"] || null,
      directAddress: req.socket.remoteAddress,
    });
  });
}

app.use("/search", searchRoutes);

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: CLIENT_ORIGINS, methods: ["GET", "POST"] },
  transports: ["websocket", "polling"],
  maxHttpBufferSize: 1e4, // our messages are tiny: refuse anything over 10 KB
});

registerSockets(io);

// start-up work
connectDB().then(loadRooms);
startCleanup();
initSpotify();

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

// ---- stop cleanly when the host restarts or redeploys the server ----
let stopping = false;
async function shutdown(signal) {
  if (stopping) return;
  stopping = true;
  console.log(`${signal} received: shutting down...`);

  const force = setTimeout(() => {
    console.error("Shutdown took too long, forcing exit");
    process.exit(1);
  }, 10000);
  force.unref();

  try {
    // save every party first, but never wait more than 5 seconds for the database
    await Promise.race([saveAllRooms(), new Promise((r) => setTimeout(r, 5000))]);
    io.close(); // disconnects everyone: their browsers reconnect by themselves
    await mongoose.disconnect();
  } catch (err) {
    console.error("Shutdown error ❌", err.message);
  }
  console.log("Bye");
  process.exit(0);
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

// last-resort logging so a stray error is never silent
process.on("unhandledRejection", (reason) =>
  console.error("Unhandled promise rejection ❌", reason && reason.message ? reason.message : reason)
);
process.on("uncaughtException", (err) => {
  console.error("Uncaught error ❌", err);
  process.exit(1); // the host restarts the server
});
