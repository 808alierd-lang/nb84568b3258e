// Diagrams from the content's "visual" objects, drawn with plain HTML/CSS so they stay sharp and readable on a phone.
import { esc, inline } from './util.js';
const note = s => s.note_tr || s.note || '';
const legend = items => `<ol class="vlegend">${items.map(s => `<li><b>${esc(s.label)}</b>${note(s) ? `<span>${inline(note(s))}</span>` : ''}</li>`).join('')}</ol>`;

const R = {
  table: v => `<div class="vtable"><table><thead><tr>${v.columns.map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${v.rows.map(r => `<tr>${r.map((c, i) => i === 0 ? `<th>${inline(c)}</th>` : `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  flow: v => `<ol class="vflow">${v.steps.map((s, i) => `<li><i>${i + 1}</i><div><b>${esc(s.label)}</b>${note(s) ? `<span>${inline(note(s))}</span>` : ''}</div></li>`).join('')}</ol>`,
  cycle: v => R.flow(v) + `<p class="vloop">↻ Son adım ilk adıma geri döner</p>`,
  pyramid: v => `<div class="vpyr">${v.levels.map((l, i) => `<div style="width:${52 + (48 * i) / Math.max(1, v.levels.length - 1)}%"><b>${esc(l.label)}</b></div>`).join('')}</div>${legend(v.levels)}`,
  matrix: v => `<div class="vmatrix"><span class="vy">${esc(v.y.label)}</span><div class="vgrid"><span class="vcol">${esc(v.x.low)}</span><span class="vcol">${esc(v.x.high)}</span>
    <span class="vrow">${esc(v.y.high)}</span>${v.cells.slice(0, 2).map(c => `<div><b>${esc(c.label)}</b><span>${inline(note(c))}</span></div>`).join('')}
    <span class="vrow">${esc(v.y.low)}</span>${v.cells.slice(2, 4).map(c => `<div><b>${esc(c.label)}</b><span>${inline(note(c))}</span></div>`).join('')}</div><span class="vx">${esc(v.x.label)}</span></div>`,
  hub: v => `<div class="vhub"><div class="vcenter">${esc(v.center)}</div><ul>${v.nodes.map(n => `<li><b>${esc(n.label)}</b>${note(n) ? `<span>${inline(note(n))}</span>` : ''}</li>`).join('')}</ul></div>`,
  venn: v => `<div class="vvenn"><div class="vset"><b>${esc(v.sets[0].label)}</b></div><div class="vmid">${esc(v.center || '')}</div><div class="vset"><b>${esc(v.sets[1].label)}</b></div></div>${legend(v.sets)}`,
  spectrum: v => `<div class="vspec"><div class="vbar">${v.points.map(p => `<i style="left:${Math.round(p.pos * 100)}%"></i>`).join('')}</div><div class="vends"><span>${esc(v.left)}</span><span>${esc(v.right)}</span></div></div>${legend(v.points)}`,
};
export function visual(v) {
  if (!v || !R[v.type]) return '';
  let body = '';
  try { body = R[v.type](v); } catch { return ''; }
  return `<figure class="visual v-${v.type}"><figcaption lang="en">${esc(v.title || '')}</figcaption>${body}</figure>`;
}

// Data tables (v2). A wide table is hard to read on a phone, so each one has two views:
// "Kart" (one card per row, the default from four columns up) and "Tablo" (a grid that scrolls sideways inside its own box).
export function dataTable(t, mode) {
  const cols = t.columns, m = mode === 'cards' || mode === 'grid' ? mode : (cols.length >= 4 ? 'cards' : 'grid');
  const cards = `<div class="tcards">${t.rows.map(r => `<article class="tcard"><h3>${inline(r[0])}</h3><dl>${r.slice(1).map((c, i) => c ? `<div><dt>${inline(cols[i + 1])}</dt><dd>${inline(c)}</dd></div>` : '').join('')}</dl></article>`).join('')}</div>`;
  const grid = `<div class="tgrid"><div class="tscroll"><table style="--cols:${cols.length}"><thead><tr>${cols.map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r => `<tr>${r.map((c, i) => i === 0 ? `<th>${inline(c)}</th>` : `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${cols.length > 2 ? '<p class="thint">Yana kaydırarak oku</p>' : ''}</div>`;
  return `<div class="dtable" data-mode="${m}" data-tid="${esc(t.id || '')}"><div class="seg tseg" role="group" aria-label="Görünüm"><button data-v="cards" class="${m === 'cards' ? 'on' : ''}">Kart</button><button data-v="grid" class="${m === 'grid' ? 'on' : ''}">Tablo</button></div>${cards}${grid}</div>`;
}
