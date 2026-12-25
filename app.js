"use strict";

// ---------- Settings ----------
const COLLEGE = {
  trust: "Venkateshwara Manav Vikas Mandal’s",
  name: "Eaglewood Polytechnic Institute",
  codes: "DTE Code – 2634      MSBTE Code – 51307",
  address: "Sunanda Nagar, Phule Pimpalgaon, Majalgaon. Dist - Beed",
  approval: "Approved by AICTE, DTE, Govt. of Maharashtra and Affiliated to MSBTE, Mumbai",
  contact: "Tel:-7387747482   Website: www.eaglewoodpoly.in   E-mail: eaglewoodpoly@gmail.com",
};
// These lines replace the ones above on B.Tech certificates.
const BTECH = {
  codes: "DTE Code – 2634",
  approval: "Approved by AICTE, DTE, Govt. of Maharashtra and Affiliated to DBATU, Lonere",
};
const SIGN_COLOUR = "#1a3fb0"; // blue pen, for the Principal's signature
const STAMP_COLOUR = "#55407f"; // purple stamp ink, like the college seal
const YEARS = { Diploma: ["First Year", "Second Year", "Third Year"], "B.Tech": ["First Year", "Second Year", "Third Year", "Fourth Year"] };
const LAST_ACADEMIC_YEAR = 2039; // the list goes up to 2039-2040

// Words between * marks are printed bold.
const HE = { Mr: "He", Miss: "She" };
const wording = (s) =>
  `This is to certify that *${s.title} ${s.name}* Application ID *${s.appid}* is a bonafide Student of this College. ` +
  `${HE[s.title] || "He / She"} is registered in *${s.year}* for *Academic Year ${s.academic}* of course *${s.course}*. ` +
  `To the best of my knowledge ${(HE[s.title] || "He / She").toLowerCase()} bears a good moral character.`;

// All sizes are in millimetres, measured from the top left of the certificate.
const CERT = { w: 195.4, h: 132.7 };
const PAGE = { w: 210, h: 297, left: 7.3, top: 9 };
const PHOTO = { x: 9, y: 83, w: 35, h: 45 };
const SEAL = { x: PHOTO.x + PHOTO.w, y: 106, size: 42 }; // centred on the photo's right edge
const STAMP = { x: 158, y: 107, w: 62, h: 38 };
const DPI = 300;
const SMALL_FILE = 240000; // bytes. Sites such as MahaDBT refuse files over about 250 KB
const FONT = '"Times New Roman", Times, "Liberation Serif", serif';
const STORE = "bonafide-maker.";
const INK_SIZE = 900; // longest side of a seal or stamp picture, in pixels

const $ = (id) => document.getElementById(id);
const MAX_ZOOM = 4;
const CLEAR_WIDTH = 250; // a cropped photo with fewer pixels than this across looks blurry in print
const crop = { x: 0, y: 0, zoom: 1 }; // top left corner of the visible part, in photo pixels
const images = { logo: null, photo: null, seal: null, stamp: null };

// ---------- Drawing ----------
const measurer = document.createElement("canvas").getContext("2d");
const PT = 25.4 / 72; // one point in millimetres

// Width in millimetres. Always measured at one size, so the preview and the downloads break lines alike.
function widthOf(text, pt, bold) {
  measurer.font = `${bold ? "bold " : ""}200px ${FONT}`;
  return (measurer.measureText(text).width / 200) * pt * PT;
}

function drawCertificate(ctx, scale, left, top, s) {
  const X = (mm) => (left + mm) * scale;
  const Y = (mm) => (top + mm) * scale;
  const text = (str, x, y, pt, { bold = false, align = "left", max = Infinity } = {}) => {
    const size = pt * Math.min(1, max / widthOf(str, pt, bold));
    ctx.font = `${bold ? "bold " : ""}${size * PT * scale}px ${FONT}`;
    ctx.textAlign = align;
    ctx.fillText(str, X(x), Y(y));
  };
  const box = (x, y, w, h, radius, line) => {
    ctx.lineWidth = line * scale;
    ctx.beginPath();
    ctx.roundRect(X(x), Y(y), w * scale, h * scale, radius * scale);
    ctx.stroke();
  };
  ctx.fillStyle = ctx.strokeStyle = "#000";
  ctx.textBaseline = "alphabetic";
  ctx.imageSmoothingQuality = "high";

  // Letterhead
  box(0.8, 0.8, CERT.w - 1.6, CERT.h - 1.6, 12, 1.6);
  if (images.logo) {
    const h = 30;
    const w = (h * images.logo.width) / images.logo.height;
    ctx.drawImage(images.logo, X(26 - w / 2), Y(3.2), w * scale, h * scale);
  }
  const head = { align: "center", max: 136 };
  const college = s.program === "B.Tech" ? { ...COLLEGE, ...BTECH } : COLLEGE;
  text(college.trust, 119, 7.4, 9.5, { ...head, bold: true });
  text(college.name, 119, 15.4, 22, { ...head, bold: true });
  text(college.codes, 119, 20.8, 12, { ...head, bold: true });
  text(college.address, 119, 24.8, 9, { ...head, bold: true });
  text(college.approval, 119, 28.8, 10, head);
  text(college.contact, 119, 32.8, 10, head);
  ctx.fillRect(X(1), Y(34.6), (CERT.w - 2) * scale, 1.06 * scale);

  // Heading and date
  box(58, 41.5, 88, 12.6, 2.1, 1.6);
  text("BONAFIDE CERTIFICATE", 102, 50.2, 18, { bold: true, align: "center", max: 82 });
  text(`Date: ${s.date}`, 150, 49.6, 12, { bold: true, max: 40 });

  drawWording(ctx, scale, X, Y, wording(s));

  // Photo, or an empty box to paste one in
  if (images.photo) {
    const [sw, sh] = cropSize();
    ctx.drawImage(images.photo, crop.x, crop.y, sw, sh, X(PHOTO.x), Y(PHOTO.y), PHOTO.w * scale, PHOTO.h * scale);
  }
  box(PHOTO.x, PHOTO.y, PHOTO.w, PHOTO.h, 0, 0.3);

  // Seal and stamp, multiplied like ink so that whatever is underneath shows through
  ctx.globalCompositeOperation = "multiply";
  const ink = (im, cx, cy, w, h) => {
    const k = Math.min(w / im.width, h / im.height) * scale;
    ctx.drawImage(im, X(cx) - (im.width * k) / 2, Y(cy) - (im.height * k) / 2, im.width * k, im.height * k);
  };
  if (images.seal && images.photo) ink(images.seal, SEAL.x, SEAL.y, SEAL.size, SEAL.size);
  if (images.stamp) ink(images.stamp, STAMP.x, STAMP.y, STAMP.w, STAMP.h);
  ctx.globalCompositeOperation = "source-over";
}

// Justified paragraph with bold parts. Shrinks until it fits above the photo.
function drawWording(ctx, scale, X, Y, source) {
  const area = { x: 7, top: 57.5, w: CERT.w - 14, h: 24 };
  const words = [[]]; // each word is a list of { t, bold } pieces, so "*2026-2027*." stays together
  source.split("*").forEach((part, i) => {
    part.split(/(\s+)/).forEach((t) => {
      if (/^\s+$/.test(t)) words.push([]);
      else if (t) words[words.length - 1].push({ t, bold: i % 2 === 1 });
    });
  });
  const list = words.filter((w) => w.length);

  let pt = 13;
  let lines, widths, space, step;
  for (; ; pt -= 0.25) {
    widths = list.map((w) => w.reduce((sum, p) => sum + widthOf(p.t, pt, p.bold), 0));
    space = widthOf(" ", pt, false);
    step = pt * PT * 1.55;
    lines = [[]];
    let used = 0;
    widths.forEach((w, i) => {
      if (used && used + space + w > area.w) { lines.push([]); used = 0; }
      lines[lines.length - 1].push(i);
      used += (used ? space : 0) + w;
    });
    if (pt <= 7 || (lines.length * step <= area.h && Math.max(...widths) <= area.w)) break;
  }

  ctx.textAlign = "left";
  lines.forEach((line, n) => {
    const natural = line.reduce((sum, i) => sum + widths[i], 0);
    const last = n === lines.length - 1;
    const gap = last || line.length < 2 ? space : (area.w - natural) / (line.length - 1);
    let x = area.x;
    line.forEach((i) => {
      list[i].forEach((p) => {
        ctx.font = `${p.bold ? "bold " : ""}${pt * PT * scale}px ${FONT}`;
        ctx.fillText(p.t, X(x), Y(area.top + step * (n + 0.7)));
        x += widthOf(p.t, pt, p.bold);
      });
      x += gap;
    });
  });
}

// ---------- Form ----------
// Shows only the courses and years of the chosen programme, and keeps a choice that is still in the list.
function fillLists() {
  const program = $("program").value;
  const courses = COURSES.filter((c) => c.program === program);
  const course = $("course").value, year = $("year").value;
  $("course").length = $("year").length = 1; // keeps "Choose"
  for (const c of courses) $("course").add(new Option(c.short, c.full));
  fill($("year"), YEARS[program]);
  $("course").value = courses.some((c) => c.full === course) ? course : "";
  $("year").value = YEARS[program].includes(year) ? year : "";
}

function student() {
  const dots = (n) => "…".repeat(n);
  const value = (id) => $(id).value.replace(/\*/g, "").trim().replace(/\s+/g, " ");
  const [y, m, d] = $("date").value.split("-");
  return {
    title: value("title") || "Mr / Miss",
    name: value("name").toUpperCase() || dots(14), // always in capitals
    appid: value("appid") || dots(8),
    course: value("course") || dots(12),
    program: value("program"),
    year: value("year") || dots(5),
    academic: value("academic"),
    date: d ? `${d}/${m}/${y}` : "    /    /",
  };
}

function canvasOf(w, h, scale) {
  const c = document.createElement("canvas");
  c.width = Math.round(w * scale);
  c.height = Math.round(h * scale);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, c.width, c.height);
  return [c, ctx];
}

const MARGIN = 4; // white edge around the preview and the images
let queued = false;
function refresh() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    const s = student();
    const [c, ctx] = canvasOf(CERT.w + 2 * MARGIN, CERT.h + 2 * MARGIN, 9);
    drawCertificate(ctx, 9, MARGIN, MARGIN, s);
    const view = $("preview");
    view.width = c.width;
    view.height = c.height;
    view.getContext("2d").drawImage(c, 0, 0);
    view.setAttribute("aria-label", `Preview: Bonafide certificate, date ${s.date}. ${wording(s).replace(/\*/g, "")}`);
    const error = $("photo-note").classList.contains("bad"); // keep it until the next choice
    const blurry = images.photo && cropSize()[0] < CLEAR_WIDTH ? "This part of the picture is too small and will look blurry. Use a bigger photo or a larger frame." : "";
    if (!error) note("photo", !images.photo && images.seal ? "The seal is printed only when a photo is added." : blurry);
    note("crop", blurry, true);
  });
}

function note(id, message, bad = false) {
  const el = $(id === "status" ? "status" : `${id}-note`);
  el.textContent = message;
  el.classList.toggle("bad", bad);
}

function clearNote(id) {
  const el = $(`${id}-note`);
  el.textContent = "";
  el.classList.remove("bad");
}

function fill(select, values, chosen) {
  for (const v of values) select.add(new Option(v, v, false, v === chosen));
}

// ---------- Photos and stamps ----------
function loadImage(src) {
  return new Promise((done, fail) => {
    const im = new Image();
    im.onload = () => (im.width && im.height ? done(im) : fail(new Error("empty image")));
    im.onerror = () => fail(new Error("not an image"));
    im.src = src;
  });
}

async function readPicture(src, longest) {
  const im = await loadImage(src);
  const k = Math.min(1, longest / Math.max(im.width, im.height));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(im.width * k));
  c.height = Math.max(1, Math.round(im.height * k));
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(im, 0, 0, c.width, c.height);
  return c;
}

async function readFile(file, longest) {
  const url = URL.createObjectURL(file);
  try {
    return await readPicture(url, longest);
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Turns a photo of a stamp on paper into ink on a clear background, trimmed to the ink.
function liftInk(canvas) {
  const { width: w, height: h } = canvas;
  const ctx = canvas.getContext("2d");
  const data = ctx.getImageData(0, 0, w, h);
  const px = data.data;

  let clear = 0;
  for (let i = 3; i < px.length; i += 4) if (px[i] < 128) clear++;
  if (clear < (w * h) / 20) {
    // The paper's brightness is measured tile by tile, because photos are rarely lit evenly.
    const n = 8;
    const paper = document.createElement("canvas");
    paper.width = paper.height = n;
    const pctx = paper.getContext("2d");
    const tiles = pctx.createImageData(n, n);
    for (let ty = 0; ty < n; ty++) for (let tx = 0; tx < n; tx++) {
      const seen = [[], [], []];
      const x1 = Math.ceil(((tx + 1) * w) / n), y1 = Math.ceil(((ty + 1) * h) / n);
      for (let y = Math.floor((ty * h) / n); y < y1; y += 2) for (let x = Math.floor((tx * w) / n); x < x1; x += 2)
        for (let c = 0; c < 3; c++) seen[c].push(px[(y * w + x) * 4 + c]);
      const o = (ty * n + tx) * 4;
      for (let c = 0; c < 3; c++) {
        seen[c].sort((a, b) => a - b);
        tiles.data[o + c] = Math.max(60, seen[c][Math.floor(seen[c].length * 0.85)] || 255);
      }
      tiles.data[o + 3] = 255;
    }
    pctx.putImageData(tiles, 0, 0);
    const big = document.createElement("canvas");
    big.width = w;
    big.height = h;
    const bctx = big.getContext("2d");
    bctx.imageSmoothingQuality = "high";
    bctx.drawImage(paper, 0, 0, w, h);
    const bg = bctx.getImageData(0, 0, w, h).data;

    for (let i = 0; i < px.length; i += 4) {
      const rgb = [0, 1, 2].map((c) => Math.min(1, px[i + c] / bg[i + c]));
      const dark = 1 - Math.min(...rgb);
      const alpha = Math.min(1, Math.max(0, (dark - 0.14) / 0.36));
      for (let c = 0; c < 3; c++) px[i + c] = dark ? Math.max(0, 1 - (1 - rgb[c]) / Math.max(dark, alpha)) * 255 : 255;
      px[i + 3] = alpha * 255;
    }
    ctx.putImageData(data, 0, 0);
  }

  // Trim to rows and columns that hold more than a few specks of ink.
  const rows = new Uint32Array(h), cols = new Uint32Array(w);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 90) { rows[y]++; cols[x]++; }
  const range = (a) => [a.findIndex((v) => v > 2), a.findLastIndex((v) => v > 2)];
  const [t, b] = range(rows), [l, r] = range(cols);
  if (t < 0 || l < 0 || b - t < 10 || r - l < 10) throw new Error("no ink");
  const out = document.createElement("canvas");
  out.width = r - l + 1;
  out.height = b - t + 1;
  out.getContext("2d").drawImage(canvas, -l, -t);
  return out;
}

// Finds the first line of stamp text, so the signature above it can have its own colour.
// Returns a function that tells whether a pixel belongs to the signature.
function findSignature(px, w, h) {
  const row = (x, y, slope) => Math.round(y + slope * (x - w / 2));
  const count = (slope) => {
    const ink = new Uint32Array(h), strokes = new Uint32Array(h);
    for (let y = 0; y < h; y++) {
      let before = false;
      for (let x = 0; x < w; x++) {
        const at = row(x, y, slope);
        const on = at >= 0 && at < h && px[(at * w + x) * 4 + 3] > 110;
        if (on) ink[y]++;
        if (on && !before) strokes[y]++;
        before = on;
      }
    }
    return { ink, strokes };
  };
  // Level text gives the sharpest change from one row to the next, which shows how far the stamp is tilted.
  let best = { score: -1 };
  for (let n = -20; n <= 20; n++) {
    const slope = n / 100;
    const { ink, strokes } = count(slope);
    let score = 0;
    for (let y = 1; y < h; y++) score += (ink[y] - ink[y - 1]) ** 2;
    if (score > best.score) best = { score, slope, ink, strokes };
  }
  // Text starts where nearly empty rows are followed at once by many separate strokes.
  const { slope, ink, strokes } = best;
  const most = Math.max(...ink), step = Math.max(2, Math.round(h * 0.03));
  for (let y = 0; y + step < h; y++) {
    if (ink[y] <= most * 0.06 && ink[y + step] >= most * 0.22 && strokes[y + step] >= 8) {
      return (x, at) => at - slope * (x - w / 2) <= y + 0.5;
    }
  }
  return () => true; // no text, so it is only a signature
}

// Gives the signature and the stamp their own ink, but keeps the light and dark parts of the strokes.
function inkColours(im) {
  const { width: w, height: h } = im;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(im, 0, 0);
  const data = ctx.getImageData(0, 0, w, h);
  const px = data.data;
  const isSign = findSignature(px, w, h);
  const light = (i) => 0.3 * px[i] + 0.59 * px[i + 1] + 0.11 * px[i + 2];
  for (const [sign, colour] of [[true, SIGN_COLOUR], [false, STAMP_COLOUR]]) {
    const base = [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16));
    const mine = [], seen = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (isSign(x, y) !== sign) continue;
      mine.push(i);
      if (px[i + 3] > 40) seen.push(light(i));
    }
    seen.sort((a, b) => a - b);
    const middle = Math.min(200, Math.max(1, seen[seen.length >> 1] || 1));
    for (const i of mine) {
      const l = light(i);
      for (let k = 0; k < 3; k++) {
        px[i + k] = l < middle
          ? base[k] * (0.5 + 0.5 * (l / middle))
          : base[k] + (255 - base[k]) * ((l - middle) / (255 - middle));
      }
    }
  }
  ctx.putImageData(data, 0, 0);
  return c;
}

const asPrinted = (id, im) => (id === "stamp" ? inkColours(im) : im);

// ---------- Cropping the photo ----------
// Size of the visible part of the photo, in photo pixels. Always the shape of the box on the certificate.
function cropSize(zoom = crop.zoom) {
  const im = images.photo;
  const k = Math.max(PHOTO.w / im.width, PHOTO.h / im.height) * zoom;
  return [PHOTO.w / k, PHOTO.h / k];
}

// Moves the frame, but never past the edge of the photo.
function moveCrop(x, y) {
  const im = images.photo;
  const [sw, sh] = cropSize();
  crop.x = Math.min(im.width - sw, Math.max(0, x));
  crop.y = Math.min(im.height - sh, Math.max(0, y));
  for (const id of ["frame", "shade"]) {
    Object.assign($(id).style, {
      left: `${(crop.x / im.width) * 100}%`,
      top: `${(crop.y / im.height) * 100}%`,
      width: `${(sw / im.width) * 100}%`,
      height: `${(sh / im.height) * 100}%`,
    });
  }
  refresh();
}

// Resizes the frame around its middle.
function zoomCrop(zoom) {
  const [w0, h0] = cropSize();
  crop.zoom = Math.min(MAX_ZOOM, Math.max(1, zoom));
  const [w1, h1] = cropSize();
  moveCrop(crop.x + (w0 - w1) / 2, crop.y + (h0 - h1) / 2);
}

// Resizes the frame from one corner. The opposite corner stays where it is.
function dragCorner(corner, px, py) {
  const im = images.photo;
  const [sw, sh] = cropSize();
  const right = corner.includes("e"), down = corner.includes("s");
  const ax = right ? crop.x : crop.x + sw, ay = down ? crop.y : crop.y + sh;
  const [largest] = cropSize(1);
  const ratio = PHOTO.w / PHOTO.h;
  const room = Math.min(largest, right ? im.width - ax : ax, (down ? im.height - ay : ay) * ratio);
  const wanted = Math.max(right ? px - ax : ax - px, (down ? py - ay : ay - py) * ratio);
  const w = Math.min(room, Math.max(largest / MAX_ZOOM, wanted));
  crop.zoom = largest / w;
  moveCrop(right ? ax : ax - w, down ? ay : ay - w / ratio);
}

function resetCrop() {
  crop.zoom = 1;
  const [sw, sh] = cropSize();
  moveCrop((images.photo.width - sw) / 2, (images.photo.height - sh) / 3); // faces are usually above the middle
}

// Shows the whole photo as large as the screen allows.
function sizeCropper() {
  const im = images.photo;
  if (!im || !$("cropper").open) return;
  const k = Math.min(Math.min(innerWidth - 64, 640) / im.width, Math.max(160, Math.min(innerHeight - 300, 680)) / im.height);
  const c = $("crop");
  c.style.width = `${Math.round(im.width * k)}px`;
  c.style.height = `${Math.round(im.height * k)}px`;
  const sharp = Math.min(1, k * (window.devicePixelRatio || 1));
  c.width = Math.round(im.width * sharp);
  c.height = Math.round(im.height * sharp);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(im, 0, 0, c.width, c.height);
}

function openCropper() {
  if (!$("cropper").open) $("cropper").showModal();
  sizeCropper();
}

// Drag the frame to move it, or a corner to resize it. Two fingers resize it as well.
function setUpCrop() {
  const stage = $("stage");
  const fingers = new Map();
  let corner = null;
  const grip = () => {
    const p = [...fingers.values()];
    return {
      x: p.reduce((sum, q) => sum + q[0], 0) / p.length,
      y: p.reduce((sum, q) => sum + q[1], 0) / p.length,
      apart: p.length > 1 ? Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) : 0,
    };
  };
  stage.addEventListener("pointerdown", (e) => {
    stage.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    corner = fingers.size === 1 ? e.target.dataset.corner || null : null;
  });
  stage.addEventListener("pointermove", (e) => {
    if (!fingers.has(e.pointerId) || !images.photo) return;
    const before = grip();
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    const now = grip();
    const box = $("crop").getBoundingClientRect();
    const k = images.photo.width / box.width; // photo pixels in one screen pixel
    if (corner) {
      dragCorner(corner, (now.x - box.left) * k, (now.y - box.top) * k);
      return;
    }
    if (before.apart && now.apart) zoomCrop(crop.zoom * (before.apart / now.apart)); // the frame follows the fingers
    moveCrop(crop.x + (now.x - before.x) * k, crop.y + (now.y - before.y) * k);
  });
  for (const end of ["pointerup", "pointercancel"]) stage.addEventListener(end, (e) => {
    fingers.delete(e.pointerId);
    corner = null;
  });
  $("frame").addEventListener("keydown", (e) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    const [sw, sh] = cropSize();
    if (step) moveCrop(crop.x + step[0] * sw * 0.02, crop.y + step[1] * sh * 0.02);
    else if (e.key === "+" || e.key === "=") zoomCrop(crop.zoom / 1.05);
    else if (e.key === "-") zoomCrop(crop.zoom * 1.05);
    else return;
    e.preventDefault();
  });
  $("photo-crop").addEventListener("click", openCropper);
  $("crop-reset").addEventListener("click", resetCrop);
  $("crop-done").addEventListener("click", () => $("cropper").close());
  window.addEventListener("resize", sizeCropper);
}

async function choosePhoto() {
  const file = $("photo").files[0];
  if (!file) return;
  clearNote("photo");
  try {
    images.photo = await readFile(file, 2400);
    $("photo-remove").hidden = $("photo-crop").hidden = false;
    resetCrop();
    openCropper();
  } catch {
    removePhoto();
    note("photo", "That file can't be opened. Choose a JPG or PNG photo.", true);
  }
  refresh();
}

function removePhoto() {
  images.photo = null;
  $("photo").value = "";
  $("photo-remove").hidden = $("photo-crop").hidden = true;
  clearNote("photo");
  refresh();
}

async function chooseInk(id) {
  const file = $(id).files[0];
  if (!file) return;
  clearNote(id);
  let ink;
  try {
    ink = liftInk(await readFile(file, INK_SIZE));
  } catch (e) {
    $(id).value = "";
    note(id, e.message === "no ink"
      ? "No stamp was found in that picture. Try a clearer one on white paper."
      : "That file can't be opened. Choose a JPG or PNG picture.", true);
    return;
  }
  images[id] = asPrinted(id, ink);
  $(`${id}-remove`).hidden = false;
  try {
    localStorage.setItem(STORE + id, ink.toDataURL("image/png"));
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); // ask the phone not to clear it
    note(id, "Saved in this browser.");
  } catch {
    note(id, "Added for now, but this browser can't save it. You'll need to choose it again next time.", true);
  }
  $(id).value = "";
  refresh();
}

function removeInk(id) {
  images[id] = null;
  try { localStorage.removeItem(STORE + id); } catch { /* storage is off, so nothing was saved */ }
  $(`${id}-remove`).hidden = true;
  clearNote(id);
  note(id, "Removed from this browser.");
  refresh();
}

async function restoreInk(id) {
  try {
    const saved = localStorage.getItem(STORE + id);
    if (!saved) return;
    images[id] = asPrinted(id, await loadImage(saved));
    $(`${id}-remove`).hidden = false;
    note(id, "Saved in this browser.");
  } catch { /* storage is off, or the saved picture is damaged: start without it */ }
}

// ---------- Downloads ----------
const toBlob = (canvas, type, quality) =>
  new Promise((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error("no image"))), type, quality));

// A one-page A4 PDF that holds the page as a single JPEG picture.
async function makePdf(canvas, title, quality) {
  const jpeg = new Uint8Array(await (await toBlob(canvas, "image/jpeg", quality)).arrayBuffer());
  const [w, h] = [595.276, 841.89];
  const draw = `q ${w} 0 0 ${h} 0 0 cm /Im0 Do Q`;
  const hex = [..."\uFEFF" + title].map((ch) =>
    Array.from({ length: ch.length }, (_, i) => ch.charCodeAt(i).toString(16).padStart(4, "0")).join("")).join("");
  const objects = [
    ["<< /Type /Catalog /Pages 2 0 R >>"],
    ["<< /Type /Pages /Kids [3 0 R] /Count 1 >>"],
    [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`],
    [`<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`, jpeg, "\nendstream"],
    [`<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`],
    [`<< /Title <${hex}> >>`],
  ];
  const parts = [];
  const offsets = [];
  let size = 0;
  const add = (p) => {
    const bytes = typeof p === "string" ? new TextEncoder().encode(p) : p;
    parts.push(bytes);
    size += bytes.length;
  };
  add("%PDF-1.4\n");
  objects.forEach((body, i) => {
    offsets.push(size);
    add(`${i + 1} 0 obj\n`);
    body.forEach(add);
    add("\nendobj\n");
  });
  const xref = size;
  add(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`);
  offsets.forEach((o) => add(`${String(o).padStart(10, "0")} 00000 n \n`));
  add(`trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts, { type: "application/pdf" });
}

// Phones get the share sheet, which can save, print or send the file. Computers get a normal download.
function canShare(file) {
  return matchMedia("(pointer: coarse)").matches && !!navigator.canShare && navigator.canShare({ files: [file] });
}

async function makeFile(format, s, title, dpi, quality) {
  const scale = dpi / 25.4;
  if (format === "pdf") {
    const [page, ctx] = canvasOf(PAGE.w, PAGE.h, scale);
    drawCertificate(ctx, scale, PAGE.left, PAGE.top, s);
    return makePdf(page, title, quality);
  }
  const [cert, ctx] = canvasOf(CERT.w + 2 * MARGIN, CERT.h + 2 * MARGIN, scale);
  drawCertificate(ctx, scale, MARGIN, MARGIN, s);
  return toBlob(cert, format === "png" ? "image/png" : "image/jpeg", quality);
}

// Finds the best quality that is still under the size limit.
async function makeSmallFile(format, s, title) {
  const settings = [[250, 0.85], [220, 0.85], [220, 0.75], [200, 0.75], [180, 0.7], [160, 0.7], [150, 0.6], [120, 0.5]]; // best first
  let low = 0, high = settings.length - 1, best = null;
  while (low <= high) {
    const mid = (low + high) >> 1;
    const blob = await makeFile(format, s, title, ...settings[mid]);
    if (blob.size <= SMALL_FILE) { best = blob; high = mid - 1; } else low = mid + 1;
  }
  if (!best) throw new Error("too large");
  return best;
}

async function download(format) {
  if (!$("form").reportValidity()) return;
  const s = student();
  const title = `Bonafide - ${s.name}`;
  let blob;
  try {
    blob = $("small").checked ? await makeSmallFile(format, s, title) : await makeFile(format, s, title, DPI, 0.93);
  } catch {
    note("status", "The file couldn't be made. Close other tabs and try again.", true);
    return;
  }
  const file = new File([blob], `${title.replace(/[\\/:*?"<>|]/g, " ").replace(/[\s.]+$/, "")}.${format}`, { type: blob.type });
  if (canShare(file)) {
    try {
      await navigator.share({ files: [file] });
      $("status").textContent = "";
      return;
    } catch (e) {
      if (e.name === "AbortError") return; // the share sheet was closed on purpose
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  note("status", `Downloaded ${a.download} (${Math.round(file.size / 1000)} KB)`);
}

function nextStudent() {
  for (const id of ["title", "name", "appid"]) $(id).value = "";
  removePhoto();
  $("status").textContent = "";
  $("title").focus();
}

// ---------- Start ----------
const today = new Date();
$("date").value = [today.getFullYear(), today.getMonth() + 1, today.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
const start = today.getFullYear() - (today.getMonth() < 5 ? 1 : 0); // a new academic year starts in June
const academicYears = [];
for (let y = start - 3; y <= Math.max(LAST_ACADEMIC_YEAR, start + 1); y++) academicYears.push(`${y}-${y + 1}`);
fill($("academic"), academicYears, `${start}-${start + 1}`);
fill($("program"), Object.keys(YEARS), "Diploma");
fillLists();
$("program").addEventListener("input", fillLists);

$("form").addEventListener("submit", (e) => e.preventDefault());
$("form").addEventListener("input", (e) => {
  if (e.target.type !== "file") { $("status").textContent = ""; refresh(); }
});
$("photo").addEventListener("change", choosePhoto);
$("photo-remove").addEventListener("click", removePhoto);
setUpCrop();
for (const id of ["seal", "stamp"]) {
  $(id).addEventListener("change", () => chooseInk(id));
  $(`${id}-remove`).addEventListener("click", () => removeInk(id));
}
document.querySelectorAll("[data-format]").forEach((b) => b.addEventListener("click", () => download(b.dataset.format)));
$("next").addEventListener("click", nextStudent);
$("small").addEventListener("change", () => {
  document.querySelector('[data-format="png"]').hidden = $("small").checked; // a PNG can't be made small enough
  $("status").textContent = "";
});
if (canShare(new File(["x"], "x.pdf", { type: "application/pdf" }))) {
  document.querySelector('[data-format="pdf"]').textContent = "Save or share PDF";
}

refresh();
loadImage(LOGO).then((im) => { images.logo = im; refresh(); });
Promise.all(["seal", "stamp"].map(restoreInk)).then(refresh);
