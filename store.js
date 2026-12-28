// Notes and progress live on the phone: IndexedDB first, localStorage as a mirror. Nothing leaves the device.
const DB = 'afe-ucak', STORE = 'kv', LS = 'afe-ucak.v1';
export const today = () => new Date().toLocaleDateString('en-CA');

const blank = () => ({
  v: 1, created: new Date().toISOString(), saved: 0,
  settings: { theme: 'auto', rate: 1, en: false },
  notes: {}, explain: {}, read: {}, checks: {}, quiz: {}, missed: {}, srs: {}, apply: {}, seminar: {}, audio: {}, weekNote: {}, short: {}, time: {}, last: null,
});
export let S = blank();
let db = null;

function open() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
const idbGet = k => new Promise((res, rej) => { const r = db.transaction(STORE).objectStore(STORE).get(k); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const idbPut = (k, v) => new Promise((res, rej) => { const t = db.transaction(STORE, 'readwrite'); t.objectStore(STORE).put(v, k); t.oncomplete = res; t.onerror = () => rej(t.error); });

export async function load() {
  let a = null, b = null;
  try { db = await open(); a = await idbGet('state'); } catch { db = null; }
  try { b = JSON.parse(localStorage.getItem(LS) || 'null'); } catch { /* ignore */ }
  const pick = [a, b].filter(Boolean).sort((x, y) => (y.saved || 0) - (x.saved || 0))[0];
  if (pick) S = Object.assign(blank(), pick, { settings: Object.assign(blank().settings, pick.settings) });
  try { if (navigator.storage?.persist) S._persisted = await navigator.storage.persist(); } catch { /* ignore */ }
  return S;
}

let timer = null, storeOk = true;
export const storageOk = () => storeOk;
export async function flush() {
  clearTimeout(timer); timer = null;
  S.saved = Date.now();
  const { _persisted, ...plain } = S;
  let ok = false;
  try { if (db) { await idbPut('state', plain); ok = true; } } catch { /* fall through */ }
  try { localStorage.setItem(LS, JSON.stringify(plain)); ok = true; } catch { /* quota */ }
  storeOk = ok;
}
export function save() { if (!timer) timer = setTimeout(flush, 350); }
addEventListener('pagehide', () => { if (timer) flush(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && timer) flush(); });

// ---------- spaced repetition (same SM-2 as AFE Study, so the entries import cleanly) ----------
const ymd = d => d.toLocaleDateString('en-CA');
export function review(key, q) {
  const c = S.srs[key] ?? { ef: 2.5, reps: 0, interval: 0, due: today(), last: null, lapses: 0 };
  if (q < 3) { c.reps = 0; c.interval = 1; c.lapses = (c.lapses || 0) + 1; }
  else { c.reps += 1; c.interval = c.reps === 1 ? 1 : c.reps === 2 ? (q === 3 ? 4 : 6) : Math.round(c.interval * c.ef * (q === 3 ? 0.8 : q === 5 ? 1.3 : 1)); }
  c.ef = Math.max(1.3, c.ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
  const d = new Date(); d.setDate(d.getDate() + c.interval);
  c.due = ymd(d); c.last = today(); c.q = q;
  S.srs[key] = c; save();
  return c;
}
export function addTime(sec) { const d = today(); S.time[d] = (S.time[d] || 0) + sec; }
export const exportPayload = () => { const { _persisted, ...state } = S; return { app: 'afe-ucak', version: 1, module: 'cb', exported: new Date().toISOString(), state }; };
