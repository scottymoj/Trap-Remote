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

export function createRemote({ key, onStatus = () => {}, onState = () => {} }) {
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
      raw(packet(0x82, [0, 1, ...str(topic + "/status"), 0]));
      clearInterval(pingTimer);
      pingTimer = setInterval(() => raw(packet(0xc0, [])), 20000);
      // Send what was tapped while connecting, but never stale key presses: a burst of old
      // presses arriving at once would move the TV on its own after you stopped.
      const now = Date.now();
      const q = queue.filter((item) => now - item.at < (item.key ? 1500 : 5000));
      queue = [];
      q.forEach((item) => raw(item.bytes));
    } else if (kind === 3) {
      // PUBLISH (status)
      const tlen = (body[0] << 8) | body[1];
      let off = 2 + tlen;
      if ((type >> 1) & 3) off += 2;
      try {
        onStatus(JSON.parse(dec.decode(body.slice(off))));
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

  async function send(cmd) {
    await ready;
    const p = JSON.stringify({ ...cmd, ts: Date.now(), n: randomHex(8) });
    const sig = hex(await crypto.subtle.sign("HMAC", hmacKey, enc.encode(p)));
    const bytes = packet(0x30, [...str(topic), ...enc.encode(JSON.stringify({ p, s: sig }))]);
    if (connected) raw(bytes);
    else {
      const key = cmd.c === "key" || cmd.c === "big";
      if (key) queue = queue.filter((item) => !item.key);   // keep at most one pending key press
      queue.push({ bytes, at: Date.now(), key });
      if (queue.length > 10) queue.shift();
      connect();
    }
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
    if (ws && ws.readyState === 1 && Date.now() - lastRx > 45000) {
      connected = false;
      ws.close();
    } else if (!ws || ws.readyState > 1) {
      connect();
    }
  }

  return { connect, send, close, isConnected, wake };
}
