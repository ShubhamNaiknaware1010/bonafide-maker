"use strict";

// Locks the seal and stamp with a password, so that they can be stored on a public website.
// AES-256-GCM, with a key made by PBKDF2 from the ID and a password of four random words.
const ROUNDS = 600000;
const UNLOCKED = STORE + "unlocked"; // remembers which lock was opened on this phone

const toText = (bytes) => btoa(Array.from(new Uint8Array(bytes), (b) => String.fromCharCode(b)).join(""));
const toBytes = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
const tidy = (text) => text.toLowerCase().replace(/[^a-z0-9]/g, "");
const secret = (id, password) => `${tidy(id)}:${tidy(password)}`;

async function keyFrom(password, salt, rounds) {
  const raw = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: rounds }, raw,
    { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

function newPassword() {
  return Array.from(crypto.getRandomValues(new Uint16Array(4)), (n) => WORDS[n % 2048]).join("-");
}

async function lockPictures(pictures, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await keyFrom(password, salt, ROUNDS);
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(JSON.stringify(pictures)));
  return { rounds: ROUNDS, salt: toText(salt), iv: toText(iv), data: toText(data) };
}

async function openLock(lock, password) {
  const key = await keyFrom(password, toBytes(lock.salt), lock.rounds);
  const data = await crypto.subtle.decrypt({ name: "AES-GCM", iv: toBytes(lock.iv) }, key, toBytes(lock.data));
  return JSON.parse(new TextDecoder().decode(data));
}

const remembered = (key) => { try { return localStorage.getItem(key); } catch { return null; } };

function showApp() {
  $("unlock").hidden = true;
  $("app").hidden = false;
  $("log-out").hidden = !LOCKED;
  refresh();
}

// ---------- Log in once on each phone or computer ----------
if (LOCKED && remembered(UNLOCKED) !== LOCKED.salt) {
  $("unlock").hidden = false;
  $("password").focus();
} else {
  showApp();
}

$("show-password").addEventListener("change", () => {
  $("password").type = $("show-password").checked ? "text" : "password";
});

$("log-out").addEventListener("click", () => {
  for (const key of [STORE + "seal", STORE + "stamp", UNLOCKED]) localStorage.removeItem(key);
  location.reload();
});

$("unlock").addEventListener("submit", async (e) => {
  e.preventDefault();
  const button = $("unlock").querySelector("button");
  button.disabled = true;
  note("unlock", "Checking…");
  try {
    const pictures = await openLock(LOCKED, secret($("login-id").value, $("password").value));
    for (const id of ["seal", "stamp"]) {
      if (!pictures[id]) continue;
      images[id] = asPrinted(id, await loadImage(pictures[id]));
      $(`${id}-remove`).hidden = false;
      clearNote(id);
    }
    showApp();
    try {
      for (const id of ["seal", "stamp"]) if (pictures[id]) {
        localStorage.setItem(STORE + id, pictures[id]);
        note(id, "Saved in this browser.");
      }
      localStorage.setItem(UNLOCKED, LOCKED.salt);
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
    } catch { /* storage is off, so the password is needed again next time */ }
  } catch {
    note("unlock", "That ID or password didn't work. Check them and try again.", true);
  }
  $("password").value = "";
  button.disabled = false;
});

// ---------- On this Mac only: make the locked file ----------
if (["127.0.0.1", "localhost"].includes(location.hostname)) {
  const words = document.createElement("script");
  words.src = "words.js";
  words.onload = () => { $("lock-tools").hidden = false; };
  document.body.append(words);
}

$("lock").addEventListener("click", async () => {
  const pictures = {};
  for (const id of ["seal", "stamp"]) if (remembered(STORE + id)) pictures[id] = remembered(STORE + id);
  if (!pictures.seal || !pictures.stamp) {
    note("lock", "Choose the seal and the stamp first.", true);
    return;
  }
  const password = newPassword();
  const lock = await lockPictures(pictures, secret(LOGIN_ID, password));
  const text = `// The locked seal and stamp. Nobody can open this without the password.\nconst LOCKED = ${JSON.stringify(lock)};\n`;
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type: "text/javascript" }));
  link.download = "locked.js";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  $("new-password").textContent = password;
  $("new-password").hidden = false;
  note("lock", `The ID is ${LOGIN_ID} and this is your password. Write it down now: it is shown only once. The locked pictures were saved as locked.js in your downloads.`);
});
