import { createRemote } from "./remote-core.js?v=11";
import { MiniMickey, mickeySVG } from "./mickey.js?v=11";
import { APPS, BIG_TV_INPUTS, NIGHT_FROM, NIGHT_TO } from "./config.js?v=11";

const $ = (id) => document.getElementById(id);
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
};

// ---------------------------------------------------------------- theme (night 10 pm – 7 am)

function applyTheme() {
  const h = new Date().getHours();
  const forced = /[#&?]theme=(day|night)/.exec(location.hash + "&" + location.search);
  const night = forced ? forced[1] === "night"
    : NIGHT_FROM > NIGHT_TO ? h >= NIGHT_FROM || h < NIGHT_TO : h >= NIGHT_FROM && h < NIGHT_TO;
  document.documentElement.dataset.theme = night ? "night" : "day";
  document.querySelector('meta[name="theme-color"]').content = night ? "#121212" : "#ffffff";
  $("home-date").textContent = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}
applyTheme();
setInterval(applyTheme, 60000);

// ---------------------------------------------------------------- private key (from the pairing link, never in the repo)

function keyFromUrl() {
  const m = /(?:^|[#&?])k=([A-Za-z0-9_-]{20,})/.exec(location.hash + "&" + location.search);
  return m ? m[1] : null;
}
let key = keyFromUrl() || store.get("trapKey");
if (key) store.set("trapKey", key);

// ---------------------------------------------------------------- screens

let current = null;
function show(name) {
  if (name === "last") {
    const last = store.get("lastTv");
    name = last === "big" || last === "small" ? last : "home";
  }
  for (const s of document.querySelectorAll(".screen")) s.hidden = s.id !== "screen-" + name;
  current = name;
  if (name === "big" || name === "small") store.set("lastTv", name);
  window.scrollTo(0, 0);
}

let toastTimer;
function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
}

// ---------------------------------------------------------------- relay + status

let remote = null;
let tvStatus = null;
let linkState = "connecting";

let statusSeenAt = 0;   // when we last heard the TV's heartbeat (every 30 s)

function ago(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return s + "s ago";
  if (s < 3600) return Math.round(s / 60) + "m ago";
  return Math.round(s / 3600) + "h ago";
}

/** green: online, heartbeat in the last 60 s · yellow: reconnecting · red: offline */
function tvState() {
  const s = tvStatus;
  if (linkState !== "online") return { cls: "warn", text: "Reconnecting" };
  if (!s) return { cls: "warn", text: "Checking" };
  const fresh = Date.now() - statusSeenAt < 60000;
  if (s.online && fresh) return { cls: "ok", text: "Online" };
  return { cls: "bad", text: "Offline" };
}

function setDot(id, st, seen) {
  const el = $(id);
  el.className = "status " + st.cls;
  el.querySelector("b").textContent = st.text;
  el.querySelector("small").textContent = seen ? "· " + seen : "";
}

function renderStatus() {
  const s = tvStatus;
  const st = tvState();
  const seen = statusSeenAt ? "seen " + ago(Date.now() - statusSeenAt) : "";
  const tvOnline = st.cls === "ok";

  setDot("small-status", s && s.keys !== "ready" && tvOnline ? { cls: "warn", text: "Needs pairing" } : st, seen);
  $("small-pair").hidden = !(tvOnline && s.keys === "pair");
  $("small-sub").textContent = "Insignia Fire TV · " + st.text.toLowerCase();

  // Big TV commands go through the Insignia, so the Big TV is reachable when the Insignia is.
  const bigSt = tvOnline && s.bigtv !== "ready" ? { cls: "bad", text: "Not paired" } : st;
  setDot("big-status", bigSt, seen);
  $("big-sub").textContent = "Vizio · " + bigSt.text.toLowerCase();
  $("big-sub").classList.remove("warn");

  renderMickey(tvOnline ? s.mickey : null);
  renderEverywhere(tvOnline ? s.mickey : null);
  $("link-state").textContent = linkState === "online" ? "Connected" : "Reconnecting…";
}

setInterval(renderStatus, 5000);

// ---------------------------------------------------------------- Mickey

const minis = [...document.querySelectorAll("[data-mickey]")].map((el) => new MiniMickey(el, { jerseyBase: "jerseys/" }));

const LOOKS = {
  plain: "Classic sweater", christmas: "Christmas sweater", newyear: "New Year's party hat", spring: "Spring shades",
  halloween: "Pumpkin hat", thanksgiving: "Pilgrim hat", stpatricks: "St. Patrick's green", july4: "Uncle Sam hat",
  superbowl: "Super Bowl foam finger", worldcup: "World Cup scarf", marchmadness: "March Madness warm-ups",
  birthday: "Birthday party hat", summer: "Beach day", finals: "Finals week glasses", lastday: "Grad cap",
  scarf: "Giants scarf (rivalry week)", "giants+scarf": "Giants jersey + scarf", qpr: "QPR jersey", "qpr-classic": "QPR classic jersey", giants: "Giants jersey",
  "villanova-1": "Villanova #1", "villanova-15": "Villanova #15", nycfc: "NYCFC jersey", usa: "USA jersey",
  "usa-retro": "USA retro jersey", arsenal: "Arsenal jersey", knicks: "Knicks jersey", islanders: "Islanders jersey",
};
const POSES = { celebrate: "celebrating", melt: "melting", panic: "can't look", walk: "on patrol" };

// ---------------------------------------------------------------- Mickey's Closet

const CLOSET = [
  ["christmas", "Christmas sweater"], ["newyear", "Party hat"], ["spring", "Sunglasses"],
  ["qpr", "QPR"], ["qpr-classic", "QPR classic"], ["usa", "USA"], ["usa-retro", "USA retro"], ["nycfc", "NYCFC"], ["arsenal", "Arsenal"],
  ["giants", "Giants"], ["islanders", "Islanders"], ["knicks", "Knicks"], ["villanova-1", "Villanova #1"],
  ["villanova-15", "Villanova #15"],
  ["halloween", "Halloween"], ["thanksgiving", "Thanksgiving"], ["stpatricks", "St. Patrick's"], ["july4", "4th of July"],
  ["superbowl", "Super Bowl"], ["worldcup", "World Cup"], ["marchmadness", "March Madness"], ["birthday", "Birthday"],
  ["summer", "Beach day"], ["finals", "Finals week"], ["lastday", "Last day"], ["scarf", "Giants scarf"],
  ["giants+scarf", "Giants + scarf"], ["plain", "Classic sweater"],
];
let closetPending = null;

function buildCloset() {
  const grid = $("closet-grid");
  CLOSET.forEach(([id, label], i) => {
    const b = document.createElement("button");
    b.className = "btn closet-item";
    b.dataset.outfit = id;
    b.innerHTML = `<span class="closet-fig">${mickeySVG({ outfit: id, frame: "idle", id: "c" + i })}</span><span></span>`;
    b.querySelector("span:last-child").textContent = label;
    b.addEventListener("click", () => {
      closetPending = id;
      send({ c: "mickeyoutfit", outfit: id });
      markCloset(id, "picked");
      toast("Mickey's changing into " + label);
    });
    grid.appendChild(b);
  });
}

function markCloset(outfit, mode) {
  document.querySelectorAll(".closet-item").forEach((b) => b.classList.toggle("on", b.dataset.outfit === outfit && mode === "picked"));
  const text = !outfit ? "TV offline" : mode === "picked" ? "Picked by Scooter" : "Auto";
  document.querySelectorAll("[data-closet-mode]").forEach((el) => (el.textContent = text));
  document.querySelector("[data-action=closet-auto]").classList.toggle("on", mode !== "picked");
}

let thumbOutfit = null;
function renderMickey(m) {
  if (m && m.outfit) {
    if (!closetPending || closetPending === m.outfit || closetPending === "auto") { closetPending = null; markCloset(m.outfit, m.mode); }
    if (thumbOutfit !== m.outfit) {
      thumbOutfit = m.outfit;
      document.querySelectorAll("[data-closet-thumb]").forEach((el) => (el.innerHTML = mickeySVG({ outfit: m.outfit, frame: "idle", id: "t" })));
    }
  } else if (!m) markCloset(null, "auto");
  const outfit = m && m.outfit ? m.outfit : null;
  for (const mini of minis) mini.set(outfit || "plain", m && m.pose ? m.pose : "idle");
  const look = outfit ? (LOOKS[outfit] || outfit) + (POSES[m.pose] ? " · " + POSES[m.pose] : "") : "TV offline";
  document.querySelectorAll("[data-mickey-look]").forEach((el) => (el.textContent = look));
}

// "Mickey outside Trap": off / big moments / Full Mickey on the Insignia, plus "Quiet for 2 hours".
const OUTSIDE = {
  off: "Off · Mickey only shows up inside Trap",
  big: "Big moments · pops up over any app for scores, finals, fantasy, welcome home and Say it",
  full: "Full Mickey · lives in a corner over every app",
};
let evPending = null;   // what we just asked for, shown until the TV confirms it
function renderEverywhere(m) {
  const known = m && typeof m.outside === "string";
  let mode = known ? m.outside : null;
  let quiet = known && m.quietUntil > Date.now() ? m.quietUntil : 0;
  if (evPending && Date.now() - evPending.at < 8000) {
    if ("mode" in evPending) mode = evPending.mode;
    if ("quiet" in evPending) quiet = evPending.quiet;
  } else evPending = null;
  const time = (t) => new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const text = !mode ? "TV offline"
    : mode !== "off" && quiet ? "Quiet until " + time(quiet)
    : OUTSIDE[mode] || OUTSIDE.off;
  document.querySelectorAll("[data-ev-state]").forEach((el) => (el.textContent = text));
  document.querySelectorAll("[data-action=ev-mode]").forEach((b) => {
    const on = b.dataset.mode === mode;
    b.setAttribute("aria-checked", String(on));
    b.classList.toggle("on", on);
  });
  document.querySelectorAll("[data-action=ev-quiet]").forEach((b) => {
    b.textContent = quiet ? "End quiet" : "Quiet for 2 hours";
    b.classList.toggle("on", !!quiet);
    b.disabled = !mode || mode === "off";
  });
}

document.querySelectorAll("[data-mickey-say]").forEach((form) => {
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = form.querySelector("input");
    const text = input.value.trim();
    if (!text) return;
    send({ c: "mickey", say: text });
    input.value = "";
    input.blur();
    toast("Mickey's saying it on the TV");
  });
});

function startRemote() {
  remote = createRemote({
    key,
    onStatus: (s, at) => {
      tvStatus = s;
      // The retained copy we get on connecting can be old; its own timestamp says when the TV sent it.
      statusSeenAt = s.ts && Math.abs(at - s.ts) > 5000 ? Math.min(at, s.ts) : at;
      renderStatus();
    },
    onFail: (cmd) => toast(cmd.c === "key" ? "TV didn't respond" : "TV didn't get that. Try again"),
    onState: (st) => { linkState = st; renderStatus(); },
  });
  remote.connect();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") { applyTheme(); remote.wake(); }
  });
  window.addEventListener("pageshow", () => remote.wake());
  window.addEventListener("online", () => remote.wake());
}

function send(cmd) {
  if (!remote) return;
  remote.send(cmd);
  if (linkState !== "online") toast("Connecting to the relay…");
}

// ---------------------------------------------------------------- build dynamic pieces

function buildApps() {
  const box = $("apps");
  for (const a of APPS) {
    const b = document.createElement("button");
    b.className = "app btn";
    b.dataset.cmd = JSON.stringify({ c: "app", app: a.label });
    b.innerHTML = `<img src="icons/apps/${a.icon}.png" alt=""><span></span>`;
    b.querySelector("span").textContent = a.label;
    box.appendChild(b);
  }
}

function buildInputs() {
  const box = $("inputs");
  for (const i of BIG_TV_INPUTS) {
    const b = document.createElement("button");
    b.className = "btn key";
    b.innerHTML = `<strong class="serif"></strong><span></span>`;
    b.querySelector("strong").textContent = i.label;
    b.querySelector("span").textContent = i.port || i.value || "Not set";
    if (i.value) b.dataset.cmd = JSON.stringify({ c: "big", input: i.value });
    else b.disabled = true;
    box.appendChild(b);
  }
}

// ---------------------------------------------------------------- buttons: act on touch-down, repeat while held

function commandFor(el) {
  if (el.dataset.key) return { c: "key", k: el.dataset.key };
  if (el.dataset.big) return { c: "big", k: el.dataset.big };
  if (el.dataset.cmd) return JSON.parse(el.dataset.cmd);
  return null;
}

let repeatDelay, repeatTimer;
function stopRepeat() {
  clearTimeout(repeatDelay);
  clearInterval(repeatTimer);
  repeatTimer = null;
}

function press(el) {
  el.classList.add("pressed");
  setTimeout(() => el.classList.remove("pressed"), 140);
}

function activate(el) {
  if (el.disabled) return;
  if (el.dataset.go) {
    press(el);
    show(el.dataset.go);
    return;
  }
  if (el.dataset.action) return; // handled on click (forms and setup)
  const cmd = commandFor(el);
  if (!cmd) return;
  press(el);
  send(cmd);
  if (el.hasAttribute("data-repeat")) {
    stopRepeat();
    // Holding repeats after a pause; it can never run away (stops on lift, on leaving the button or
    // the page, or after 3 s at most).
    const startedAt = Date.now();
    el.addEventListener("pointerleave", stopRepeat, { once: true });
    repeatDelay = setTimeout(() => {
      repeatTimer = setInterval(() => {
        if (Date.now() - startedAt > 3000) return stopRepeat();
        press(el);
        send(cmd);
      }, 220);
    }, 500);
  }
}

// Remote keys fire on touch-down for an instant feel. Everything else (screens, apps, setup) fires when
// the finger lifts without having moved, so starting a scroll on an app icon doesn't launch it.
// Taps are detected from pointer events directly rather than "click", which iPhones deliver less reliably.
let tapEl = null, tapX = 0, tapY = 0, lastTapAt = 0, lastPointerAt = 0;

document.addEventListener("pointerdown", (e) => {
  const el = e.target.closest(".btn");
  if (!el || el.disabled) return;
  lastPointerAt = Date.now();
  if (el.dataset.key || el.dataset.big) {
    tapEl = null;
    activate(el);
  } else {
    press(el);
    tapEl = el;
    tapX = e.clientX;
    tapY = e.clientY;
  }
}, { passive: true });

document.addEventListener("pointerup", (e) => {
  stopRepeat();
  const el = tapEl;
  tapEl = null;
  if (!el) return;
  if (Math.hypot(e.clientX - tapX, e.clientY - tapY) > 14) return;   // it was a scroll, not a tap
  lastTapAt = Date.now();
  tapped(el);
});
document.addEventListener("pointercancel", () => { tapEl = null; stopRepeat(); });
window.addEventListener("blur", stopRepeat);
document.addEventListener("touchend", stopRepeat, { passive: true });
document.addEventListener("touchcancel", stopRepeat, { passive: true });
document.addEventListener("visibilitychange", stopRepeat);
window.addEventListener("pagehide", stopRepeat);

function tapped(el) {
  if (el.disabled) return;
  if (el.dataset.action) return runAction(el.dataset.action, el);
  if (el.getAttribute("type") === "submit" && el.closest("form")) return el.closest("form").requestSubmit();
  activate(el);
}

// Keyboard and accessibility activation (no pointer involved).
document.addEventListener("click", (e) => {
  const el = e.target.closest(".btn");
  if (!el) return;
  if (el.getAttribute("type") === "submit" && el.closest("form")) {
    e.preventDefault();          // forms are submitted by tapped(), or by the keyboard's Go key
    if (Date.now() - lastTapAt > 800) el.closest("form").requestSubmit();
    return;
  }
  // iPhone follows every touch with a "click": that press was already handled by the pointer events.
  if (Date.now() - lastPointerAt < 1500 || Date.now() - lastTapAt < 800) return;
  if (el.dataset.key || el.dataset.big) return activate(el);
  tapped(el);
});

function runAction(a, el) {
  if (a === "pair") {
    const k = $("pair-key").value.trim().replace(/^.*k=/, "");
    if (k.length < 20) return toast("That key looks too short");
    key = k;
    store.set("trapKey", key);
    start();
  } else if (a === "tvpin") {
    const pin = $("tv-pin").value.trim();
    if (!/^\d{4,6}$/.test(pin)) return toast("Enter the PIN from the TV");
    send({ c: "tvpin", pin });
    $("tv-pin").value = "";
    toast("Pairing…");
  } else if (a === "closet-auto") {
    closetPending = "auto";
    send({ c: "mickeyoutfit", outfit: "auto" });
    markCloset(thumbOutfit, "auto");
    toast("Mickey's back on auto");
  } else if (a === "ev-mode") {
    const mode = el.dataset.mode;
    send({ c: "mickeyeverywhere", mode });
    evPending = { mode, at: Date.now() };
    renderEverywhere(tvStatus && tvStatus.mickey);
    toast(mode === "off" ? "Mickey stays inside Trap" : mode === "big" ? "Mickey: big moments only" : "Full Mickey, everywhere");
  } else if (a === "ev-quiet") {
    const ending = el.classList.contains("on");
    send({ c: "mickeyeverywhere", quiet: ending ? 0 : 120 });
    evPending = { quiet: ending ? 0 : Date.now() + 120 * 60000, at: Date.now() };
    renderEverywhere(tvStatus && tvStatus.mickey);
    toast(ending ? "Quiet's over" : "Mickey's quiet for 2 hours");
  } else if (a === "poke-mickey") {
    send({ c: "mickey" });
    toast("Poked Mickey");
  } else if (a === "clear-message") {
    $("message-text").value = "";
    send({ c: "message", text: "" });
    toast("Message cleared");
  }
}

$("search-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const q = $("search-q").value.trim();
  if (!q) return;
  send({ c: "search", q });
  $("search-q").blur();
  toast("Searching on the TV");
});

$("message-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const text = $("message-text").value.trim();
  send({ c: "message", text });
  $("message-text").blur();
  toast(text ? "Message saved" : "Message cleared");
});

// ---------------------------------------------------------------- start

function start() {
  if (!key) {
    show("pair");
    return;
  }
  if (!remote) startRemote();
  renderStatus();
  // "tv=small" / "tv=big" in the link opens that remote directly; otherwise reopen the last TV used.
  const linked = /[#&?]tv=(big|small)/.exec(location.hash + "&" + location.search);
  const last = linked ? linked[1] : store.get("lastTv");
  show(last === "big" || last === "small" ? last : "home");
}

buildApps();
buildInputs();
buildCloset();
start();
