// Mickey, the trap's snowman, drawn as flat SVG. Shared by Trap Remote (live) and Trap's build, which
// renders every outfit x frame of this same drawing into the TV app.
//
//   mickeySVG({ outfit: "christmas", frame: "idle" })   -> "<svg ...>...</svg>"
//
// Frames: idle, blink, walk1, walk2, cheer1, cheer2, melt, panic.
// Outfits: plain, christmas, newyear, spring, halloween, thanksgiving, stpatricks, july4, superbowl,
// worldcup, marchmadness, birthday, summer, finals, lastday, scarf (Giants scarf), giants+scarf,
// and the jerseys: qpr, giants, villanova-1, villanova-15, nycfc, usa, usa-retro, arsenal, knicks, islanders.

export const FRAMES = ["idle", "blink", "walk1", "walk2", "cheer1", "cheer2", "melt", "panic"];
export const JERSEYS = ["qpr", "qpr-classic", "giants", "villanova-1", "villanova-15", "nycfc", "usa", "usa-retro", "arsenal", "knicks", "islanders"];
export const OUTFITS = ["plain", "christmas", "newyear", "spring", "halloween", "thanksgiving", "stpatricks", "july4",
  "superbowl", "worldcup", "marchmadness", "birthday", "summer", "finals", "lastday", "scarf", "giants+scarf", ...JERSEYS];

// Finished outfit art (Scooter's own images of Mickey already wearing the kit), used as-is from outfits/NAME.webp.
// Measured in the original image's pixels: figure top/bottom and centre, eye centres + radius, mitten centres.
const PHOTOS = {
  "arsenal": { w: 1052, h: 1494, t: 220, b: 1429, cx: 518, eyes: [[438, 534, 25], [609, 534, 25]], mitts: [[239, 1017], [798, 1016]], face: "rgb(252,252,252)" },
  "islanders": { w: 1052, h: 1494, t: 223, b: 1433, cx: 525.5, eyes: [[443, 529, 25], [611, 529, 25]], mitts: [[227, 1019], [823, 1019]], face: "rgb(253,252,252)" },
  "nycfc": { w: 1052, h: 1494, t: 222, b: 1440, cx: 523.5, eyes: [[441, 533, 26], [610, 533, 25]], mitts: [[227, 995], [821, 994]], face: "rgb(253,253,253)" },
  "qpr-classic": { w: 1052, h: 1494, t: 220, b: 1423, cx: 526, eyes: [[442, 533, 26], [610, 533, 26]], mitts: [[219, 989], [831, 990]], face: "rgb(251,251,250)" },
  "qpr": { w: 1052, h: 1494, t: 218, b: 1434, cx: 524.5, eyes: [[442, 529, 27], [609, 529, 27]], mitts: [[229, 1003], [825, 998]], face: "rgb(253,253,253)" },
  "usa-retro": { w: 1052, h: 1494, t: 227, b: 1428, cx: 520, eyes: [[440, 537, 26], [608, 538, 26]], mitts: [[231, 995], [805, 1001]], face: "rgb(253,253,252)" },
  "usa": { w: 1052, h: 1494, t: 220, b: 1416, cx: 521.5, eyes: [[439, 527, 26], [608, 527, 25]], mitts: [[234, 992], [810, 992]], face: "rgb(253,252,252)" },
};
export const PHOTO_OUTFITS = Object.keys(PHOTOS);

// Jersey photo aspect (height / width of the cut-out torso), so the shirt keeps its look when fitted.
const JERSEY_ASPECT = { arsenal: 2.15, giants: 2.11, islanders: 2.02, knicks: 2.09, nycfc: 1.9, qpr: 2.29,
  usa: 2.06, "usa-retro": 2.0, "villanova-1": 2.05, "villanova-15": 2.04 };
const SLEEVELESS = { knicks: 1, "villanova-1": 1, "villanova-15": 1 };
const LONG_SLEEVES = { islanders: 1 };

const C = {
  red: "#d7363c", redDark: "#a82329", pants: "#c22c33", white: "#ffffff", line: "#c5ccd4", lineDark: "#8a929b",
  mitt: "#8f969e", mittDark: "#6f767e", boot: "#767d85", ink: "#1c1c1c", orange: "#f28a1e", orangeDark: "#c96a0c",
  puddle: "#bfe3f6", puddleDark: "#8ec9ea", green: "#2e7d4b", greenDark: "#1f5a35", gold: "#f2c230", navy: "#1d2a57",
  blue: "#2a4fb8", sky: "#7cc0ef",
};

const SHOULDER_L = [35, 85], SHOULDER_R = [85, 85];
const ARM_LEN = 27;

// Per-frame pose: arm angles (degrees, 0 = hanging straight down, + swings the left arm outward), arm length
// scale, legs, eyes and mouth.
const POSES = {
  idle:   { al: 24, ar: -24 },
  blink:  { al: 24, ar: -24, eyes: "closed" },
  walk1:  { al: 34, ar: -14, legL: -4, legR: 0 },
  walk2:  { al: 14, ar: -34, legL: 0, legR: -4 },
  cheer1: { al: 158, ar: -158, mouth: "open", lines: 1, behind: true },
  cheer2: { al: 146, ar: -170, mouth: "open", lines: 2, behind: true },
  melt:   { al: 12, ar: -12, eyes: "droopy", mouth: "frown", melt: true },
  panic:  { al: -151, ar: 151, len: 1.4, mouth: "wobble", front: true, sweat: true },
};

const f = (n) => Math.round(n * 100) / 100;

function rotate([cx, cy], deg, [x, y]) {
  const r = (deg * Math.PI) / 180, dx = x - cx, dy = y - cy;
  return [cx + dx * Math.cos(r) - dy * Math.sin(r), cy + dx * Math.sin(r) + dy * Math.cos(r)];
}

/** Where a mitten ends up, in Mickey's own coordinates, so held things (balloon, foam finger) follow it. */
function mittenAt(side, pose) {
  const s = side === "l" ? SHOULDER_L : SHOULDER_R;
  const len = ARM_LEN * (pose.len || 1);
  return rotate(s, side === "l" ? pose.al : pose.ar, [s[0], s[1] + len + 4]);
}

function outfitParts(outfit) {
  const o = { sweater: C.red, sweaterDark: C.redDark, band: "dots", hat: "knit", pants: C.pants };
  const add = (k) => (o[k] = true);
  const jersey = outfit.replace("+scarf", "");
  if (JERSEYS.includes(jersey)) o.jersey = jersey;
  if (outfit.includes("scarf")) o.scarf = "giants";
  switch (outfit) {
    case "christmas": o.sweater = C.green; o.sweaterDark = C.greenDark; o.band = "trees"; break;
    case "newyear": o.hat = "party"; add("confetti"); break;
    case "spring": add("shades"); add("flower"); break;
    case "halloween": o.hat = "pumpkin"; break;
    case "thanksgiving": o.hat = "pilgrim"; break;
    case "stpatricks": o.hat = "greentop"; o.sweater = C.green; o.sweaterDark = C.greenDark; o.band = "shamrocks"; break;
    case "july4": o.hat = "unclesam"; break;
    case "superbowl": add("foamfinger"); break;
    case "worldcup": o.scarf = "usa"; add("facepaint"); break;
    case "marchmadness": o.sweater = C.navy; o.sweaterDark = "#121b3b"; o.band = "warmup"; add("bracket"); break;
    case "birthday": o.hat = "party"; add("balloon"); break;
    case "summer": add("shades"); add("surfboard"); o.trunks = true; break;
    case "finals": add("readers"); add("books"); break;
    case "lastday": o.hat = "gradcap"; break;
  }
  return o;
}

// ------------------------------------------------------------------ pieces

function boots(pose) {
  const yl = 151 + (pose.legL || 0), yr = 151 + (pose.legR || 0);
  return `<g fill="${C.boot}" stroke="${C.mittDark}" stroke-width="1.4">
    <path d="M38 ${yl - 4} q0 -5 6 -5 h8 q5 0 5 6 v3 q0 3 -3 3 h-13 q-3 0 -3 -3 z"/>
    <path d="M82 ${yr - 4} q0 -5 -6 -5 h-8 q-5 0 -5 6 v3 q0 3 3 3 h13 q3 0 3 -3 z"/></g>`;
}

function legs(o, pose) {
  const yl = pose.legL || 0, yr = pose.legR || 0;
  if (o.trunks) {
    return `<g stroke="#0f6f73" stroke-width="1.3">
      <rect x="43" y="${128 + yl}" width="13" height="18" rx="5" fill="${C.white}" stroke="${C.line}"/>
      <rect x="64" y="${128 + yr}" width="13" height="18" rx="5" fill="${C.white}" stroke="${C.line}"/>
      <path d="M38 124 h44 v11 q0 3 -3 3 h-15 l-4 -6 l-4 6 h-15 q-3 0 -3 -3 z" fill="#18a6a8"/>
      <g fill="#ffe46b" stroke="none"><circle cx="45" cy="130" r="1.8"/><circle cx="56" cy="127" r="1.6"/><circle cx="70" cy="131" r="1.8"/><circle cx="77" cy="127" r="1.4"/></g></g>`;
  }
  return `<g fill="${o.pants}" stroke="${C.redDark}" stroke-width="1.4">
    <rect x="42" y="${120 + yl}" width="15" height="30" rx="6.5"/>
    <rect x="63" y="${120 + yr}" width="15" height="30" rx="6.5"/></g>`;
}

const BODY = { x: 31, y: 72, w: 58, h: 58, r: 17 };

function body(o, id, jerseyBase) {
  const { x, y, w, h, r } = BODY;
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${o.sweater}" stroke="${o.sweaterDark}" stroke-width="1.6"/>`;
  if (o.jersey) {
    const jw = w + 6, jh = (jw * (JERSEY_ASPECT[o.jersey] || 2)) / 1.62;
    s += `<clipPath id="${id}-body"><rect x="${x}" y="${y}" width="${w}" height="${h - 4}" rx="${r}"/></clipPath>
      <image href="${jerseyBase}${o.jersey}-torso.webp" x="${x - 3}" y="${y - 1}" width="${f(jw)}" height="${f(jh)}"
        preserveAspectRatio="none" clip-path="url(#${id}-body)"/>
      <rect x="${x}" y="${y}" width="${w}" height="${h - 4}" rx="${r}" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="1.4"/>`;
  } else {
    s += band(o);
  }
  // fluffy white hem
  let hem = "";
  for (let i = 0; i < 9; i++) hem += `<circle cx="${f(x + 4 + i * 6.25)}" cy="${y + h - 3}" r="4.4"/>`;
  s += `<g fill="${C.white}" stroke="${C.line}" stroke-width="1.1">${hem}</g>
    <rect x="${x + 2}" y="${y + h - 6}" width="${w - 4}" height="5" fill="${C.white}"/>`;
  return s;
}

function band(o) {
  const y = 88;
  if (o.band === "warmup") {
    return `<rect x="31.8" y="${y}" width="56.4" height="10" fill="${C.sky}"/>
      <text x="60" y="${y + 8}" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="8" fill="${C.navy}">NOVA</text>
      <path d="M60 76 v8" stroke="${C.sky}" stroke-width="2"/>`;
  }
  let s = `<rect x="31.8" y="${y}" width="56.4" height="11" fill="${C.white}"/>`;
  if (o.band === "trees") {
    for (let i = 0; i < 6; i++) {
      const cx = 37 + i * 9.2;
      s += `<path d="M${f(cx)} ${y + 1.5} l4 7.5 h-8 z" fill="${i % 2 ? C.red : C.green}"/>`;
    }
    s += `<g fill="${C.white}"><circle cx="40" cy="110" r="1.6"/><circle cx="52" cy="116" r="1.6"/><circle cx="68" cy="108" r="1.6"/><circle cx="80" cy="115" r="1.6"/></g>`;
  } else if (o.band === "shamrocks") {
    for (let i = 0; i < 5; i++) s += shamrock(38 + i * 11, y + 5.5, 2.1, C.green);
  } else {
    for (let i = 0; i < 7; i++) s += `<circle cx="${f(37 + i * 7.7)}" cy="${y + 5.5}" r="2.1" fill="${C.red}"/>`;
  }
  return s;
}

function shamrock(cx, cy, r, fill) {
  return `<g fill="${fill}"><circle cx="${cx}" cy="${f(cy - r)}" r="${r}"/><circle cx="${f(cx - r)}" cy="${f(cy + r * 0.5)}" r="${r}"/>
    <circle cx="${f(cx + r)}" cy="${f(cy + r * 0.5)}" r="${r}"/><path d="M${cx} ${cy} l1 ${f(r * 2.6)}" stroke="${fill}" stroke-width="1"/></g>`;
}

function scarf(kind) {
  const stripes = kind === "usa" ? [C.red, C.white, C.blue] : [C.blue, C.red, C.white];
  let s = `<path d="M37 72 q23 11 46 0 l1 7 q-24 11 -48 0 z" fill="${stripes[0]}" stroke="rgba(0,0,0,.25)" stroke-width="1"/>
    <path d="M38 75 q22 9 44 0" fill="none" stroke="${stripes[1]}" stroke-width="2"/>
    <path d="M70 77 l4 26 h10 l-5 -28 z" fill="${stripes[0]}" stroke="rgba(0,0,0,.25)" stroke-width="1"/>
    <path d="M73 86 h8 M74 93 h8" stroke="${stripes[1]}" stroke-width="2.4"/>
    <path d="M74.5 103 v4 M77.5 103 v4 M80.5 103 v4 M83 103 v4" stroke="${stripes[0]}" stroke-width="1.4"/>`;
  if (kind === "usa") s += `<circle cx="78" cy="98" r="1.4" fill="${C.white}"/>`;
  else s += `<text x="78" y="99" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="5.5" fill="${C.white}">NY</text>`;
  return s;
}

function head(o, pose) {
  const eyesY = 48;
  let s = `<circle cx="60" cy="50" r="27" fill="${C.white}" stroke="${C.line}" stroke-width="2"/>`;
  // a little shading on the snow
  s += `<path d="M38 60 q8 15 26 16" fill="none" stroke="#e3e8ee" stroke-width="3" stroke-linecap="round"/>`;
  if (o.facepaint) {
    s += `<g stroke-width="2.2" stroke-linecap="round"><path d="M44 57 h6" stroke="${C.red}"/><path d="M44 60 h6" stroke="${C.white}"/>
      <path d="M44 63 h6" stroke="${C.blue}"/><path d="M71 59 h6" stroke="${C.red}"/><path d="M71 62 h6" stroke="${C.blue}"/></g>`;
  }
  // eyes
  if (pose.eyes === "closed") {
    s += `<g stroke="${C.ink}" stroke-width="2.4" stroke-linecap="round" fill="none"><path d="M48 ${eyesY} q3 2 6 0"/><path d="M66 ${eyesY} q3 2 6 0"/></g>`;
  } else if (pose.eyes === "droopy") {
    s += `<g fill="${C.ink}"><circle cx="51" cy="${eyesY + 1}" r="3"/><circle cx="69" cy="${eyesY + 1}" r="3"/></g>
      <g fill="${C.white}"><rect x="47" y="${eyesY - 3.4}" width="8" height="3.6"/><rect x="65" y="${eyesY - 3.4}" width="8" height="3.6"/></g>
      <g stroke="${C.ink}" stroke-width="1.6" stroke-linecap="round"><path d="M47 ${eyesY + 0.2} l8 -1.4"/><path d="M65 ${eyesY - 1.2} l8 1.4"/></g>`;
  } else {
    s += `<g fill="${C.ink}"><circle cx="51" cy="${eyesY}" r="3.1"/><circle cx="69" cy="${eyesY}" r="3.1"/></g>
      <g fill="${C.white}"><circle cx="52" cy="${eyesY - 1.1}" r="0.9"/><circle cx="70" cy="${eyesY - 1.1}" r="0.9"/></g>`;
  }
  // carrot nose, pointing right
  s += `<path d="M59 52.5 q1 -3.2 4 -3 l22 4.6 q1.6 0.6 0 1.4 l-22 3.6 q-3 0.4 -4 -2.2 z" fill="${C.orange}" stroke="${C.orangeDark}" stroke-width="1.1"/>
    <path d="M67 51.6 l-1 2.2 M73 53 l-1 1.8" stroke="${C.orangeDark}" stroke-width="0.9" stroke-linecap="round"/>`;
  // mouth
  const m = pose.mouth;
  if (m === "open") s += `<path d="M50 62 q10 11 20 0 z" fill="${C.ink}"/><path d="M54 66.5 q6 3 12 0" fill="none" stroke="#e0565b" stroke-width="2"/>`;
  else if (m === "frown") s += `<path d="M51 67 q9 -6 18 0" fill="none" stroke="${C.ink}" stroke-width="2.4" stroke-linecap="round"/>`;
  else if (m === "wobble") s += `<path d="M50 65 q2.5 -3 5 0 t5 0 t5 0 t5 0" fill="none" stroke="${C.ink}" stroke-width="2.2" stroke-linecap="round"/>`;
  else s += `<path d="M50 62 q10 8 20 0" fill="none" stroke="${C.ink}" stroke-width="2.5" stroke-linecap="round"/>`;
  if (o.shades) {
    s += `<g><path d="M43 44 h34" stroke="${C.ink}" stroke-width="2"/>
      <path d="M44 43 h12 q1 7 -6 8 q-6 -1 -6 -8 z M64 43 h12 q0 7 -6 8 q-7 -1 -6 -8 z" fill="${C.ink}"/>
      <path d="M46 45 l3 -1.5 M66 45 l3 -1.5" stroke="#6b7480" stroke-width="1.2" stroke-linecap="round"/></g>`;
  }
  if (o.readers) {
    s += `<g fill="rgba(255,255,255,.25)" stroke="${C.ink}" stroke-width="1.6"><circle cx="51" cy="49" r="5.6"/><circle cx="69" cy="49" r="5.6"/>
      <path d="M56.6 48.4 q3.4 -2 6.8 0" fill="none"/></g>`;
  }
  if (pose.sweat) {
    s += `<g fill="${C.sky}" stroke="#4a9bd2" stroke-width="0.8"><path d="M33 40 q-3 5 0 7 q3 -2 0 -7 z"/><path d="M88 36 q-3 5 0 7 q3 -2 0 -7 z"/></g>`;
  }
  return s;
}

function hat(o) {
  switch (o.hat) {
    case "party":
      return `<path d="M44 32 L60 -6 L76 32 z" fill="#7d4bd6" stroke="#5a2fb0" stroke-width="1.4"/>
        <path d="M49.5 19 l21 0 M53.8 9 l12.4 0" stroke="${C.gold}" stroke-width="3"/>
        <circle cx="60" cy="-7" r="4.5" fill="${C.gold}"/>
        <path d="M43 32 q17 5 34 0" stroke="${C.gold}" stroke-width="3" fill="none"/>
        <path d="M49 33 q-4 12 -2 18 M71 33 q4 12 2 18" stroke="${C.lineDark}" stroke-width="0.8" fill="none"/>`;
    case "pumpkin":
      return `<path d="M60 7 q2 -6 6 -7" stroke="#4d7a2a" stroke-width="3" fill="none" stroke-linecap="round"/>
        <ellipse cx="60" cy="24" rx="29" ry="17" fill="#f07a18" stroke="#b9550a" stroke-width="1.6"/>
        <path d="M60 8 q-11 16 0 33 M60 8 q11 16 0 33 M45 10 q-10 14 -1 30 M75 10 q10 14 1 30" fill="none" stroke="#c9600d" stroke-width="1.3"/>
        <path d="M48 21 l5 -5 l3 5 z M64 21 l3 -5 l5 5 z" fill="#5a2a05"/>
        <path d="M47 28 q13 9 26 0 l-4 3 l-3 -2 l-3 3 l-3 -3 l-3 3 l-3 -2 z" fill="#5a2a05"/>`;
    case "pilgrim":
      return `<path d="M30 34 h60 q3 0 3 3 q0 3 -3 3 h-60 q-3 0 -3 -3 q0 -3 3 -3 z" fill="#2a2522"/>
        <path d="M41 36 l3 -29 h32 l3 29 z" fill="#2a2522"/>
        <rect x="42.5" y="26" width="35" height="7" fill="#7b5a3a"/>
        <rect x="55" y="25" width="10" height="9" fill="none" stroke="${C.gold}" stroke-width="2"/>`;
    case "greentop":
      return `<path d="M31 34 h58 q3 0 3 3 q0 3 -3 3 h-58 q-3 0 -3 -3 q0 -3 3 -3 z" fill="#1f7a3d"/>
        <rect x="42" y="2" width="36" height="34" rx="2" fill="#2a9a4e" stroke="#1a6633" stroke-width="1.4"/>
        <rect x="42" y="26" width="36" height="6" fill="#1a1a1a"/><rect x="56" y="25" width="8" height="8" fill="none" stroke="${C.gold}" stroke-width="1.8"/>
        ${shamrock(70, 16, 2.6, "#7fe08f")}`;
    case "unclesam":
      return `<path d="M31 34 h58 q3 0 3 3 q0 3 -3 3 h-58 q-3 0 -3 -3 q0 -3 3 -3 z" fill="${C.blue}"/>
        <rect x="43" y="-2" width="34" height="38" rx="2" fill="${C.white}" stroke="${C.line}" stroke-width="1.2"/>
        <path d="M48 -1 v28 M56 -1 v28 M64 -1 v28 M72 -1 v28" stroke="${C.red}" stroke-width="4"/>
        <rect x="43" y="25" width="34" height="8" fill="${C.blue}"/>
        <g fill="${C.white}"><circle cx="50" cy="29" r="1.2"/><circle cx="56" cy="29" r="1.2"/><circle cx="62" cy="29" r="1.2"/><circle cx="68" cy="29" r="1.2"/><circle cx="74" cy="29" r="1.2"/></g>`;
    case "gradcap":
      return `<path d="M36 31 q0 -9 24 -9 q24 0 24 9 v4 h-48 z" fill="#1b1b1b"/>
        <path d="M60 9 L94 20 L60 31 L26 20 z" fill="#232323" stroke="#000" stroke-width="1"/>
        <circle cx="60" cy="20" r="2" fill="${C.orange}"/>
        <path d="M60 20 L86 25 v12" stroke="${C.orange}" stroke-width="1.8" fill="none"/>
        <path d="M84 36 h4 l1 7 h-6 z" fill="${C.orange}"/>`;
    default: // red-and-white knit hat with earflaps and a white brim
      return `<path d="M32.5 34 v15 q0 5 4 4.5 q5 -1.5 6.5 -7.5 l0.5 -12 z" fill="${C.red}" stroke="${C.redDark}" stroke-width="1.3"/>
        <path d="M87.5 34 v15 q0 5 -4 4.5 q-5 -1.5 -6.5 -7.5 l-0.5 -12 z" fill="${C.red}" stroke="${C.redDark}" stroke-width="1.3"/>
        <path d="M36 53 v7 M84 53 v7" stroke="${C.white}" stroke-width="2" stroke-linecap="round"/>
        <circle cx="36" cy="61" r="2.6" fill="${C.white}" stroke="${C.line}" stroke-width="0.8"/>
        <circle cx="84" cy="61" r="2.6" fill="${C.white}" stroke="${C.line}" stroke-width="0.8"/>
        <g transform="translate(0 -7)">
        <path d="M33 38 q0 -26 27 -26 q27 0 27 26 z" fill="${C.red}" stroke="${C.redDark}" stroke-width="1.5"/>
        <path d="M37.5 26 q22.5 -9 45 0 l1.6 4 q-24 -9 -48.2 0 z" fill="${C.white}"/>
        <g fill="${C.white}"><circle cx="44" cy="20" r="1.4"/><circle cx="52" cy="16.5" r="1.4"/><circle cx="60" cy="15.5" r="1.4"/><circle cx="68" cy="16.5" r="1.4"/><circle cx="76" cy="20" r="1.4"/></g>
        <circle cx="60" cy="10" r="6.5" fill="${C.white}" stroke="${C.line}" stroke-width="1.2"/>
        <rect x="30" y="35" width="60" height="9" rx="4.5" fill="${C.white}" stroke="${C.line}" stroke-width="1.3"/>
        <path d="M36 37.5 v4 M42 37.5 v4 M48 37.5 v4 M54 37.5 v4 M60 37.5 v4 M66 37.5 v4 M72 37.5 v4 M78 37.5 v4 M84 37.5 v4" stroke="#e3e7ec" stroke-width="1.2"/></g>`;
  }
}

function arm(side, o, pose, id, jerseyBase) {
  const s = side === "l" ? SHOULDER_L : SHOULDER_R;
  const deg = side === "l" ? pose.al : pose.ar;
  const len = ARM_LEN * (pose.len || 1);
  const [x, y] = s;
  let g = `<g transform="rotate(${deg} ${x} ${y})">`;
  g += `<rect x="${x - 6}" y="${y - 3}" width="12" height="${f(len + 3)}" rx="6" fill="${o.sweater}" stroke="${o.sweaterDark}" stroke-width="1.4"/>`;
  if (o.jersey && !SLEEVELESS[o.jersey]) {
    const sl = LONG_SLEEVES[o.jersey] ? len + 3 : (len + 3) * 0.58;
    const cid = `${id}-arm${side}`;
    // Mickey's left arm is on the viewer's left, which wears the photo's left sleeve.
    g += `<clipPath id="${cid}"><rect x="${x - 6}" y="${y - 3}" width="12" height="${f(sl)}" rx="${LONG_SLEEVES[o.jersey] ? 6 : 4}"/></clipPath>
      <image href="${jerseyBase}${o.jersey}-sleeve_${side}.webp" x="${x - 7}" y="${y - 4}" width="14" height="${f(sl + 2)}" preserveAspectRatio="none" clip-path="url(#${cid})"/>
      <rect x="${x - 6}" y="${y - 3}" width="12" height="${f(sl)}" rx="4" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="1"/>`;
  }
  const my = y + len + 4, thumb = side === "l" ? 5 : -5;
  g += `<circle cx="${x + thumb}" cy="${my - 3}" r="3.6" fill="${C.mitt}" stroke="${C.mittDark}" stroke-width="1.1"/>
    <circle cx="${x}" cy="${my}" r="7.4" fill="${C.mitt}" stroke="${C.mittDark}" stroke-width="1.3"/>
    <path d="M${x - 5} ${my - 4.5} h10" stroke="${C.mittDark}" stroke-width="1" opacity=".6"/>`;
  return g + "</g>";
}

function held(o, pose) {
  let s = "";
  const [rx, ry] = mittenAt("r", pose);
  const [lx, ly] = mittenAt("l", pose);
  if (o.balloon) {
    const bx = rx + 14, by = Math.min(ry - 52, 6);
    s += `<path d="M${f(rx)} ${f(ry)} q8 -10 ${f(bx - rx - 1)} ${f(by - ry + 15)}" fill="none" stroke="${C.lineDark}" stroke-width="1"/>
      <ellipse cx="${f(bx)}" cy="${f(by)}" rx="11" ry="14" fill="#ff5a7a" stroke="#d63c5d" stroke-width="1.2"/>
      <path d="M${f(bx - 2)} ${f(by + 14)} l2 3 l2 -3 z" fill="#d63c5d"/>
      <path d="M${f(bx - 6)} ${f(by - 6)} q2 -5 6 -6" stroke="#ffd0da" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
  }
  if (o.foamfinger) {
    const up = pose.front ? 0 : 1;
    s += `<g transform="translate(${f(rx)} ${f(ry)}) rotate(${up ? (pose.ar < -90 ? 180 + pose.ar : 0) : 0})">
      <path d="M-9 -2 h18 v-10 q0 -4 -4 -4 h-1 v-20 q0 -4 -4 -4 q-4 0 -4 4 v20 h-1 q-4 0 -4 4 z" fill="${C.orange}" stroke="${C.orangeDark}" stroke-width="1.2"/>
      <text x="0" y="-6" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="7" fill="${C.white}">#1</text></g>`;
  }
  if (o.bracket) {
    s += `<g transform="translate(${f(lx - 9)} ${f(ly - 22)})"><rect width="18" height="22" fill="${C.white}" stroke="${C.lineDark}" stroke-width="1"/>
      <path d="M2 3 h4 v4 h-4 M2 9 h4 v-2 h3 v6 h3 M2 15 h4 v4 h-4 M6 17 h3 v-4" fill="none" stroke="#333" stroke-width="0.8"/>
      <path d="M16 3 h-4 v4 h4 M16 15 h-4 v4 h4" fill="none" stroke="#333" stroke-width="0.8"/></g>`;
  }
  if (o.books) {
    s += `<g transform="translate(${f(lx - 12)} ${f(ly - 16)})"><rect y="10" width="24" height="6" rx="1" fill="#2f5aa8"/><rect x="2" y="4" width="21" height="6" rx="1" fill="#c0392b"/>
      <rect x="1" y="-2" width="22" height="6" rx="1" fill="#2e7d4b"/><path d="M3 13 h18 M5 7 h15 M4 1 h16" stroke="rgba(255,255,255,.6)" stroke-width="0.8"/></g>`;
  }
  return s;
}

function extras(o, pose) {
  let s = "";
  if (o.confetti) {
    s += `<g><rect x="12" y="10" width="4" height="2" fill="${C.gold}" transform="rotate(30 14 11)"/><rect x="100" y="16" width="4" height="2" fill="#ff5a7a" transform="rotate(-20 102 17)"/>
      <rect x="20" y="34" width="4" height="2" fill="#4fb0ff" transform="rotate(60 22 35)"/><rect x="96" y="40" width="4" height="2" fill="${C.gold}"/>
      <circle cx="104" cy="4" r="1.6" fill="#7d4bd6"/><circle cx="16" cy="54" r="1.6" fill="#ff5a7a"/></g>`;
  }
  if (o.flower) s += `<g transform="translate(83 31)"><circle r="2.6" fill="#ffd23f"/><g fill="#ff8fb1"><circle cx="0" cy="-4.4" r="2.6"/><circle cx="4.2" cy="-1.3" r="2.6"/><circle cx="2.6" cy="3.6" r="2.6"/><circle cx="-2.6" cy="3.6" r="2.6"/><circle cx="-4.2" cy="-1.3" r="2.6"/></g><circle r="2.2" fill="#ffd23f"/></g>`;
  if (pose.lines) {
    const k = pose.lines === 1 ? 0 : 3;
    s += `<g stroke="${C.orange}" stroke-width="2.4" stroke-linecap="round">
      <path d="M${10 - k} ${18 + k} l-7 -3"/><path d="M${12 - k} ${8 - k} l-5 -6"/><path d="M${20 + k} ${2 - k} l-1 -7"/>
      <path d="M${110 + k} ${18 + k} l7 -3"/><path d="M${108 + k} ${8 - k} l5 -6"/><path d="M${100 - k} ${2 - k} l1 -7"/></g>`;
  }
  return s;
}

// ------------------------------------------------------------------ photo outfits

// Plain Mickey's figure runs from y=-4 (hat) to y=154 (boots), centred on x=60; photo outfits match that size.
const FIG_TOP = -4, FIG_BOTTOM = 154;

function photoSVG(name, frame, base, id) {
  const P = PHOTOS[name], pose = POSES[frame] || POSES.idle;
  const k = (FIG_BOTTOM - FIG_TOP) / (P.b - P.t);
  const X = (x) => f(60 + (x - P.cx) * k), Y = (y) => f(FIG_BOTTOM + (y - P.b) * k);
  const img = (extra = "") => `<image href="${base}${name}.webp" x="${X(0)}" y="${Y(0)}" width="${f(P.w * k)}" height="${f(P.h * k)}"${extra}/>`;
  let s = "", fig;
  switch (frame) {
    case "blink": {
      // Eyes closed: cover each eye with the face's own white, then draw the closed-eye curve.
      fig = img();
      for (const [ex, ey, er] of P.eyes) {
        const x = 60 + (ex - P.cx) * k, y = FIG_BOTTOM + (ey - P.b) * k, r = er * k;
        fig += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 0.7)}" fill="${P.face}"/>
          <path d="M${f(x - r)} ${f(y - 0.3)} q${f(r)} ${f(r * 0.8)} ${f(2 * r)} 0" fill="none" stroke="${C.ink}" stroke-width="2.2" stroke-linecap="round"/>`;
      }
      break;
    }
    case "walk1": case "walk2":
      fig = `<g transform="rotate(${frame === "walk1" ? -2.5 : 2.5} 60 ${FIG_BOTTOM})">${img()}</g>`;
      break;
    case "cheer1":   // up in the air
      fig = `<g transform="translate(0 -9)">${img()}</g>`;
      break;
    case "cheer2":   // back on the ground
      fig = img();
      break;
    case "melt":
      s += `<ellipse cx="60" cy="152" rx="56" ry="9.5" fill="${C.puddle}" stroke="${C.puddleDark}" stroke-width="1.4"/>
        <ellipse cx="30" cy="150" rx="9" ry="3" fill="#e2f3fc"/>`;
      fig = `<g transform="translate(60 156) scale(1.16 0.62) translate(-60 -156)">${img()}</g>
        <g fill="${C.puddle}" stroke="${C.puddleDark}" stroke-width="0.8"><path d="M34 104 q-3 6 0 9 q3 -3 0 -9 z"/><path d="M86 108 q-3 6 0 9 q3 -3 0 -9 z"/></g>`;
      break;
    case "panic": {
      // Mittens over his eyes: hide the mittens at his sides and put them up on his face.
      const mid = `${id}-pm`;
      let holes = "";
      for (const [mx, my] of P.mitts) holes += `<ellipse cx="${X(mx)}" cy="${Y(my)}" rx="${f(66 * k)}" ry="${f(62 * k)}" fill="#000"/>`;
      fig = `<mask id="${mid}" maskUnits="userSpaceOnUse" x="-6" y="-14" width="132" height="174"><rect x="-6" y="-14" width="132" height="174" fill="#fff"/>${holes}</mask>`
        + img(` mask="url(#${mid})"`);
      P.eyes.forEach(([ex, ey], i) => {
        const x = 60 + (ex - P.cx) * k, y = FIG_BOTTOM + (ey - P.b) * k, side = i === 0 ? -1 : 1;
        fig += `<circle cx="${f(x - side * 4)}" cy="${f(y - 6)}" r="3.6" fill="${C.mitt}" stroke="${C.mittDark}" stroke-width="1.1"/>
          <circle cx="${f(x)}" cy="${f(y + 0.5)}" r="7.6" fill="${C.mitt}" stroke="${C.mittDark}" stroke-width="1.3"/>
          <path d="M${f(x - 5)} ${f(y + 5.5)} h10" stroke="${C.mittDark}" stroke-width="1" opacity=".6"/>`;
      });
      break;
    }
    default:
      fig = img();
  }
  s += fig + extras({}, pose);
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="-6 -14 132 174" width="132" height="174">${s}</svg>`;
}

/** The whole snowman. `id` keeps clip paths unique when several Mickeys share a page. */
export function mickeySVG({ outfit = "plain", frame = "idle", jerseyBase = "jerseys/", photoBase, id = "mk" } = {}) {
  if (PHOTOS[outfit]) return photoSVG(outfit, frame, photoBase || jerseyBase.replace(/jerseys\/$/, "outfits/"), id);
  const pose = POSES[frame] || POSES.idle;
  const o = outfitParts(outfit);
  let s = "";
  if (o.surfboard) {
    s += `<g transform="rotate(14 104 100)"><ellipse cx="104" cy="98" rx="10" ry="46" fill="#ffd166" stroke="#d9a43a" stroke-width="1.4"/>
      <path d="M104 54 v88" stroke="#ef6f6c" stroke-width="3"/></g>`;
  }
  if (pose.melt) s += `<ellipse cx="60" cy="152" rx="56" ry="9.5" fill="${C.puddle}" stroke="${C.puddleDark}" stroke-width="1.4"/>
    <ellipse cx="30" cy="150" rx="9" ry="3" fill="#e2f3fc"/>`;

  const armsL = arm("l", o, pose, id, jerseyBase), armsR = arm("r", o, pose, id, jerseyBase);
  let fig = boots(pose) + legs(o, pose);
  if (!pose.front) fig += armsL + armsR;
  fig += body(o, id, jerseyBase);
  if (o.scarf) fig += scarf(o.scarf);
  fig += head(o, pose) + hat(o);
  if (pose.front) fig += armsL + armsR;
  fig += held(o, pose);

  // Melting: squash the whole snowman into the puddle (and add a couple of drips).
  if (pose.melt) {
    s += `<g transform="translate(60 156) scale(1.14 0.7) translate(-60 -156)">${fig}</g>
      <g fill="${C.puddle}" stroke="${C.puddleDark}" stroke-width="0.8"><path d="M36 92 q-3 6 0 9 q3 -3 0 -9 z"/><path d="M84 96 q-3 6 0 9 q3 -3 0 -9 z"/></g>`;
  } else {
    s += fig;
  }
  s += extras(o, pose);
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="-6 -14 132 174" width="132" height="174">${s}</svg>`;
}

// Tiny live player for Trap Remote: blinks and waddles in place, mirroring the TV's outfit and pose.
export class MiniMickey {
  constructor(el, { jerseyBase = "jerseys/" } = {}) {
    this.el = el;
    this.jerseyBase = jerseyBase;
    this.outfit = "plain";
    this.pose = "idle";
    this.tick = 0;
    this.id = "mm" + Math.random().toString(36).slice(2, 7);
    this.timer = setInterval(() => this.step(), 420);
    this.render();
  }
  set(outfit, pose) {
    if (outfit) this.outfit = outfit;
    if (pose) this.pose = pose;
    this.render();
  }
  frameNow() {
    const t = this.tick;
    switch (this.pose) {
      case "celebrate": return t % 2 ? "cheer2" : "cheer1";
      case "walk": return t % 2 ? "walk2" : "walk1";
      case "melt": return "melt";
      case "panic": return "panic";
      default: return t % 12 === 11 ? "blink" : "idle";
    }
  }
  step() {
    this.tick++;
    this.render();
  }
  render() {
    const frame = this.frameNow();
    const key = this.outfit + "|" + frame;
    if (key === this.last) return;
    this.last = key;
    this.el.innerHTML = mickeySVG({ outfit: this.outfit, frame, jerseyBase: this.jerseyBase, id: this.id });
    this.el.dataset.pose = this.pose;
  }
}
