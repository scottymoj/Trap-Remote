// Trap Remote: relay + signing. Talks MQTT over a secure WebSocket to a free public broker.
// Every command is HMAC-signed with the private key from your pairing link, so only you can drive the TVs.

const enc = new TextEncoder();
const dec = new TextDecoder();

export const BROKERS = [
  "wss://broker.emqx.io:8084/mqtt",
  "wss://broker.hivemq.com:8884/mqtt",
];

function hex(buf) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function randomHex(bytes) {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return hex(a);
}

export async function topicFor(key) {
  const digest = await crypto.subtle.digest("SHA-256", enc.encode("topic|" + key));
  return "trapremote/" + hex(digest).slice(0, 40);
}

// ---- MQTT 3.1.1 packets (just what a remote needs: connect, publish, subscribe, ping) ----

function str(s) {
  const b = enc.encode(s);
  return [b.length >> 8, b.length & 255, ...b];
}

function packet(type, body) {
  const len = [];
  let n = body.length;
  do {
    let d = n % 128;
    n = Math.floor(n / 128);
    if (n > 0) d |= 0x80;
    len.push(d);
  } while (n > 0);
  return new Uint8Array([type, ...len, ...body]);
}

const PING_MS = 10000;        // ping the broker every 10 s...
const SILENCE_MS = 15000;     // ...and treat 15 s with nothing back as a dead connection
const ACK_MS = 2000;          // the TV acks every command; no ack in 2 s means resend once (same ID)

export function createRemote({ key, onStatus = () => {}, onState = () => {}, onFail = () => {} }) {
  let ws = null;
  let connected = false;
  let brokerIndex = 0;
  let pingTimer = null;
  let retryTimer = null;
  let buffer = new Uint8Array(0);
  let queue = [];
  let topic = null;
  let hmacKey = null;
  let stopped = false;
  let lastRx = 0;
  const pending = new Map();   // command ID -> { bytes, timer, resent }

  const ready = (async () => {
    topic = await topicFor(key);
    hmacKey = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  })();

  function setState(s) {
    onState(s);
  }

  function raw(bytes) {
    if (ws && ws.readyState === 1) ws.send(bytes);
  }

  function handle(type, body) {
    const kind = type >> 4;
    if (kind === 2) {
      // CONNACK
      if (body[1] !== 0) return ws.close();
      connected = true;
      setState("online");
      raw(packet(0x82, [0, 1, ...str(topic + "/status"), 0, ...str(topic + "/ack"), 0]));
      clearInterval(pingTimer);
      lastRx = Date.now();
      pingTimer = setInterval(() => {
        // A socket can look open while nothing gets through (phone asleep, Wi-Fi to cellular). Drop it fast.
        if (Date.now() - lastRx > SILENCE_MS) return restart();
        raw(packet(0xc0, []));
      }, PING_MS);
      // Send what was tapped while connecting, but never stale key presses: a burst of old
      // presses arriving at once would move the TV on its own after you stopped.
      const now = Date.now();
      const q = queue.filter((item) => now - item.at < (item.key ? 1500 : 5000));
      queue = [];
      q.forEach((item) => raw(item.bytes));
    } else if (kind === 3) {
      // PUBLISH: the TV's status (retained, refreshed every 30 s) or an ack for a command
      const tlen = (body[0] << 8) | body[1];
      const name = dec.decode(body.slice(2, 2 + tlen));
      let off = 2 + tlen;
      if ((type >> 1) & 3) off += 2;
      try {
        const msg = JSON.parse(dec.decode(body.slice(off)));
        if (name.endsWith("/ack")) {
          const p = pending.get(msg.n);
          if (p) { clearTimeout(p.timer); pending.delete(msg.n); }
        } else {
          onStatus(msg, Date.now());
        }
      } catch (e) {}
    }
  }

  function onData(chunk) {
    lastRx = Date.now();
    const merged = new Uint8Array(buffer.length + chunk.length);
    merged.set(buffer);
    merged.set(chunk, buffer.length);
    buffer = merged;
    while (buffer.length >= 2) {
      let mult = 1, len = 0, i = 1, d;
      do {
        if (i >= buffer.length) return;
        d = buffer[i++];
        len += (d & 0x7f) * mult;
        mult *= 128;
      } while (d & 0x80);
      if (buffer.length < i + len) return;
      handle(buffer[0], buffer.slice(i, i + len));
      buffer = buffer.slice(i + len);
    }
  }

  async function connect() {
    if (stopped) return;
    await ready;
    if (ws && (ws.readyState === 0 || ws.readyState === 1)) return;
    clearTimeout(retryTimer);
    setState("connecting");
    const url = BROKERS[brokerIndex % BROKERS.length];
    buffer = new Uint8Array(0);
    const sock = new WebSocket(url, ["mqtt"]);
    sock.binaryType = "arraybuffer";
    ws = sock;
    const giveUp = setTimeout(() => sock.readyState !== 1 && sock.close(), 5000);
    sock.onopen = () => {
      clearTimeout(giveUp);
      const id = "trap-remote-" + randomHex(6);
      sock.send(packet(0x10, [...str("MQTT"), 4, 0x02, 0, 30, ...str(id)]));
    };
    sock.onmessage = (e) => onData(new Uint8Array(e.data));
    sock.onclose = () => {
      clearTimeout(giveUp);
      if (ws !== sock) return;
      connected = false;
      clearInterval(pingTimer);
      setState("offline");
      brokerIndex++; // try the other broker next time
      if (!stopped) retryTimer = setTimeout(connect, 1500);
    };
    sock.onerror = () => sock.close();
  }

  function restart() {
    if (!ws) return connect();
    connected = false;
    const old = ws;
    ws = null;
    clearInterval(pingTimer);
    setState("connecting");
    try { old.close(); } catch (e) {}
    brokerIndex++;
    connect();
  }

  function deliver(bytes, key) {
    if (connected) raw(bytes);
    else {
      if (key) queue = queue.filter((item) => !item.key);   // keep at most one pending key press
      queue.push({ bytes, at: Date.now(), key });
      if (queue.length > 10) queue.shift();
      connect();
    }
  }

  async function send(cmd) {
    await ready;
    const id = randomHex(8);
    const p = JSON.stringify({ ...cmd, ts: Date.now(), n: id });
    const sig = hex(await crypto.subtle.sign("HMAC", hmacKey, enc.encode(p)));
    const bytes = packet(0x30, [...str(topic), ...enc.encode(JSON.stringify({ p, s: sig }))]);
    const key = cmd.c === "key" || cmd.c === "big";
    deliver(bytes, key);
    // Wait for the TV's ack; resend once with the same ID (the TV runs each ID only once).
    const entry = { bytes, resent: false, timer: null };
    const check = () => {
      if (!pending.has(id)) return;
      if (!entry.resent) {
        entry.resent = true;
        if (Date.now() - lastRx > 4000) restart();   // quiet socket: probably dead, reconnect before resending
        deliver(bytes, key);
        entry.timer = setTimeout(check, ACK_MS);
      } else {
        pending.delete(id);
        onFail(cmd);
      }
    };
    entry.timer = setTimeout(check, ACK_MS);
    pending.set(id, entry);
    if (pending.size > 100) pending.delete(pending.keys().next().value);
  }

  function close() {
    stopped = true;
    clearTimeout(retryTimer);
    clearInterval(pingTimer);
    if (ws) ws.close();
  }

  function isConnected() {
    return connected;
  }

  // Call when the app comes back to the front: iOS freezes pages, leaving sockets that look open but are dead.
  function wake() {
    if (ws && ws.readyState === 1 && Date.now() - lastRx > SILENCE_MS) {
      restart();
    } else if (!ws || ws.readyState > 1) {
      connect();
    }
  }

  return { connect, send, close, isConnected, wake };
}
