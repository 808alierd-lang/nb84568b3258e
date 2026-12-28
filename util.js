export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, '$1<em>$2</em>');
export const plain = s => String(s ?? '').replace(/\*\*(.+?)\*\*/g, '$1').replace(/\*(.+?)\*/g, '$1');
export function shuffle(a) { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [r[i], r[k]] = [r[k], r[i]]; } return r; }
export const norm = s => String(s ?? '').replace(/\*\*|\*/g, '').trim().toLocaleLowerCase('en').replace(/\s+/g, ' ').replace(/[.,;:!?]+$/, '');
export const words = s => (String(s || '').trim().match(/\S+/g) || []).length;
export const mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
// Paragraphs: blank lines split them. Used by the long-form (v2) sections.
export const paras = (s, cls = '') => String(s ?? '').split(/\n{2,}/).filter(x => x.trim()).map(x => `<p${cls ? ` class="${cls}"` : ''}>${inline(x.trim())}</p>`).join('');
// [21, 22, 25] → "21–22, 25"
export const ranges = a => { const out = []; for (let i = 0; i < a.length; i++) { let k = i; while (k + 1 < a.length && a[k + 1] === a[k] + 1) k++; out.push(k > i ? `${a[i]}–${a[k]}` : `${a[i]}`); i = k; } return out.join(', '); };
// Where a passage comes from: lecture slides (by number), the lecture itself, or another course document.
export const srcLine = src => { if (!src) return ''; const p = []; if (src.slides?.length) p.push(`Slayt ${ranges(src.slides)}`); if (src.transcript) p.push('ders anlatımı'); if (src.other_tr) p.push(src.other_tr); return p.join(' · '); };
