const dgram = require("dgram");
const express = require("express");
const WebSocket = require("ws");
const http = require("http");
const fs = require("fs");
const path = require("path");

// Read KEY=VALUE lines from .env into process.env.
try {
  for (const line of fs.readFileSync(path.join(__dirname, ".env"), "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_]\w*)\s*=\s*(.*?)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^(["'])(.*)\1$/, "$2");
  }
} catch (e) {
  if (e.code !== "ENOENT") throw e;
}

const Z21_IP = process.env.Z21_IP || "192.168.100.111";
const Z21_PORT = Number(process.env.Z21_PORT || 21105);
const HTTP_PORT = Number(process.env.PORT || 3000);
const PULSE_MS = Number(process.env.PULSE_MS || 1000);
// Pause after each pulse: the LS100 keeps an output on for its own pulse duration (0.1 s or more)
// after the deactivate arrives, so let it drop out before the next output is driven.
const GAP_MS = Number(process.env.GAP_MS || 250);
const TURNOUTS = [1, 2, 3, 4];

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });
const udp = dgram.createSocket("udp4");

let localState = Object.fromEntries(TURNOUTS.map(n => [n, "unknown"]));
let z21State = Object.fromEntries(TURNOUTS.map(n => [n, "unknown"]));

function packet(header, data = Buffer.alloc(0)) {
  const b = Buffer.alloc(4 + data.length);
  b.writeUInt16LE(b.length, 0);
  b.writeUInt16LE(header, 2);
  data.copy(b, 4);
  return b;
}
function xPacket(xHeader, data = []) {
  const payload = Buffer.from([xHeader, ...data]);
  let xor = 0;
  for (const v of payload) xor ^= v;
  return packet(0x0040, Buffer.from([...payload, xor]));
}
function send(buf, done) {
  udp.send(buf, Z21_PORT, Z21_IP, err => {
    if (err) console.error("UDP send:", err.message);
    if (done) done();
  });
}
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
function broadcast() {
  const msg = JSON.stringify({ type: "state", localState, z21State });
  for (const c of wss.clients) if (c.readyState === WebSocket.OPEN) c.send(msg);
}
function fadrForRocoNumber(n) {
  // Roco switch number 1 maps to FAdr 0; number 2 to FAdr 1, etc.
  return n - 1;
}
function turnoutPacket(n, branch, activate) {
  const fadr = fadrForRocoNumber(n);
  // DB2 = 1 0 Q 0 A 0 0 P: A=1 activate / A=0 deactivate, P=0 output 1 / P=1 output 2.
  // Q=0 (execute immediately): the z21 keeps repeating the activate on the track until the
  // deactivate arrives, so the output stays powered for exactly as long as we hold it. With Q=1
  // it writes the activate only four times, the LS100 then runs just its own short pulse
  // (factory setting 0.1 s) and PULSE_MS has no effect - the drive only twitches.
  const db2 = 0x80 | (activate ? 0x08 : 0) | (branch ? 1 : 0);
  return xPacket(0x53, [(fadr >> 8) & 0xff, fadr & 0xff, db2]);
}

// With Q=0 the z21 allows one active output at a time and every activate must be followed by
// its deactivate (LAN spec 5.2.1), so clicks are queued and driven one after another.
const pending = [];
let current = null; // output that is powered right now: { n, branch }
let running = false;
let stopping = false;

function setTurnout(n, branch) {
  if (!TURNOUTS.includes(n)) throw new Error("Nieznany numer zwrotnicy");
  if (stopping) return;
  localState[n] = branch ? "B" : "A";
  broadcast();
  // Only the latest click per turnout counts: replace a request that is still waiting and
  // ignore one that repeats the move being driven right now (e.g. a double click).
  const waiting = pending.findIndex(job => job.n === n);
  if (waiting >= 0) pending.splice(waiting, 1);
  if (!(current && current.n === n && current.branch === branch)) pending.push({ n, branch });
  if (!running) runPending().catch(e => console.error("Switching:", e.message));
}
async function runPending() {
  running = true;
  try {
    while (pending.length && !stopping) {
      const { n, branch } = pending.shift();
      current = { n, branch };
      send(turnoutPacket(n, branch, true));
      requestInfo(n);
      await sleep(PULSE_MS);
      release();
      await sleep(GAP_MS);
    }
  } finally {
    release();
    running = false;
  }
}
function release(done) {
  const job = current;
  current = null;
  if (job) send(turnoutPacket(job.n, job.branch, false), done);
  else if (done) done();
}
function requestInfo(n) {
  const fadr = fadrForRocoNumber(n);
  send(xPacket(0x43, [(fadr >> 8) & 0xff, fadr & 0xff]));
}

udp.on("message", msg => {
  if (msg.length < 5) return;
  const header = msg.readUInt16LE(2);
  // XpressNet tunnel response: header 0x0040, X-header 0x43 = turnout info.
  if (header === 0x0040 && msg.length >= 9 && msg[4] === 0x43) {
    const fadr = (msg[5] << 8) | msg[6];
    const n = fadr + 1;
    if (TURNOUTS.includes(n)) {
      const status = msg[7] & 0x03;
      z21State[n] = status === 1 ? "A" : status === 2 ? "B" : "unknown";
      broadcast();
    }
  }
});

udp.on("listening", () => {
  const a = udp.address();
  console.log(`UDP client ${a.address}:${a.port} -> z21 ${Z21_IP}:${Z21_PORT}`);
  // Enable accessory-info broadcasts.
  const flags = Buffer.alloc(4);
  flags.writeUInt32LE(0x00000001, 0);
  send(packet(0x0050, flags));
  TURNOUTS.forEach(requestInfo);
});
udp.on("error", e => console.error("UDP:", e.message));
udp.bind(0);

app.use(express.static("public"));
app.get("/api/config", (_req, res) => res.json({ z21Ip: Z21_IP, turnouts: TURNOUTS }));
wss.on("connection", ws => {
  ws.send(JSON.stringify({ type: "state", localState, z21State }));
  ws.on("message", raw => {
    try {
      const m = JSON.parse(raw.toString());
      if (m.type === "set" && TURNOUTS.includes(Number(m.number)) &&
          (m.position === "A" || m.position === "B")) {
        setTurnout(Number(m.number), m.position === "B");
      }
    } catch (e) { console.error("WS message:", e.message); }
  });
});
server.listen(HTTP_PORT, "0.0.0.0", () => {
  console.log(`Panel: http://localhost:${HTTP_PORT}`);
  console.log(`z21: ${Z21_IP}:${Z21_PORT}`);
});
// With Q=0 the z21 keeps the output powered until the deactivate arrives, so never exit mid-pulse.
function shutdown() {
  stopping = true;
  pending.length = 0;
  release(() => process.exit(0));
}
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.once(signal, shutdown);
