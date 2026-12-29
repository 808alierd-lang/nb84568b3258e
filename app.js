// AFE Study · uçuş paketi (CB Week 2–11), v2. Offline-first, phone-first. No network calls except the pack's own files.
import { S, load, save, flush, review, addTime, today, exportPayload, storageOk } from './store.js';
import { esc, inline, shuffle, words, mmss, paras, srcLine, $, $$ } from './util.js';
import { visual, dataTable } from './vis.js';
import { renderQuestion } from './q.js';
import { examTab } from './exam.js';

let DATA = null, BUILD = null, XT = null; // XT: the exam tab
const view = $('#view'), topbar = $('#top'), tabs = $('#tabs');
const W = w => DATA.weeks.find(x => x.week === +w);
const cid = (w, c) => `${w}:${c.id}`;
const I = {
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>', go: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>', play: '<svg viewBox="0 0 24 24" class="fill"><path d="M8 5.5v13l11-6.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" class="fill"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>', home: '<svg viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/></svg>',
  repeat: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 0 1 13.7-5.6L20 8M20 4v4h-4M20 12a8 8 0 0 1-13.7 5.6L4 16M4 20v-4h4"/></svg>',
  note: '<svg viewBox="0 0 24 24"><path d="M5 4h10l4 4v12H5zM9 10h6M9 14h6"/></svg>', gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/></svg>',
  ear: '<svg viewBox="0 0 24 24"><path d="M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v6H5a1 1 0 0 1-1-1zM20 14h-3v6h2a1 1 0 0 0 1-1z"/></svg>',
  book: '<svg viewBox="0 0 24 24"><path d="M4 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6z"/></svg>',
  people: '<svg viewBox="0 0 24 24"><circle cx="9" cy="9" r="3"/><path d="M3 19a6 6 0 0 1 12 0M16 6.5a3 3 0 0 1 0 5.5M18 14.5a5.5 5.5 0 0 1 3 4.5"/></svg>',
  cards: '<svg viewBox="0 0 24 24"><rect x="4" y="7" width="13" height="12" rx="2"/><path d="M8 4h10a2 2 0 0 1 2 2v9"/></svg>',
  quiz: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 16.5v.2"/></svg>',
  pen: '<svg viewBox="0 0 24 24"><path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/></svg>', sum: '<svg viewBox="0 0 24 24"><path d="M6 5h12M6 10h12M6 15h8M6 20h5"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  table: '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 10h16M4 14.5h16M10 5v14"/></svg>',
  target: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".6"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>',
  link: '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1"/></svg>',
};

// ---------- progress ----------
const deepTopics = d => d.learn.filter(c => c.deep);
const aud = w => { const d = W(w), a = S.audio[w]; return a && d.audio && (a.b == null || a.b === d.audio.bytes) ? a : null; };
// reading time of a week's topics (minutes) and the plan card that is honest about it
const span = () => `Week ${DATA.weeks[0].week}–${DATA.weeks[DATA.weeks.length - 1].week}`;
const semOn = d => d.seminar.hasCase || d.seminar.likely.length > 0 || d.seminar.lecture_ideas.length > 0;
const readMin = d => d.learn.reduce((n, c) => n + (c.deep?.min || 3), 0);
const hm = m => { m = Math.round(m / 15) * 15; const h = Math.floor(m / 60), r = m % 60; return h ? `${h} saat${r ? ` ${r} dk` : ''}` : `${r} dk`; };
function planHtml() {
  const deep = DATA.weeks.filter(d => d.v2);
  if (!deep.length) return `<ol><li><b>35 dk</b> Konuları oku, her konuya kısa not al.</li><li><b>10 dk</b> “Kendi cümlenle anlat”: yaz ya da klavyedeki mikrofonla söyle.</li><li><b>15 dk</b> Kartlar ve hafta quizi.</li><li><b>10 dk</b> Seminer özü ve sınav sorusu planı.</li><li><b>Dinlenirken</b> haftanın sesli özetini dinle.</li></ol>`;
  const full = deep.reduce((n, d) => n + readMin(d) + d.learn.length * 4 + 30, 0) / deep.length;
  return `${XT?.on() ? '<p><b>Sınava çalışıyorsan</b> doğrudan <a href="#/x">Sınav sekmesinden</a> git: kendi başına yeter ve en olası konudan başlar. Aşağıdaki plan, haftaları baştan sona çalışmak isteyenler için.</p>' : ''}<p><b>Tam yol</b> (derin anlatımlı bir hafta yaklaşık ${hm(full)}):</p>
    <ol><li>Konuları sırayla oku: kısa özet, sonra beş bölüm. Her konuda en az bir not al.</li><li>Konu bitince “Kendi cümlenle anlat” ve konu quizi.</li><li>Tablolara bak; bir sınav sorusunu planla, model iskeletle karşılaştır.</li><li>Kartlar ve hafta quizi.</li></ol>
    <p><b>Kısa yol</b> (hafta başına yaklaşık 1 saat): her konuda yalnız <b>1 Tanım</b> ve <b>4 Eleştiri</b> bölümlerini oku, özet tabloya bak, konu quizlerini karışık çöz, bir sınav sorusunu planla.</p>
    <p>Dinlenirken haftanın sesli özetini dinle. Son 20 dakikada <a href="#/review">hata listeni</a>, özet tablolarını ve zorlandığın kartları tekrar et.</p>`;
}
// what goes to the Mac: the state plus how many cards per week AFE Study also has (the rest exist only here)
const payload = () => ({ ...exportPayload(), exam: { prac: (XT?.notes() || []).map(({ t, p }) => ({ id: t.id, title: t.title_tr, q: t.practice.q, text: p.text })), runs: (XT?.runs() || []).map(r => ({ done: r.done, mins: r.mins, used: r.used, items: r.qs.map(id => ({ q: r.q[id], text: r.text[id] || '' })) })) }, base: { weeks: DATA.weeks.filter(d => d.in_afe !== false).map(d => d.week), cards: Object.fromEntries(DATA.weeks.map(d => [d.week, d.cards_v1 ?? d.flashcards.length])), topics: Object.fromEntries(DATA.weeks.map(d => [d.week, d.topics_v1 ?? d.learn.map(c => c.id)])) } });
const examState = (w, x) => (x.legacy ? S.apply[w] : S.exam[x.id]) || { text: '', outline: false, ticks: [] };
const examDone = (w, x) => { const st = examState(w, x); return words(st.text) >= 30 || !!st.outline; };
function prog(w) {
  const d = W(w), n = d.learn.length;
  const read = d.learn.filter(c => S.read[cid(w, c)]).length;
  const expl = d.learn.filter(c => (S.explain[cid(w, c)]?.text || '').trim()).length;
  const flash = d.flashcards.filter((_, i) => S.srs[`${w}:${i}`]).length;
  const qz = S.quiz[w], a = aud(w);
  const au = d.audio ? (a?.done ? 1 : Math.min(1, (a?.pos || 0) / d.audio.seconds)) : null;
  const ap = d.exam ? d.exam.filter(x => examDone(w, x)).length / d.exam.length : (words(S.apply[w]?.text) >= 30 || S.apply[w]?.outline ? 1 : 0);
  const tops = deepTopics(d);
  const tq = tops.length ? tops.reduce((s, c) => { const r = S.tq[cid(w, c)]; return s + (r ? r.best / r.n : 0); }, 0) / tops.length : 0;
  const tq_n = tops.filter(c => S.tq[cid(w, c)]).length;
  const parts = { read: read / n, expl: expl / n, flash: flash / d.flashcards.length, quiz: qz ? Math.min(1, qz.best / (qz.n || d.quiz.length)) : 0, sem: S.seminar[w] || !semOn(d) ? 1 : 0, apply: ap, tq, tab: S.tabs[w] ? 1 : 0 };
  const pct = d.v2
    ? parts.read * .25 + parts.expl * .15 + parts.tq * .2 + parts.flash * .1 + parts.quiz * .1 + parts.apply * .08 + parts.tab * .04 + parts.sem * .04 + (au == null ? .04 * parts.read : au * .04)
    : parts.read * .3 + parts.expl * .2 + parts.flash * .15 + parts.quiz * .2 + parts.sem * .05 + parts.apply * .05 + (au == null ? .05 * parts.read : au * .05);
  return { ...parts, audio: au, pct: Math.round(pct * 100), read_n: read, expl_n: expl, flash_n: flash, tq_n, tq_total: tops.length, n };
}
function slides(w) {
  const d = W(w), out = [];
  d.learn.forEach((c, i) => { out.push({ kind: 'card', i }); d.checks.forEach((ch, ci) => { if (ch.after === i + 1) out.push({ kind: 'check', ci }); }); });
  return out;
}
const slideIndex = (w, c) => slides(w).findIndex(s => s.kind === 'card' && W(w).learn[s.i] === c);
function nextStep(w) {
  const d = W(w), p = prog(w), sl = slides(w);
  const firstUnread = sl.findIndex(s => s.kind === 'card' ? !S.read[cid(w, d.learn[s.i])] : d.checks[s.ci].questions.some((_, qi) => S.checks[`${w}:${s.ci}-${qi}`] == null));
  if (firstUnread >= 0) return { href: `#/w/${w}/c/${firstUnread}`, label: p.read_n ? 'Konulara devam et' : 'Konulara başla' };
  if (p.tq_total && p.tq_n < p.tq_total) return { href: `#/w/${w}/tq`, label: 'Konu quizlerini çöz' };
  if (p.flash < 1) return { href: `#/w/${w}/flash`, label: 'Kartları çalış' };
  if (d.tables && !S.tabs[w]) return { href: `#/w/${w}/tab`, label: 'Tablolara bak' };
  if (!S.quiz[w]) return { href: `#/w/${w}/quiz`, label: 'Hafta quizini çöz' };
  if (!S.seminar[w] && semOn(d)) return { href: `#/w/${w}/sem`, label: d.seminar.hasCase ? 'Seminer özünü oku' : 'Ders özünü oku' };
  if (p.apply < 1) return { href: d.exam ? `#/w/${w}/exam` : `#/w/${w}/apply`, label: d.exam ? 'Sınav sorularını planla' : 'Sınav sorusunu planla' };
  return null;
}
const ring = (pct, size = 52) => { const r = 20, c = 2 * Math.PI * r; return `<span class="ring" style="--s:${size}px"><svg viewBox="0 0 48 48"><circle class="tr" cx="24" cy="24" r="${r}"/><circle class="rb" cx="24" cy="24" r="${r}" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct / 100)}"/></svg><b>${pct >= 100 ? I.check : pct + '<small>%</small>'}</b></span>`; };
const missedCount = () => Object.keys(S.missed).length;
const hardCards = () => Object.keys(S.srs).filter(k => cardOf(k)).filter(k => S.srs[k].lapses > 0 && (S.srs[k].q ?? 0) < 4 || S.srs[k].q === 3);

// ---------- views ----------
const V = {};
function newsHtml() {
  const r = DATA.release;
  if (!r?.title_tr || S.rel === r.label) return '';
  const d = r.showcase && W(r.showcase.w), c = d?.learn.find(x => x.id === r.showcase.id);
  return `<section class="news" id="news"><p class="eyebrow">Güncellendi · sürüm ${esc(r.label)}</p><h2>${inline(r.title_tr)}</h2><ul class="bul">${(r.items_tr || []).map(x => `<li>${inline(x)}</li>`).join('')}</ul>
    ${c || r.showcase?.href ? `<a class="btn primary wide" href="${r.showcase.href || `#/w/${d.week}/c/${slideIndex(d.week, c)}`}" id="newsgo">${esc(r.showcase.label_tr || 'En iyi örneği aç')}${I.go}</a>` : ''}<button class="btn ghost wide" id="newsok">Tamam, gördüm</button></section>`;
}
V.home = () => {
  const total = Math.round(DATA.weeks.reduce((a, d) => a + prog(d.week).pct, 0) / DATA.weeks.length);
  const cur = DATA.weeks.find(d => nextStep(d.week)) || DATA.weeks[0];
  const ns = nextStep(cur.week);
  const mins = Math.round(Object.values(S.time).reduce((a, b) => a + b, 0) / 60);
  return {
    tab: 'home',
    html: `<header class="hero"><div><p class="eyebrow">Uçuş paketi · ${span()}</p><h1>Consumer Behaviour</h1><p class="sub">${mins ? `${mins} dk çalıştın · ` : ''}%${total} tamam</p></div>${ring(total, 64)}</header>
    <a class="status" href="#/settings" id="offstat"></a>
    ${newsHtml()}
    ${ns ? `<a class="cta" href="${ns.href}"><span><small>Sıradaki · Week ${cur.week}</small><b>${ns.label}</b></span>${I.go}</a>` : `<div class="cta done"><span><small>Hepsi tamam</small><b>Hata listeni ve notlarını gözden geçir</b></span></div>`}
    <h2 class="sec">Haftalar</h2>
    <div class="weeks">${DATA.weeks.map(d => { const p = prog(d.week); return `<a class="wk" href="#/w/${d.week}">${ring(p.pct)}<span><small>Week ${d.week}${d.v2 ? `<mark>${d.labels ? 'sınav hazırlığı' : 'derin anlatım'}</mark>` : DATA.weeks.some(x => x.v2) ? '<mark class="lite">kısa sürüm</mark>' : ''}</small><b lang="en">${esc(d.title)}</b><em>${esc(d.title_tr)}</em></span>${I.go}</a>`; }).join('')}</div>
    <details class="plan"><summary>Uçuş için plan</summary>${planHtml()}</details>`,
    mount(root) {
      paintStatus();
      const seen = () => { S.rel = DATA.release.label; save(); };
      const ok = $('#newsok', root); if (ok) ok.onclick = () => { seen(); $('#news', root).remove(); };
      const go = $('#newsgo', root); if (go) go.onclick = seen;
    },
  };
};

V.week = w => {
  const d = W(w), p = prog(w), ns = nextStep(w), sl = slides(w), a = aud(w);
  const firstUnread = Math.max(0, sl.findIndex(s => s.kind === 'card' && !S.read[cid(w, d.learn[s.i])]));
  const row = (href, ic, title, sub, state, attrs = '') => `<a class="step${state === 'done' ? ' done' : ''}" href="${href}" ${attrs}><i>${ic}</i><span><b>${title}</b><em>${sub}</em></span><u>${state === 'done' ? I.check : state || ''}</u>${I.go}</a>`;
  const tqTotal = deepTopics(d).reduce((s, c) => s + c.deep.quiz.length, 0);
  const exDone = d.exam ? d.exam.filter(x => examDone(w, x)).length : 0;
  return {
    back: '#/', title: `Week ${w}`,
    html: `<header class="whead"><p class="eyebrow">Week ${w}</p><h1 lang="en">${esc(d.title)}</h1><p class="sub">${esc(d.title_tr)}</p><div class="bar"><i style="width:${p.pct}%"></i></div></header>
    <p class="lead">${inline(d.summary_tr)}</p>
    ${ns ? `<a class="cta" href="${ns.href}"><span><small>Sıradaki</small><b>${ns.label}</b></span>${I.go}</a>` : ''}
    <div class="steps">
      ${d.audio ? row('#', I.ear, 'Dinle', `Sesli özet · ${Math.round(d.audio.seconds / 60)} dk · İngilizce`, a?.done ? 'done' : a?.pos ? mmss(a.pos) : '', `data-audio="${w}"`) : ''}
      ${row(`#/w/${w}/c/${firstUnread}`, I.book, 'Konular', d.v2 ? `${d.learn.length} konu · ~${readMin(d)} dk okuma · not, kendi cümlenle anlat` : `${d.learn.length} konu · oku, not al, kendi cümlenle anlat`, p.read_n === p.n ? 'done' : `${p.read_n}/${p.n}`)}
      ${d.tables ? row(`#/w/${w}/tab`, I.table, 'Tablolar', `${d.tables.length} tablo · karşılaştırma, özet, haftalar arası bağ`, S.tabs[w] ? 'done' : '') : ''}
      ${tqTotal ? row(`#/w/${w}/tq`, I.target, 'Konu quizleri', `${tqTotal} soru · her konunun sonunda ya da buradan`, p.tq_n === p.tq_total ? 'done' : `${p.tq_n}/${p.tq_total}`) : ''}
      ${row(`#/w/${w}/flash`, I.cards, 'Kartlar', `${d.flashcards.length} terim · aralıklı tekrar`, p.flash >= 1 ? 'done' : `${p.flash_n}/${d.flashcards.length}`)}
      ${row(`#/w/${w}/quiz`, I.quiz, d.v2 ? 'Hafta quizi' : 'Quiz', `${d.quiz.length} karışık soru`, S.quiz[w] ? `${S.quiz[w].best}/${S.quiz[w].n || d.quiz.length}` : '')}
      ${semOn(d) ? row(`#/w/${w}/sem`, I.people, d.seminar.hasCase ? 'Seminer özü' : 'Ders özü', d.seminar.hasCase ? 'Vaka, söylenecek akıllı noktalar, olası sorular' : 'Ana fikirler ve olası sorular', S.seminar[w] ? 'done' : '') : ''}
      ${d.exam ? row(`#/w/${w}/exam`, I.pen, 'Sınav soruları', `${d.exam.length} soru · model cevap iskeleti, sık hatalar`, exDone === d.exam.length ? 'done' : `${exDone}/${d.exam.length}`) : row(`#/w/${w}/apply`, I.pen, 'Sınav sorusu', 'Sınav tipi soruyu planla', p.apply ? 'done' : '')}
      ${row(`#/w/${w}/sum`, I.sum, 'Hafta özetim', 'Notlarından ve cevaplarından kendiliğinden oluşur', '')}
    </div>`,
    mount(root) { $('[data-audio]', root)?.addEventListener('click', e => { e.preventDefault(); player.open(w, true); }); },
  };
};

const PROMPTS = [
  c => `Metne bakmadan: <strong>${esc(c.concept)}</strong> nedir? Bir arkadaşına anlatır gibi 3–4 cümleyle yaz ya da söyle.`,
  c => `<strong>${esc(c.concept)}</strong> konusunu kendi hayatından ya da bildiğin bir markadan örnekle anlat.`,
  c => `Sınavda <strong>${esc(c.concept)}</strong> sorulsa ilk üç cümlen ne olurdu? İngilizce terimleri kullan.`,
];
const LEVELS = ['', 'Henüz değil', 'Kısmen', 'Sağlam', 'Öğretebilirim'];
const SEC = { def: 'Tanım ve kaynak', how: 'Nasıl çalışır', ex: 'Marka örnekleri', crit: 'Eleştiri ve sınırlar', links: 'Bağlantılar' };
const SECSHORT = { def: 'Tanım', how: 'Mekanizma', ex: 'Örnekler', crit: 'Eleştiri', links: 'Bağlantılar' };
const secName = (d, k) => d.labels?.[k] || SEC[k], secShort = (d, k) => d.labels?.[k] || SECSHORT[k];
const srcHtml = (src, check = []) => `${srcLine(src) ? `<p class="src">Kaynak: ${esc(srcLine(src))}</p>` : ''}${check.map(x => `<p class="chk"><b>Kontrol et</b>${inline(x)}</p>`).join('')}`;

// The long-form part of a topic: five sections, each with its source, plus an optional small table.
function deepHtml(c, wk) {
  const d = c.deep;
  return `<nav class="toc" aria-label="Bölümler">${d.sections.map(s => `<button data-go="s-${s.k}">${esc(secShort(wk, s.k))}</button>`).join('')}</nav>
    ${d.sections.map((s, i) => `<section class="dsec" id="s-${s.k}"><h2><i>${i + 1}</i>${esc(secName(wk, s.k))}</h2>${paras(s.tr)}${s.en ? `<blockquote class="examdef" lang="en"><small lang="tr">${wk.labels ? 'İngilizce özü' : 'Sınavda yazabileceğin tanım'}</small><p>${inline(s.en)}</p></blockquote>` : ''}${srcHtml(s.src, s.check)}</section>`).join('')}
    ${d.table ? `<figure class="visual"><figcaption class="plain">${inline(d.table.title_tr)}</figcaption>${dataTable({ ...d.table, id: c.id + '-t' }, S.settings.tview[c.id + '-t'])}${srcHtml(d.table.src)}</figure>` : ''}`;
}

V.concept = (w, n) => {
  const d = W(w), sl = slides(w); n = Math.min(sl.length - 1, Math.max(0, +n));
  const s = sl[n], prev = n > 0 ? `#/w/${w}/c/${n - 1}` : null, next = n < sl.length - 1 ? `#/w/${w}/c/${n + 1}` : `#/w/${w}`;
  const dots = `<div class="dots">${sl.map((x, i) => `<i class="${i === n ? 'on' : ''}${x.kind === 'check' ? ' chk' : ''}${(x.kind === 'card' ? S.read[cid(w, d.learn[x.i])] : d.checks[x.ci].questions.every((_, qi) => S.checks[`${w}:${x.ci}-${qi}`] != null)) ? ' done' : ''}"></i>`).join('')}</div>`;
  const nav = (label = n < sl.length - 1 ? 'Sonraki' : 'Haftaya dön') => `<nav class="pager">${prev ? `<a class="btn ghost" href="${prev}">${I.back}Önceki</a>` : '<span></span>'}<a class="btn primary nextb" href="${next}">${label}${I.go}</a></nav>`;
  if (s.kind === 'check') {
    const ch = d.checks[s.ci];
    return {
      back: `#/w/${w}`, title: `Week ${w} · Ara kontrol`,
      html: `${dots}<header class="chead"><p class="eyebrow">Ara kontrol</p><h1>Az önce okuduklarını dene</h1></header>${ch.questions.map((_, qi) => `<div class="qhost" data-qi="${qi}"></div>`).join('')}${nav()}`,
      mount(root) {
        ch.questions.forEach((q, qi) => renderQuestion($(`[data-qi="${qi}"]`, root), q, { onDone: ok => { const k = `${w}:${s.ci}-${qi}`; if (S.checks[k] == null) S.checks[k] = ok; if (!ok) S.missed[`${w}:check:${s.ci}-${qi}`] = Date.now(); else delete S.missed[`${w}:check:${s.ci}-${qi}`]; save(); } }));
      },
    };
  }
  const c = d.learn[s.i], k = cid(w, c), ex = S.explain[k] || {}, tip = c.exam_tip, cm = c.common_mistake, dp = c.deep;
  const terms = dp ? dp.explain.must : c.key_terms, tq = dp ? S.tq[k] : null;
  return {
    back: `#/w/${w}`, title: `Week ${w} · Konu ${s.i + 1}/${d.learn.length}`,
    html: `${dots}<article class="card-read"><header class="chead"><p class="eyebrow">Konu ${s.i + 1} / ${d.learn.length}${dp?.min ? ` · okuma ~${dp.min} dk` : ''}</p><h1 lang="en">${esc(c.concept)}</h1>${dp?.authors ? `<p class="auth">${esc(dp.authors)}</p>` : ''}</header>
      <div class="reading" id="reading">
        ${dp ? '<p class="kicker">Kısa özet</p>' : ''}
        <p class="tr">${inline(c.tr)}</p>
        <button class="linkbtn" id="entoggle" aria-expanded="${!!S.settings.en}">English</button>
        <p class="en" id="entext" lang="en" ${S.settings.en ? '' : 'hidden'}>${inline(c.en)}</p>
        ${c.key_terms.length ? `<div class="terms" lang="en">${c.key_terms.map(t => `<span>${esc(t)}</span>`).join('')}</div>` : ''}
        ${visual(c.visual)}
        ${dp ? deepHtml(c, d) : (c.example ? `<aside class="box ex"><h4>Örnek${c.example.company ? ` · <span lang="en">${esc(c.example.company)}</span>` : ''}</h4><p>${inline(c.example.tr || c.example.en)}</p></aside>` : '')}
        ${tip ? `<aside class="box tip"><h4>Sınav ipucu</h4><p>${inline(tip.tr || tip.en)}</p></aside>` : ''}
        ${cm ? `<aside class="box warn"><h4>Sık yapılan hata</h4><p>${inline(cm.tr || cm.en)}</p></aside>` : ''}
      </div>
      <section class="work" id="explain"><h3>Kendi cümlenle anlat</h3><p class="prompt">${dp ? inline(dp.explain.task_tr) : PROMPTS[s.i % 3](c)}</p>
        <textarea class="note" id="ex" rows="5" placeholder="Yaz ya da klavyedeki mikrofona basıp söyle">${esc(ex.text || '')}</textarea>
        <div class="row"><span class="saved" id="exsaved"></span><button class="btn primary" id="cmp">Karşılaştır</button></div>
        <div id="cmpout"></div></section>
      <section class="work"><h3>Notum</h3><textarea class="note" id="nt" rows="3" placeholder="Bu konuda aklında kalsın istediğin şey">${esc(S.notes[k]?.text || '')}</textarea><div class="row"><span class="saved" id="ntsaved"></span></div></section>
      ${dp ? `<div class="steps"><a class="step" href="#/w/${w}/tq/${c.id}" id="tqgo"><i>${I.target}</i><span><b>Konu quizi</b><em>${dp.quiz.length} soru · okuduğunu hemen dene</em></span><u>${tq ? `${tq.best}/${tq.n}` : ''}</u>${I.go}</a></div>` : ''}
    </article>${nav()}`,
    mount(root) {
      const reading = $('#reading', root), exEl = $('#ex', root), ntEl = $('#nt', root);
      $('#entoggle', root).onclick = e => { S.settings.en = !S.settings.en; $('#entext', root).hidden = !S.settings.en; e.target.setAttribute('aria-expanded', S.settings.en); save(); };
      const stamp = id => { const el = $(id, root); el.textContent = 'Kaydedildi'; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 1400); };
      const grow = el => { el.style.height = 'auto'; el.style.height = Math.max(el.scrollHeight + 2, 96) + 'px'; };
      [exEl, ntEl].forEach(grow);
      exEl.addEventListener('focus', () => { if (!$('#cmpout', root).innerHTML) reading.classList.add('covered'); });
      reading.addEventListener('click', () => reading.classList.remove('covered'));
      exEl.oninput = () => { grow(exEl); S.explain[k] = { ...(S.explain[k] || {}), text: exEl.value, concept: c.concept, updated: new Date().toISOString() }; if (!exEl.value.trim() && !S.explain[k].level) delete S.explain[k]; save(); stamp('#exsaved'); };
      ntEl.oninput = () => { grow(ntEl); if (ntEl.value.trim()) S.notes[k] = { text: ntEl.value, concept: c.concept, updated: new Date().toISOString() }; else delete S.notes[k]; save(); stamp('#ntsaved'); };
      const compare = () => {
        reading.classList.remove('covered');
        const txt = exEl.value.toLocaleLowerCase('en');
        const hit = terms.map(t => ({ t, ok: txt.includes(t.toLocaleLowerCase('en')) }));
        const used = hit.filter(h => h.ok).length, lvl = S.explain[k]?.level || 0;
        $('#cmpout', root).innerHTML = `<div class="compare">
          ${terms.length ? `<h4>Anahtar terimler · ${used}/${hit.length} kullandın</h4><div class="terms check" lang="en">${hit.map(h => `<span class="${h.ok ? 'ok' : ''}">${h.ok ? I.check : ''}${esc(h.t)}</span>`).join('')}</div>` : ''}
          <h4>${dp ? 'Model cevap (İngilizce, sınav düzeyi)' : 'Dersin anlatımı (İngilizce)'}</h4><p class="en" lang="en">${inline(dp ? dp.explain.model_en : c.en)}</p>
          <h4>Kendine dürüst ol: ne kadar anladın?</h4><div class="levels">${[1, 2, 3, 4].map(l => `<button data-l="${l}" class="${lvl === l ? 'on' : ''}">${LEVELS[l]}</button>`).join('')}</div></div>`;
        $('.levels', root).onclick = e => { const b = e.target.closest('button'); if (!b) return; const l = +b.dataset.l; S.explain[k] = { ...(S.explain[k] || { text: exEl.value, concept: c.concept }), level: l, tries: (S.explain[k]?.tries || 0) + 1, updated: new Date().toISOString() }; save(); $$('.levels button', root).forEach(x => x.classList.toggle('on', x === b)); };
      };
      $('#cmp', root).onclick = compare;
      if (ex.level) compare();
      const markRead = () => { S.read[k] = S.read[k] || Date.now(); S.last = { w, n }; save(); };
      $('.nextb', root).addEventListener('click', markRead);
      $('#tqgo', root)?.addEventListener('click', markRead);
    },
  };
};

V.seminar = w => {
  const d = W(w), s = d.seminar;
  return {
    back: `#/w/${w}`, title: `Week ${w} · ${s.hasCase ? 'Seminer' : 'Ders özü'}`,
    html: `<header class="chead"><p class="eyebrow">${s.hasCase ? 'Seminer özü' : 'Ders özü'}</p><h1>${esc(s.title_tr || s.title)}</h1></header>${s.about_tr ? `<p class="lead">${inline(s.about_tr)}</p>` : ''}
    ${s.lecture_ideas.length ? `<h2 class="sec">Dersin ana fikirleri</h2><ul class="bul">${s.lecture_ideas.map(x => `<li>${inline(x.tr || x.en)}</li>`).join('')}</ul>` : ''}
    ${s.key_ideas.length ? `<h2 class="sec">Seminerin ana fikirleri</h2><ul class="bul">${s.key_ideas.map(x => `<li>${inline(x.tr || x.en)}</li>`).join('')}</ul>` : ''}
    ${s.sections.length ? `<h2 class="sec">Vaka</h2>${s.sections.map(x => `<details class="fold"><summary>${esc(x.heading)}</summary><p>${inline(x.tr || x.en)}</p>${x.example ? `<p class="mut"><b>${esc(x.example.company || 'Örnek')}:</b> ${inline(x.example.tr || x.example.en)}</p>` : ''}</details>`).join('')}` : ''}
    ${s.tasks.length ? `<h2 class="sec">Seminerde söylenecek akıllı noktalar</h2>${s.tasks.map(t => `<div class="task"><p class="tq">${inline(t.task_tr || t.task)}</p>${t.points.map(p => `<blockquote><p>${inline(p.say)}</p><footer>${esc(p.theory || '')}${p.example ? ' · ' + esc(p.example) : ''}</footer></blockquote>`).join('')}</div>`).join('')}` : ''}
    ${s.likely.length ? '<h2 class="sec">Olası sorular</h2><p class="mut">Önce kafandan cevapla, sonra dokunup kontrol et.</p>' : ''}${s.likely.map(q => `<details class="fold qa"><summary>${inline(q.q)}</summary><p>${inline(q.tr || q.en)}</p>${q.tr ? `<p class="en" lang="en">${inline(q.en)}</p>` : ''}</details>`).join('')}
    <nav class="pager"><span></span><a class="btn primary" href="#/w/${w}" id="semdone">Okudum${I.check}</a></nav>`,
    mount(root) { $('#semdone', root).onclick = () => { S.seminar[w] = Date.now(); save(); }; },
  };
};

// ---------- tables ----------
const TKIND = { compare: 'Karşılaştırma', summary: 'Özet tablo', links: 'Haftalar arası bağlantılar' };
const tableBlock = (t, id, eyebrow) => `<section class="tblock" id="${id}"><p class="eyebrow">${esc(eyebrow || TKIND[t.kind] || 'Tablo')}</p><h2>${inline(t.title_tr)}</h2>${t.intro_tr ? `<p class="mut">${inline(t.intro_tr)}</p>` : ''}${dataTable(t, S.settings.tview[t.id])}${srcHtml(t.src, t.check)}</section>`;
V.tables = w => {
  const d = W(w); if (!d.tables) return null;
  return {
    back: `#/w/${w}`, title: `Week ${w} · Tablolar`,
    html: `<header class="chead"><p class="eyebrow">Week ${w} · tablolar</p><h1 lang="en">${esc(d.title)}</h1></header>
    <p class="lead">Her tablonun iki görünümü var: <b>Kart</b> (satır satır okumak için) ve <b>Tablo</b> (yan yana karşılaştırmak için, yana kayar).</p>
    <nav class="toc" aria-label="Tablolar">${d.tables.map((t, i) => `<button data-go="tb-${i}">${i + 1} · ${TKIND[t.kind]}</button>`).join('')}</nav>
    ${d.tables.map((t, i) => tableBlock(t, `tb-${i}`)).join('')}
    <nav class="pager"><span></span><a class="btn primary" href="#/w/${w}" id="tabdone">Baktım${I.check}</a></nav>`,
    mount(root) { $('#tabdone', root).onclick = () => { S.tabs[w] = Date.now(); save(); }; },
  };
};
V.alltables = kind => {
  const blocks = DATA.weeks.filter(d => d.tables).flatMap(d => d.tables.filter(t => t.kind === kind).map(t => ({ d, t })));
  return {
    back: '#/review', title: kind === 'links' ? 'Haftalar arası bağlantılar' : 'Özet tabloları',
    html: `<header class="chead"><p class="eyebrow">Tüm haftalar</p><h1>${kind === 'links' ? 'Haftalar arası bağlantılar' : 'Özet tabloları'}</h1></header>
    <p class="lead">${kind === 'links' ? 'Yüksek not, bir haftanın kavramını başka bir haftanınkiyle birlikte kullanınca gelir. Bu tablolar hangi kavramın neye bağlandığını gösterir.' : 'Her hafta için tek bakışta: kavram, yazar, ana fikir, örnek ve eleştiri.'}</p>
    ${blocks.length ? `<nav class="toc">${blocks.map(({ d }, i) => `<button data-go="tb-${i}">Week ${d.week}</button>`).join('')}</nav>${blocks.map(({ d, t }, i) => tableBlock(t, `tb-${i}`, `Week ${d.week}`)).join('')}` : '<p class="mut">Bu tablolar haftalar güncellendikçe eklenir.</p>'}`,
  };
};

const cardOf = key => { if (key.startsWith('x:')) return XT?.card(key) || null; const [w, i] = key.split(':'), c = W(w)?.flashcards[+i]; return c ? { ...c, w } : null; };
// Flashcards: `keys` are "week:index" or "x:theme-index". Unknown cards come back later in the same session.
function flashView(keys, back, title) {
  keys = keys.filter(cardOf);
  let queue = shuffle(keys), seen = 0, again = new Set(), known = 0;
  const total = keys.length;
  const card = cardOf;
  return {
    back, title,
    html: `<div class="fwrap"><div class="bar thin"><i id="fbar"></i></div><p class="fcount" id="fcount"></p><div id="fhost"></div></div>`,
    mount(root) {
      const host = $('#fhost', root);
      const draw = () => {
        $('#fbar', root).style.width = Math.round((known / total) * 100) + '%';
        if (!queue.length) {
          host.innerHTML = `<div class="endcard"><div class="big">${I.check}</div><h2>Tur bitti</h2><p>${total} karttan ${total - again.size} tanesini ilk seferde bildin.</p>${again.size ? `<button class="btn primary" id="fagain">Zorlandığın ${again.size} kartı tekrar et</button>` : ''}<a class="btn ghost" href="${back}">Geri dön</a></div>`;
          $('#fcount', root).textContent = '';
          const b = $('#fagain', root); if (b) b.onclick = () => { queue = shuffle([...again]); again = new Set(); known = total - queue.length; draw(); };
          return;
        }
        const key = queue[0], c = card(key);
        $('#fcount', root).textContent = `${known}/${total} bilindi · ${c.label || 'Week ' + c.w}`;
        host.innerHTML = `<button class="fcard" id="fc" aria-label="Kartı çevir"><div class="ff"><small>Terim</small><b lang="en">${inline(c.front)}</b><em>Cevabı içinden söyle, sonra dokun</em></div><div class="fb" hidden><small lang="en">${inline(c.front)}</small><p lang="en">${inline(c.back)}</p>${c.back_tr ? `<p class="trb">${inline(c.back_tr)}</p>` : ''}${c.ex ? `<p class="trb"><strong>Örnek:</strong> ${inline(c.ex)}</p>` : ''}</div></button><div class="grade" id="fg" hidden><button class="bad" data-q="1">Bilmedim</button><button class="mid" data-q="3">Zorlandım</button><button class="good" data-q="4">Bildim</button></div>`;
        $('#fc', root).onclick = () => { $('.ff', root).hidden = true; $('.fb', root).hidden = false; $('#fg', root).hidden = false; $('#fc', root).classList.add('flipped'); };
        $('#fg', root).onclick = e => {
          const b = e.target.closest('button'); if (!b) return;
          const q = +b.dataset.q; review(key, q); seen++;
          queue.shift();
          if (q < 3) { again.add(key); queue.splice(Math.min(queue.length, 3), 0, key); }
          else { if (q === 3) again.add(key); known++; }
          draw();
        };
      };
      draw();
    },
  };
}
V.flashrun = flashView;
V.flash = w => flashView(W(w).flashcards.map((_, i) => `${w}:${i}`), `#/w/${w}`, `Week ${w} · Kartlar`);

// A run of questions (a quiz, or the mistakes list). items: [{q, key, w}]
function runView(items, { back, title, onEnd, emptyText, next }) {
  let i = 0, right = 0;
  return {
    back, title,
    html: items.length ? `<div class="bar thin"><i id="qbar"></i></div><p class="fcount" id="qcount"></p><div id="qhost"></div><nav class="pager"><span></span><button class="btn primary" id="qnext" disabled>Sonraki${I.go}</button></nav>` : `<div class="empty"><div class="big">${I.check}</div><p>${emptyText || 'Burada bir şey yok.'}</p><a class="btn ghost" href="${back}">Geri dön</a></div>`,
    mount(root) {
      if (!items.length) return;
      const draw = () => {
        if (i >= items.length) {
          const html = onEnd?.(right, items.length) || '';
          view.innerHTML = `<div class="endcard"><div class="score"><b>${right}</b><span>/ ${items.length}</span></div><h2>${right === items.length ? 'Hepsi doğru' : right / items.length >= .7 ? 'İyi gidiyor' : 'Tekrar gerek'}</h2>${html}${next ? `<a class="btn primary" href="${next.href}">${next.label}${I.go}</a><a class="btn ghost" href="${back}">Konuya dön</a>` : `<a class="btn primary" href="${back}">Tamam</a>`}${right < items.length ? `<a class="btn ghost" href="#/review/missed">Hata listesine bak</a>` : ''}</div>`;
          scrollTo(0, 0);
          return;
        }
        const it = items[i];
        $('#qbar', root).style.width = Math.round((i / items.length) * 100) + '%';
        $('#qcount', root).textContent = `Soru ${i + 1}/${items.length}${it.w ? ' · Week ' + it.w : ''}`;
        $('#qnext', root).disabled = true;
        $('#qnext', root).innerHTML = (i === items.length - 1 ? 'Bitir' : 'Sonraki') + I.go;
        renderQuestion($('#qhost', root), it.q, {
          saved: S.short[it.key], onDraft: t => { S.short[it.key] = t; save(); },
          onDone: ok => { if (ok) { right++; delete S.missed[it.key]; } else S.missed[it.key] = Date.now(); save(); $('#qnext', root).disabled = false; },
        });
        scrollTo(0, 0);
      };
      $('#qnext', root).onclick = () => { i++; draw(); };
      draw();
    },
  };
}
V.quiz = w => runView(W(w).quiz.map((q, i) => ({ q, key: `${w}:quiz:${i}`, w })), {
  back: `#/w/${w}`, title: `Week ${w} · Quiz`,
  onEnd(right, n) { const p = S.quiz[w]; S.quiz[w] = { best: Math.max(p?.best || 0, right), last: right, n, at: new Date().toISOString(), tries: (p?.tries || 0) + 1 }; save(); return `<p>En iyi sonucun: ${S.quiz[w].best}/${n}. Yanlışların hata listene eklendi.</p>`; },
});

// Topic quizzes (v2): keys are "week:tq:topicId:index".
const tqItems = (w, c) => c.deep.quiz.map((q, i) => ({ q, key: `${w}:tq:${c.id}:${i}`, w }));
V.tqlist = w => {
  const d = W(w), tops = deepTopics(d); if (!tops.length) return null;
  const total = tops.reduce((a, c) => a + c.deep.quiz.length, 0), done = tops.filter(c => S.tq[cid(w, c)]).length;
  return {
    back: `#/w/${w}`, title: `Week ${w} · Konu quizleri`,
    html: `<header class="chead"><p class="eyebrow">Week ${w} · kendini test et</p><h1>Konu quizleri</h1></header>
    <p class="lead">${total} soru, ${tops.length} konu; ${done} konuyu çözdün. Yanlışların hata listesine düşer, doğru yapınca çıkar.</p>
    <a class="cta" href="#/w/${w}/tq/mix"><span><small>Karışık tur</small><b>Rastgele 15 soru</b></span>${I.go}</a>
    <div class="steps">${tops.map(c => { const r = S.tq[cid(w, c)]; return `<a class="step" href="#/w/${w}/tq/${c.id}"><i>${d.learn.indexOf(c) + 1}</i><span><b lang="en">${esc(c.concept)}</b><em>${c.deep.quiz.length} soru${r ? ` · ${r.tries} deneme` : ''}</em></span><u>${r ? `${r.best}/${r.n}` : ''}</u>${I.go}</a>`; }).join('')}</div>`,
  };
};
V.tquiz = (w, id, o = {}) => { // o: other back/next links when the quiz is shown inside the exam tab
  const d = W(w);
  if (id === 'mix') {
    const items = shuffle(deepTopics(d).flatMap(c => tqItems(w, c))).slice(0, 15);
    return items.length ? runView(items, { back: `#/w/${w}/tq`, title: `Week ${w} · Karışık tur`, onEnd: () => '<p>Yanlışların hata listene eklendi.</p>' }) : null;
  }
  const c = d.learn.find(x => x.id === id); if (!c?.deep) return null;
  const n = slideIndex(w, c), sl = slides(w), k = cid(w, c);
  return runView(tqItems(w, c), {
    back: o.back || `#/w/${w}/c/${n}`, title: o.title || 'Konu quizi',
    next: o.next || (n < sl.length - 1 ? { href: `#/w/${w}/c/${n + 1}`, label: 'Sonraki konu' } : { href: `#/w/${w}`, label: 'Haftaya dön' }),
    onEnd(right, total) {
      const p = S.tq[k]; S.tq[k] = { best: Math.max(p?.best || 0, right), last: right, n: total, at: new Date().toISOString(), tries: (p?.tries || 0) + 1 };
      S.read[k] = S.read[k] || Date.now(); save();
      return `<p><b lang="en">${esc(c.concept)}</b></p><p>En iyi sonucun: ${S.tq[k].best}/${total}. Yanlışların hata listene eklendi.</p>`;
    },
  });
};
V.mixall = () => runView(shuffle(DATA.weeks.flatMap(d => deepTopics(d).flatMap(c => tqItems(d.week, c)))).slice(0, 20), { back: '#/review', title: 'Karışık tur · tüm haftalar', emptyText: 'Konu quizleri haftalar güncellendikçe eklenir.', onEnd: () => '<p>Yanlışların hata listene eklendi.</p>' });

const missedItems = () => Object.keys(S.missed).sort((a, b) => S.missed[b] - S.missed[a]).map(key => {
  const [w, src, a, b] = key.split(':'); const d = W(w); if (!d) return null;
  let q = null;
  if (src === 'quiz') q = d.quiz[+a];
  else if (src === 'check') { const [ci, qi] = String(a).split('-').map(Number); q = d.checks[ci]?.questions[qi]; }
  else if (src === 'tq') q = d.learn.find(c => c.id === a)?.deep?.quiz[+b];
  return q ? { q, key, w: +w } : null;
}).filter(Boolean);
V.missed = () => runView(missedItems(), { back: '#/review', title: 'Hata listesi', emptyText: 'Hata listen boş. Yanlış yaptığın sorular burada toplanır.', onEnd: (r, n) => `<p>${r} soruyu düzelttin; düzelenler listeden çıktı.</p>` });
V.hard = () => flashView(hardCards(), '#/review', 'Zorlandığın kartlar');
V.allcards = () => flashView(DATA.weeks.flatMap(d => d.flashcards.map((_, i) => `${d.week}:${i}`)), '#/review', 'Tüm kartlar');

V.review = () => {
  const m = missedItems(), h = hardCards(), all = DATA.weeks.reduce((a, d) => a + d.flashcards.length, 0);
  const weak = DATA.weeks.flatMap(d => d.learn.filter(c => { const l = S.explain[cid(d.week, c)]?.level; return l === 1 || l === 2; }).map(c => ({ d, c })));
  const tqAll = DATA.weeks.reduce((a, d) => a + deepTopics(d).reduce((s, c) => s + c.deep.quiz.length, 0), 0);
  const hasTables = DATA.weeks.some(d => d.tables);
  return {
    tab: 'review',
    html: `<header class="phead"><h1>Tekrar</h1><p class="sub">Uçuşun son 20 dakikası buraya.</p></header>
    <div class="steps">
      <a class="step" href="#/review/missed"><i>${I.x}</i><span><b>Hata listesi</b><em>Yanlış yaptığın sorular; doğru yapınca listeden çıkar</em></span><u>${m.length || ''}</u>${I.go}</a>
      ${tqAll ? `<a class="step" href="#/review/mix"><i>${I.target}</i><span><b>Karışık 20 soru</b><em>Tüm haftaların konu quizlerinden rastgele</em></span><u></u>${I.go}</a>` : ''}
      <a class="step" href="#/review/hard"><i>${I.repeat}</i><span><b>Zorlandığın kartlar</b><em>“Bilmedim” ya da “Zorlandım” dediklerin</em></span><u>${h.length || ''}</u>${I.go}</a>
      <a class="step" href="#/review/cards"><i>${I.cards}</i><span><b>Tüm kartlar karışık</b><em>${span()}, ${all} terim</em></span><u></u>${I.go}</a>
      ${hasTables ? `<a class="step" href="#/review/tables/summary"><i>${I.table}</i><span><b>Özet tabloları</b><em>Kavram, yazar, ana fikir, örnek, eleştiri</em></span><u></u>${I.go}</a>
      <a class="step" href="#/review/tables/links"><i>${I.link}</i><span><b>Haftalar arası bağlantılar</b><em>Hangi kavram neye bağlanır, sınavda nasıl kullanılır</em></span><u></u>${I.go}</a>` : ''}
    </div>
    <h2 class="sec">Henüz oturmamış konular</h2>
    ${weak.length ? `<div class="steps">${weak.map(({ d, c }) => `<a class="step" href="#/w/${d.week}/c/${slideIndex(d.week, c)}"><i>${d.week}</i><span><b lang="en">${esc(c.concept)}</b><em>${LEVELS[S.explain[cid(d.week, c)].level]}</em></span><u></u>${I.go}</a>`).join('')}</div>` : `<p class="mut">“Kendi cümlenle anlat” bölümünde “Henüz değil” ya da “Kısmen” dediğin konular burada görünür.</p>`}`,
  };
};

function weekNotes(d) {
  return d.learn.map(c => ({ c, k: cid(d.week, c), n: S.notes[cid(d.week, c)], e: S.explain[cid(d.week, c)] })).filter(x => x.n?.text || x.e?.text);
}
const examPlans = d => (d.exam || (d.apply ? [{ legacy: true, q: d.apply.question }] : [])).map((x, i) => ({ x, i, st: examState(d.week, x) })).filter(p => (p.st.text || '').trim());
V.notes = () => {
  const blocks = DATA.weeks.map(d => ({ d, items: weekNotes(d), free: S.weekNote[d.week], plans: examPlans(d) })).filter(b => b.items.length || b.free || b.plans.length);
  const count = blocks.reduce((a, b) => a + b.items.length, 0);
  const clip = t => esc(t.length > 420 ? t.slice(0, 417) + '…' : t).replace(/\n/g, '<br>');
  const examBits = [...(XT?.notes() || []).map(({ t, p, href }) => `<a class="ncard" href="${href}"><h4>${esc(t.title_tr)}</h4><p><small>Pratik cevabım</small>${clip(p.text)}</p></a>`),
    ...(XT?.runs() || []).map((r, i) => `<a class="ncard" href="#/x/try/${i}"><h4>Zamanlı deneme ${i + 1}</h4><p><small>${new Date(r.done).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })} · ${Math.round(r.used / 60)} dk</small>${clip(r.qs.map(id => r.text[id]).filter(Boolean).join('\n\n'))}</p></a>`)];
  return {
    tab: 'notes',
    html: `<header class="phead"><h1>Notlarım</h1><p class="sub">${count ? `${count} konuda notun var. Hepsi bu telefonda saklı.` : 'Aldığın her not ve kendi anlatımın burada, tek yerde toplanır.'}</p></header>
    ${blocks.length ? blocks.map(({ d, items, free, plans }) => `<h2 class="sec">Week ${d.week} · <span lang="en">${esc(d.title)}</span></h2>${free ? `<div class="ncard"><h4>Serbest not</h4><p>${esc(free).replace(/\n/g, '<br>')}</p></div>` : ''}${items.map(x => `<a class="ncard" href="#/w/${d.week}/c/${slideIndex(d.week, x.c)}"><h4><span lang="en">${esc(x.c.concept)}</span>${x.e?.level ? `<span class="lv l${x.e.level}">${LEVELS[x.e.level]}</span>` : ''}</h4>${x.e?.text ? `<p><small>Kendi anlatımım</small>${esc(x.e.text).replace(/\n/g, '<br>')}</p>` : ''}${x.n?.text ? `<p><small>Notum</small>${esc(x.n.text).replace(/\n/g, '<br>')}</p>` : ''}</a>`).join('')}${plans.map(p => `<a class="ncard" href="#/w/${d.week}/${d.exam ? 'exam/' + p.i : 'apply'}"><h4>Sınav planım${d.exam ? ' ' + (p.i + 1) : ''}</h4><p>${esc(p.st.text).replace(/\n/g, '<br>')}</p></a>`).join('')}`).join('') : `<div class="empty"><div class="big">${I.note}</div><p>Bir konuyu aç, altındaki kutulara yaz ya da klavyedeki mikrofonla söyle. Kendiliğinden kaydedilir.</p><a class="btn primary" href="#/w/2">Week 2'ye başla</a></div>`}
    ${examBits.length ? `<h2 class="sec">Sınav çalışmam</h2>${examBits.join('')}` : ''}
    ${blocks.length || examBits.length ? `<a class="btn ghost wide" href="#/settings">Notları Mac'e gönder</a>` : ''}`,
  };
};

V.summary = w => {
  const d = W(w), p = prog(w), items = weekNotes(d);
  const weak = d.learn.filter(c => { const l = S.explain[cid(w, c)]?.level; return l === 1 || l === 2; });
  const untouched = d.learn.filter(c => !S.explain[cid(w, c)]?.text);
  const miss = missedItems().filter(x => x.w === +w);
  const ans = q => q.type === 'mcq' ? q.options[q.answer] : q.type === 'multi' ? q.answers.map(i => q.options[i]).join('; ') : q.type === 'gap' ? q.answers[0] : q.type === 'short' ? q.model_answer : q.type === 'order' ? q.items.join(' → ') : q.pairs.map(p => p[0] + ' = ' + p[1]).join('; ');
  return {
    back: `#/w/${w}`, title: `Week ${w} · Özetim`,
    html: `<header class="chead"><p class="eyebrow">Week ${w} · kendi özetim</p><h1 lang="en">${esc(d.title)}</h1></header>
    <div class="stats"><div><b>${p.read_n}/${p.n}</b><span>konu okundu</span></div><div><b>${p.expl_n}/${p.n}</b><span>kendi anlatım</span></div>${p.tq_total ? `<div><b>${p.tq_n}/${p.tq_total}</b><span>konu quizi</span></div>` : `<div><b>${S.quiz[w] ? S.quiz[w].best + '/' + (S.quiz[w].n || d.quiz.length) : '–'}</b><span>quiz</span></div>`}</div>
    <section class="work"><h3>Haftanın serbest notu</h3><textarea class="note" id="wn" rows="3" placeholder="Bu haftadan aklında kalan ana fikir, sınavda kullanacağın örnek…">${esc(S.weekNote[w] || '')}</textarea></section>
    <h2 class="sec">Kendi cümlelerimle</h2>
    ${items.length ? items.map(x => `<div class="ncard"><h4><span lang="en">${esc(x.c.concept)}</span>${x.e?.level ? `<span class="lv l${x.e.level}">${LEVELS[x.e.level]}</span>` : ''}</h4>${x.e?.text ? `<p>${esc(x.e.text).replace(/\n/g, '<br>')}</p>` : ''}${x.n?.text ? `<p><small>Not</small>${esc(x.n.text).replace(/\n/g, '<br>')}</p>` : ''}</div>`).join('') : `<p class="mut">Konulara not aldıkça ve kendi cümlenle anlattıkça burası dolar.</p>`}
    ${weak.length || untouched.length ? `<h2 class="sec">Tekrar bakmam gerekenler</h2><ul class="bul">${weak.map(c => `<li><b lang="en">${esc(c.concept)}</b>: ${LEVELS[S.explain[cid(w, c)].level].toLocaleLowerCase('tr')} dedin.${c.common_mistake ? ' ' + inline(c.common_mistake.tr || c.common_mistake.en) : ''}</li>`).join('')}${untouched.map(c => `<li><b lang="en">${esc(c.concept)}</b>: henüz kendi cümlenle anlatmadın.</li>`).join('')}</ul>` : ''}
    ${miss.length ? `<h2 class="sec">Yanlış yaptıklarım</h2>${miss.map(x => `<div class="ncard"><p lang="en">${inline(x.q.q)}</p><p lang="en"><small lang="tr">Doğrusu</small>${inline(ans(x.q))}</p></div>`).join('')}` : ''}
    <nav class="pager"><span></span><a class="btn primary" href="#/w/${w}">Tamam</a></nav>`,
    mount(root) { const t = $('#wn', root); t.oninput = () => { if (t.value.trim()) S.weekNote[w] = t.value; else delete S.weekNote[w]; save(); }; },
  };
};

// ---------- exam questions ----------
V.apply = w => {
  const d = W(w); if (d.exam) return V.exam(w, 0);
  const a = d.apply, st = S.apply[w] || { text: '', outline: false, ticks: [] };
  return {
    back: `#/w/${w}`, title: `Week ${w} · Sınav sorusu`,
    html: `<header class="chead"><p class="eyebrow">Sınav tipi soru</p><h1 class="qh" lang="en">${inline(a.question)}</h1></header>
    ${a.guidance_tr ? `<aside class="box tip"><h4>Nasıl yaklaşmalı</h4><p>${inline(a.guidance_tr)}</p></aside>` : ''}
    <section class="work"><h3>Planım</h3><p class="prompt">Tam cevap yazma: giriş cümleni, kullanacağın 3 teoriyi ve her birinin örneğini madde madde yaz ya da söyle.</p><textarea class="note" id="ap" rows="7" placeholder="1) Giriş: …">${esc(st.text)}</textarea><div class="row"><span class="saved" id="apw">${words(st.text)} kelime</span><button class="btn primary" id="showout">${st.outline ? 'Model planı gizle' : 'Model planla karşılaştır'}</button></div></section>
    <div id="outline" ${st.outline ? '' : 'hidden'}><h2 class="sec">Model plan</h2><ol class="bul num" lang="en">${a.outline.map(o => `<li>${inline(o)}</li>`).join('')}</ol><h2 class="sec">Kontrol listesi</h2>${a.rubric.map((r, i) => `<label class="tick"><input type="checkbox" data-i="${i}" ${st.ticks.includes(i) ? 'checked' : ''}><span>${inline(r)}</span></label>`).join('')}</div>
    <nav class="pager"><span></span><a class="btn primary" href="#/w/${w}">Tamam</a></nav>`,
    mount(root) {
      const put = () => { S.apply[w] = st; save(); };
      const t = $('#ap', root); t.oninput = () => { st.text = t.value; $('#apw', root).textContent = words(st.text) + ' kelime'; put(); };
      $('#showout', root).onclick = e => { const o = $('#outline', root); o.hidden = !o.hidden; st.outline = st.outline || !o.hidden; e.target.textContent = o.hidden ? 'Model planla karşılaştır' : 'Model planı gizle'; put(); };
      $('#outline', root).onchange = e => { const i = +e.target.dataset.i; st.ticks = e.target.checked ? [...new Set([...st.ticks, i])] : st.ticks.filter(x => x !== i); put(); };
    },
  };
};
const shortQ = q => { const t = String(q).replace(/\s*\[\d+ marks\]\s*/i, '').trim(); return t.length > 150 ? t.slice(0, 147).replace(/\s+\S*$/, '') + '…' : t; };
V.examlist = w => {
  const d = W(w); if (!d.exam) return V.apply(w);
  return {
    back: `#/w/${w}`, title: `Week ${w} · Sınav soruları`,
    html: `<header class="chead"><p class="eyebrow">Week ${w} · sınav hazırlığı</p><h1>Sınav soruları</h1></header>
    <p class="lead">Sınavda 5 sorudan 2'sini cevaplayacaksın; her soru 50 puan, soru başına 45 dakika. Önce kendi planını yaz, sonra model iskeletle karşılaştır.</p>
    <div class="steps">${d.exam.map((x, i) => `<a class="step${examDone(w, x) ? ' done' : ''}" href="#/w/${w}/exam/${i}"><i>${i + 1}</i><span><b class="clamp" lang="en">${esc(shortQ(x.q))}</b><em>${esc(x.origin_tr)}</em></span><u>${examDone(w, x) ? I.check : ''}</u>${I.go}</a>`).join('')}</div>
    <aside class="box"><h4>Yüksek not alan kâğıtlar</h4><p>Teoriyi ve pratiği birlikte tartışır, örnek verir, sorunun kendisini cevaplar, bir yapı izler ve derste geçen kaynaklara atıf yapar.</p></aside>
    <aside class="box warn"><h4>Düşük not alan kâğıtlar</h4><p>Yalnız teori ya da yalnız pratik yazar, slaytı ya da kitabı kopyalar, örnek vermez, eleştirel değildir, essay yerine kısa cevap yazar ve belirgin bir yapısı yoktur.</p></aside>
    <p class="src">Kaynak: Week 11 sınav hazırlık dersi, slayt 4, 13–14</p>`,
  };
};
V.exam = (w, i, more = () => '') => { // more: extra checklist items (the exam tab adds its own)
  const d = W(w), x = d.exam?.[i]; if (!x) return null;
  const st = { text: '', outline: false, ticks: [], ...examState(w, x) }, p = x.plan, last = i === d.exam.length - 1;
  const put = () => { if (x.legacy) S.apply[w] = st; else S.exam[x.id] = { ...st, w, q: x.q }; save(); }; // w and q travel with the plan, so the Mac can label it
  return {
    back: `#/w/${w}/exam`, title: `Week ${w} · Sınav sorusu ${i + 1}/${d.exam.length}`,
    html: `<header class="chead"><p class="eyebrow">Sınav sorusu ${i + 1} / ${d.exam.length}</p><h1 class="qh" lang="en">${inline(x.q)}</h1><p class="auth">${esc(x.origin_tr)}</p></header>
    <aside class="box tip"><h4>Soru ne istiyor</h4>${paras(x.command_tr)}</aside>
    ${x.guidance_tr ? `<aside class="box"><h4>Nasıl yaklaşmalı</h4><p>${inline(x.guidance_tr)}</p></aside>` : ''}
    <section class="work"><h3>Planım</h3><p class="prompt">Tam cevap yazma. Giriş cümleni, 3–4 argümanını (her biri için teori, örnek, eleştiri) ve sonuç yargını madde madde yaz ya da söyle.</p><textarea class="note" id="ap" rows="8" placeholder="Giriş: …">${esc(st.text)}</textarea><div class="row"><span class="saved" id="apw">${words(st.text)} kelime</span><button class="btn primary" id="showout">${st.outline ? 'Model iskeleti gizle' : 'Model iskeletle karşılaştır'}</button></div></section>
    <div id="outline" ${st.outline ? '' : 'hidden'}>
      <h2 class="sec">Model cevap iskeleti</h2>
      <div class="pstep"><h4>Giriş</h4>${paras(p.intro_tr)}</div>
      ${p.args.map((a, k) => `<div class="pstep arg"><h4>Argüman ${k + 1}</h4><p class="theory" lang="en">${inline(a.theory)}</p>${paras(a.point_tr)}<dl><div><dt>Örnek</dt><dd>${inline(a.example_tr)}</dd></div><div><dt>Eleştiri</dt><dd>${inline(a.critique_tr)}</dd></div></dl></div>`).join('')}
      <div class="pstep"><h4>Sonuç</h4>${paras(p.conclusion_tr)}</div>
      <h2 class="sec">Model giriş paragrafı (İngilizce)</h2><div class="modelen" lang="en">${paras(x.model_intro_en)}</div>
      <h2 class="sec">Model gövde paragrafı (İngilizce)</h2><div class="modelen" lang="en">${paras(x.model_para_en)}</div>
      ${x.outline ? `<details class="fold"><summary>Kısa İngilizce plan</summary><ol class="bul num" lang="en">${x.outline.map(o => `<li>${inline(o)}</li>`).join('')}</ol></details>` : ''}
      <h2 class="sec">Sık yapılan hatalar</h2><ul class="bul miss">${x.mistakes_tr.map(m => `<li>${inline(m)}</li>`).join('')}</ul>
      <h2 class="sec">Kontrol listesi</h2>${x.rubric.map((r, k) => `<label class="tick"><input type="checkbox" data-i="${k}" ${st.ticks.includes(k) ? 'checked' : ''}><span>${inline(r)}</span></label>`).join('')}${more(st.ticks)}
    </div>
    <nav class="pager">${i > 0 ? `<a class="btn ghost" href="#/w/${w}/exam/${i - 1}">${I.back}Önceki</a>` : '<span></span>'}<a class="btn primary" href="${last ? `#/w/${w}` : `#/w/${w}/exam/${i + 1}`}">${last ? 'Haftaya dön' : 'Sonraki soru'}${I.go}</a></nav>`,
    mount(root) {
      const t = $('#ap', root), grow = () => { t.style.height = 'auto'; t.style.height = Math.max(t.scrollHeight + 2, 150) + 'px'; };
      grow();
      t.oninput = () => { grow(); st.text = t.value; $('#apw', root).textContent = words(st.text) + ' kelime'; put(); };
      $('#showout', root).onclick = e => { const o = $('#outline', root); o.hidden = !o.hidden; st.outline = st.outline || !o.hidden; e.target.textContent = o.hidden ? 'Model iskeletle karşılaştır' : 'Model iskeleti gizle'; put(); };
      $('#outline', root).onchange = e => { if (e.target.dataset.i == null) return; const k = +e.target.dataset.i; st.ticks = e.target.checked ? [...new Set([...st.ticks, k])] : st.ticks.filter(v => v !== k); put(); };
    },
  };
};

// ---------- offline readiness ----------
// Every audio/PDF file is stored under "path?b=<size>". A file whose newer copy has not arrived yet still counts as on the
// phone (the worker plays the older copy); old copies are removed only once every new file is stored.
const MEDIA_CACHE = 'afe-ucak-media-v1';
const media = { list: [], have: 0, old: 0, busy: false, err: null, core: false };
const mkey = m => m.url + '?b=' + m.bytes;
const abs = u => new URL(u, location.href.split('#')[0]).href;
const sizeOk = (res, bytes) => { const n = +res.headers.get('Content-Length'); return !n || !bytes || n === bytes; };
// One check at a time: boot, "online", "visibilitychange" and the update flow can all ask at once, and two runs
// side by side would download every file twice. A request that arrives during a run is served by one more run after it.
let mediaRun = null, mediaAgain = false;
function checkMedia(download) {
  if (mediaRun) { mediaAgain = mediaAgain || !!download; return mediaRun; }
  mediaRun = (async () => {
    try { await checkMediaNow(download); } catch (e) { console.error('media check', e); media.busy = false; paintStatus(); }
    mediaRun = null;
    if (mediaAgain) { mediaAgain = false; return checkMedia(true); }
  })();
  return mediaRun;
}
async function checkMediaNow(download) {
  if (!('caches' in window)) { media.err = 'Bu tarayıcı çevrimdışı saklamayı desteklemiyor.'; paintStatus(); return; }
  const list = DATA.weeks.flatMap(d => [d.audio && { url: d.audio.file, bytes: d.audio.bytes }, d.pdf && { url: d.pdf, bytes: d.pdf_bytes || 0 }]).filter(Boolean).concat(DATA.xc?.pdf ? [{ url: DATA.xc.pdf, bytes: DATA.xc.pdf_bytes }] : []);
  const names = await caches.keys();
  media.core = names.some(n => n.startsWith('afe-ucak-core-')) && !!navigator.serviceWorker?.controller;
  const c = await caches.open(MEDIA_CACHE);
  const stored = (await c.keys()).map(k => k.url);
  let have = 0, old = 0; const missing = [];
  for (const m of list) {
    const hit = await c.match(mkey(m));
    if (hit && sizeOk(hit, m.bytes)) { have++; continue; }
    if (hit) await c.delete(mkey(m)); // a copy stored under the wrong size tag
    m.old = stored.some(u => u.split('?')[0] === abs(m.url) && u !== abs(mkey(m)));
    if (m.old) old++;
    missing.push(m);
  }
  media.list = list; media.have = have; media.old = old; paintStatus();
  if (!missing.length) { media.err = null; await prune(c, list); paintStatus(); return; }
  if (!navigator.onLine) { // nothing can be fetched now: say so instead of showing a spinner that never ends
    const gone = missing.filter(m => !m.old).length;
    media.err = gone ? `İnternet yok ve ${gone} dosya eksik. İnternet varken uygulamayı bir kez aç.` : null; paintStatus(); return;
  }
  if (!download) return;
  media.busy = true; media.err = null; paintStatus();
  for (const m of missing) {
    try {
      const r = await fetch(mkey(m), { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      const blob = await r.blob();
      if (m.bytes && blob.size !== m.bytes) throw new Error('size');
      await c.put(mkey(m), new Response(blob, { headers: { 'Content-Type': r.headers.get('Content-Type') || (m.url.endsWith('.pdf') ? 'application/pdf' : 'audio/mp4'), 'Content-Length': String(blob.size) } }));
      media.have++; if (m.old) media.old--;
    } catch { media.err = 'Bazı dosyalar indirilemedi. İnternet varken tekrar dene.'; }
    paintStatus();
  }
  media.busy = false;
  if (media.have === list.length) await prune(c, list);
  paintStatus();
}
async function prune(c, list) {
  const keep = new Set(list.map(m => abs(mkey(m))));
  for (const k of await c.keys()) if (!keep.has(k.url)) await c.delete(k);
}
const total = () => media.list.length;
const ready = () => media.core && total() > 0 && media.have + media.old === total();
function paintStatus() {
  const el = $('#offstat'); if (el) {
    const rest = total() - media.have;
    el.className = 'status ' + (media.busy ? 'wait' : ready() ? 'ok' : media.err ? 'bad' : 'wait');
    el.innerHTML = !total() && !media.err ? '<i class="spin"></i><span><b>Kontrol ediliyor</b> bir saniye</span>'
      : media.busy ? `<i class="spin"></i><span><b>${ready() ? 'Güncelleniyor' : 'Hazırlanıyor'}</b> ${media.have}/${total()} dosya indirildi, uygulamayı kapatma</span>`
      : ready() ? `<i>${I.check}</i><span><b>Uçuşa hazır</b> ${rest ? `İnternetsiz çalışır; ${rest} dosyanın yenisi internet gelince iner` : 'İnternetsiz çalışır'}</span>`
      : media.err ? `<i>!</i><span><b>Hazır değil</b> ${esc(media.err)}</span>`
      : `<i class="spin"></i><span><b>Hazırlanıyor</b> ${media.have}/${total()} dosya indirildi, uygulamayı kapatma</span>`;
  }
  const fc = $('#flightcheck'); if (fc) fc.innerHTML = flightCheck();
}
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function flightCheck() {
  const row = (ok, t, s) => `<li class="${ok ? 'ok' : 'no'}"><i>${ok ? I.check : ''}</i><span><b>${t}</b><em>${s}</em></span></li>`;
  const allMedia = total() > 0 && media.have + media.old === total();
  return `<ul class="checks">
    ${row(standalone(), 'Ana ekrandan açıldı', standalone() ? 'Uygulama olarak çalışıyor.' : 'Safari: Paylaş → Ana Ekrana Ekle, sonra oradaki simgeden aç.')}
    ${row(media.core, 'Uygulama telefonda', media.core ? 'Sayfalar ve içerik saklandı.' : 'İnternet varken bir kez açıp birkaç saniye bekle.')}
    ${row(allMedia, 'Ses ve PDF dosyaları', `${media.have}/${total()} indirildi${media.busy ? ', sürüyor…' : media.old ? `; ${media.old} dosyanın eski kaydı duruyor, yenisi internet gelince iner` : ''}`)}
    ${row(storageOk(), 'Notlar bu telefonda saklanıyor', S._persisted ? 'Kalıcı depolama açık.' : 'Kayıt çalışıyor.')}
  </ul><p class="mut">${ready() && standalone() ? 'Son test: uçak modunu aç, uygulamayı tamamen kapatıp yeniden aç, bir konu ve bir ses dosyası dene.' : 'Dört satır da yeşil olunca uçak modunda deneyebilirsin.'}</p>`;
}

// ---------- updates ----------
// A new version downloads in the background and then waits. The button applies it: the page reloads on the new version,
// the notes stay where they are (same storage, nothing is rewritten), and changed audio files download with progress.
const upd = { state: 'none', reg: null, label: null, last: 0, msg: '' };
let reloading = false;
function updHtml() {
  if (upd.state === 'none') return '';
  if (upd.state === 'downloading') return `<div class="updbar wait"><i class="spin"></i><span><b>Yeni sürüm indiriliyor</b><em>Birkaç saniye sürer, uygulamayı kapatma.</em></span></div>`;
  if (upd.state === 'applying') return `<div class="updbar wait"><i class="spin"></i><span><b>Güncelleniyor</b><em>Notların yerinde kalıyor.</em></span></div>`;
  return `<button class="updbar" id="updgo"><i>${I.down}</i><span><b>Yeni sürüm hazır${upd.label ? ` · ${esc(upd.label)}` : ''}</b><em>Notların, hata listen ve quiz geçmişin korunur.</em></span><u>Güncelle</u></button>`;
}
function paintUpd() {
  const host = $('#updhost'); if (!host) return;
  host.innerHTML = updHtml();
  const b = $('#updgo', host); if (b) b.onclick = applyUpdate;
  const m = $('#updmsg'); if (m) m.textContent = upd.msg;
}
const setUpd = s => { upd.state = s; paintUpd(); };
function trackWorker(sw) {
  if (!sw || !navigator.serviceWorker.controller) return; // first install: nothing to announce
  const on = () => {
    if (sw.state === 'installing') setUpd('downloading');
    else if (sw.state === 'installed') setUpd('ready');
    else if (sw.state === 'redundant') setUpd(upd.reg?.waiting ? 'ready' : 'none'); // an incomplete download is discarded and retried later
  };
  sw.addEventListener('statechange', on); on();
}
async function applyUpdate() {
  if (reloading) return;
  setUpd('applying');
  await flush();
  const w = upd.reg?.waiting;
  if (w) w.postMessage('skip');
  setTimeout(() => { if (!reloading) { reloading = true; location.reload(); } }, w ? 8000 : 300);
}
async function checkUpdate(manual) {
  if (!upd.reg || reloading) return;
  if (!navigator.onLine) { if (manual) { upd.msg = 'İnternet yok. Wi-Fi varken tekrar dene.'; paintUpd(); } return; }
  if (!manual && Date.now() - upd.last < 60000) return;
  upd.last = Date.now();
  if (manual) { upd.msg = 'Bakılıyor…'; paintUpd(); }
  try {
    const ver = await fetch('version.json', { cache: 'no-store' }).then(r => r.json());
    upd.label = ver.label && ver.version !== BUILD?.version ? 'sürüm ' + ver.label : null;
    await upd.reg.update();
    if (upd.reg.waiting && navigator.serviceWorker.controller) setUpd('ready');
    if (manual) upd.msg = upd.state !== 'none' ? 'Yeni sürüm bulundu.' : ver.version === BUILD?.version ? `Güncel: sürüm ${BUILD.label}.` : 'Yeni sürüm hazırlanıyor, birazdan tekrar bak.';
  } catch { if (manual) upd.msg = 'Sunucuya ulaşılamadı. Biraz sonra tekrar dene.'; }
  paintUpd();
}

V.settings = () => ({
  tab: 'settings',
  html: `<header class="phead"><h1>Ayarlar</h1></header>
  <h2 class="sec">Uçuş kontrolü</h2><div id="flightcheck">${flightCheck()}</div><button class="btn ghost wide" id="recheck">Tekrar kontrol et</button>
  <h2 class="sec">Sürüm ve güncelleme</h2><p class="mut">Yüklü sürüm: <b>${esc(BUILD?.label || '–')}</b>${BUILD?.built ? ` · ${new Date(BUILD.built).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}` : ''}. Güncelleme notlarına ve ilerlemene dokunmaz; yeni sürüm gelince ekranın üstünde “Güncelle” düğmesi çıkar.</p><button class="btn ghost wide" id="updcheck">Güncelleme var mı bak</button><p class="mut" id="updmsg">${esc(upd.msg)}</p>
  <h2 class="sec">Görünüm</h2><div class="seg" id="theme">${[['auto', 'Otomatik'], ['light', 'Açık'], ['dark', 'Koyu']].map(([v, l]) => `<button data-v="${v}" class="${S.settings.theme === v ? 'on' : ''}">${l}</button>`).join('')}</div>
  <h2 class="sec">Notları Mac'e gönder</h2><p class="mut">Eve dönünce düğmeye dokun, AirDrop'ta Mac'i seç. Notların, anlatımların, kart ve quiz sonuçların AFE Study'yi açtığında kendiliğinden içeri alınır. Kopyala-yapıştır yok.</p>
  ${DATA.mac ? `<button class="btn primary wide" id="sendmac">Mac'e gönder (aynı Wi-Fi)</button>` : ''}<button class="btn primary wide" id="sharefile">Mac'e gönder (AirDrop)</button><p class="mut" id="sendmsg"></p>
  ${DATA.weeks.some(d => d.pdf) ? `<h2 class="sec">Yedek PDF</h2><p class="mut">Aç, Paylaş'a dokun, Kitaplar'ı seç.</p><div class="steps">${DATA.xc?.pdf ? `<a class="step" href="${DATA.xc.pdf}" target="_blank" rel="noopener"><i>S</i><span><b>Sınav kursu PDF</b><em>Konular, çözümlü örnekler, son tekrar</em></span><u></u>${I.go}</a>` : ''}${DATA.weeks.filter(d => d.pdf).map(d => `<a class="step" href="${d.pdf}" target="_blank" rel="noopener"><i>${d.week}</i><span><b>Week ${d.week} PDF</b><em lang="en">${esc(d.title)}</em></span><u></u>${I.go}</a>`).join('')}</div>` : ''}
  <p class="ver">Sürüm ${esc(BUILD?.label || '–')} (${esc(BUILD?.version || '–')}) · AFE Study uçuş paketi</p>`,
  mount(root) {
    $('#theme', root).onclick = e => { const b = e.target.closest('button'); if (!b) return; S.settings.theme = b.dataset.v; applyTheme(); save(); $$('#theme button', root).forEach(x => x.classList.toggle('on', x === b)); };
    $('#recheck', root).onclick = () => checkMedia(true);
    $('#updcheck', root).onclick = () => checkUpdate(true);
    const msg = t => { $('#sendmsg', root).textContent = t; };
    const file = () => new File([JSON.stringify(payload())], `afe-ucak-notlar-${today()}.json`, { type: 'application/json' });
    $('#sharefile', root).onclick = async () => {
      await flush(); const f = file();
      try { if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f], title: 'AFE Study uçuş notları' }); msg('Gönderildi. Mac\'te AFE Study\'yi açınca notların içeri alınır.'); return; } } catch (e) { if (e.name === 'AbortError') return; }
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(f), download: f.name }); document.body.appendChild(a); a.click(); a.remove(); msg('Dosya indirildi. Mac\'in İndirilenler klasörüne koyman yeterli.');
    };
    const sm = $('#sendmac', root);
    if (sm) sm.onclick = async () => {
      await flush();
      const form = Object.assign(document.createElement('form'), { method: 'POST', action: DATA.mac.url, target: '_blank', acceptCharset: 'utf-8' });
      for (const [k, v] of [['token', DATA.mac.token], ['payload', JSON.stringify(payload())]]) form.appendChild(Object.assign(document.createElement('input'), { type: 'hidden', name: k, value: v }));
      document.body.appendChild(form); form.submit(); form.remove();
      msg('Mac\'e gönderildi. Açılan sayfada “Alındı” yazısını görmelisin; görmezsen “Dosya olarak paylaş”ı kullan.');
    };
  },
});

// ---------- audio player ----------
const player = (() => {
  const el = $('#player'), au = new Audio(); au.preload = 'none';
  let w = null, lastSave = 0;
  const d = () => W(w);
  const keep = extra => { S.audio[w] = { ...(aud(w) || {}), ...extra, b: d().audio.bytes }; save(); };
  const chapter = () => { const ch = d().audio.chapters; let k = 0; ch.forEach((c, i) => { if (au.currentTime >= c.t - .2) k = i; }); return k; };
  function paint() {
    if (!w) { el.hidden = true; document.body.classList.remove('has-player'); return; }
    el.hidden = false; document.body.classList.add('has-player');
    const dur = au.duration || d().audio.seconds, ch = d().audio.chapters;
    $('#pl-toggle').innerHTML = au.paused ? I.play : I.pause;
    $('#pl-title').textContent = `Week ${w} · ${ch.length ? ch[chapter()].title : d().title}`;
    $('#pl-time').textContent = `${mmss(au.currentTime)} / ${mmss(dur)}`;
    $('#pl-fill').style.width = (au.currentTime / dur) * 100 + '%';
    const sheet = $('#pl-sheet');
    if (!sheet.hidden) { $('#pl-seek').max = Math.round(dur); if (!$('#pl-seek').matches(':active')) $('#pl-seek').value = Math.round(au.currentTime); $('#pl-big').innerHTML = au.paused ? I.play : I.pause; $('#pl-now').textContent = mmss(au.currentTime); $('#pl-left').textContent = '-' + mmss(dur - au.currentTime); $$('#pl-ch button').forEach((b, i) => b.classList.toggle('on', i === chapter())); }
  }
  function sheetOpen(on) {
    const sheet = $('#pl-sheet'); sheet.hidden = !on; document.body.classList.toggle('sheet-open', on);
    if (on) { $('#pl-head').textContent = `Week ${w} · ${d().title}`; $('#pl-ch').innerHTML = d().audio.chapters.map((c, i) => `<button data-t="${c.t}"><i>${mmss(c.t)}</i>${esc(c.title)}</button>`).join(''); $('#pl-rate').textContent = S.settings.rate + '×'; paint(); }
  }
  function open(week, sheet) {
    if (w !== week) {
      w = week; au.src = d().audio.file; au.load();
      const pos = aud(w)?.pos || 0;
      au.addEventListener('loadedmetadata', () => { if (pos > 5 && pos < (au.duration || 1e9) - 10) au.currentTime = pos; au.playbackRate = S.settings.rate; }, { once: true });
      if ('mediaSession' in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({ title: `Week ${w}: ${d().title}`, artist: 'Consumer Behaviour', album: 'AFE Study' });
        navigator.mediaSession.setActionHandler('seekbackward', () => { au.currentTime = Math.max(0, au.currentTime - 15); });
        navigator.mediaSession.setActionHandler('seekforward', () => { au.currentTime += 15; });
      }
    }
    paint(); if (sheet) sheetOpen(true);
  }
  au.addEventListener('timeupdate', () => { if (!w) return; if (Date.now() - lastSave > 5000) { lastSave = Date.now(); keep({ pos: au.currentTime }); } paint(); });
  au.addEventListener('ended', () => { keep({ pos: 0, done: Date.now() }); paint(); });
  ['play', 'pause', 'loadedmetadata'].forEach(e => au.addEventListener(e, paint));
  au.addEventListener('pause', () => { if (w && !au.ended) keep({ pos: au.currentTime }); });
  au.addEventListener('error', () => { $('#pl-title').textContent = 'Ses dosyası açılamadı'; });
  const toggle = () => { if (au.paused) { au.playbackRate = S.settings.rate; au.play().catch(() => {}); } else au.pause(); };
  $('#pl-toggle').onclick = e => { e.stopPropagation(); toggle(); };
  $('#pl-bar').onclick = () => sheetOpen(true);
  $('#pl-close').onclick = () => sheetOpen(false);
  $('#pl-big').onclick = toggle;
  $('#pl-back').onclick = () => { au.currentTime = Math.max(0, au.currentTime - 15); };
  $('#pl-fwd').onclick = () => { au.currentTime = Math.min((au.duration || 1e9) - 1, au.currentTime + 15); };
  $('#pl-seek').oninput = e => { au.currentTime = +e.target.value; };
  $('#pl-rate').onclick = () => { const r = [0.8, 0.9, 1, 1.15, 1.3]; S.settings.rate = r[(r.indexOf(S.settings.rate) + 1) % r.length] || 1; au.playbackRate = S.settings.rate; $('#pl-rate').textContent = S.settings.rate + '×'; save(); };
  $('#pl-ch').onclick = e => { const b = e.target.closest('button'); if (!b) return; au.currentTime = +b.dataset.t; if (au.paused) toggle(); };
  $('#pl-stop').onclick = () => { au.pause(); keep({ pos: au.currentTime }); w = null; sheetOpen(false); paint(); };
  return { open };
})();

// ---------- router ----------
const ROUTES = [
  [/^\/?$/, V.home], [/^\/w\/(\d+)$/, V.week], [/^\/w\/(\d+)\/c\/(\d+)$/, V.concept], [/^\/w\/(\d+)\/sem$/, V.seminar], [/^\/w\/(\d+)\/flash$/, V.flash],
  [/^\/w\/(\d+)\/quiz$/, V.quiz], [/^\/w\/(\d+)\/apply$/, V.apply], [/^\/w\/(\d+)\/sum$/, V.summary], [/^\/w\/(\d+)\/tab$/, V.tables],
  [/^\/w\/(\d+)\/tq$/, V.tqlist], [/^\/w\/(\d+)\/tq\/([\w-]+)$/, V.tquiz], [/^\/w\/(\d+)\/exam$/, V.examlist], [/^\/w\/(\d+)\/exam\/(\d+)$/, V.exam],
  [/^\/review$/, V.review], [/^\/review\/missed$/, V.missed], [/^\/review\/hard$/, V.hard], [/^\/review\/cards$/, V.allcards], [/^\/review\/mix$/, V.mixall],
  [/^\/review\/tables\/(summary|links)$/, V.alltables], [/^\/notes$/, V.notes], [/^\/settings$/, V.settings],
];
function render() {
  const path = location.hash.replace(/^#/, '') || '/';
  let v = null;
  for (const [re, fn] of ROUTES) { const m = path.match(re); if (m) { if (/^\d+$/.test(m[1] || '') && /^\/w\//.test(path) && !W(m[1])) break; v = fn(...m.slice(1).map(x => /^\d+$/.test(x) ? +x : x)); break; } }
  if (!v) { location.hash = '#/'; return; }
  topbar.hidden = !v.back;
  if (v.back) { $('#backbtn').setAttribute('href', v.back); $('#toptitle').textContent = v.title || ''; }
  document.body.classList.toggle('is-sub', !!v.back);
  $$('a', tabs).forEach(a => a.classList.toggle('on', a.dataset.tab === v.tab));
  view.innerHTML = (v.tab ? '<div id="updhost"></div>' : '') + v.html;
  view.classList.remove('in'); void view.offsetWidth; view.classList.add('in');
  scrollTo(0, 0);
  paintUpd();
  v.mount?.(view);
}
function applyTheme() {
  const t = S.settings.theme, dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  $('meta[name="theme-color"]').content = dark ? '#0e1424' : '#f2f4f8';
}
// Table view switch and in-page jumps (the hash is the router, so these are buttons, not anchors).
view.addEventListener('click', e => {
  const b = e.target.closest('.tseg button');
  if (b) { const t = b.closest('.dtable'); t.dataset.mode = b.dataset.v; $$('.tseg button', t).forEach(x => x.classList.toggle('on', x === b)); if (t.dataset.tid) { S.settings.tview[t.dataset.tid] = b.dataset.v; save(); } return; }
  const g = e.target.closest('[data-go]');
  if (g) document.getElementById(g.dataset.go)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
});

async function boot() {
  await load();
  applyTheme();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
  try { DATA = await fetch('data.json').then(r => r.json()); }
  catch { view.innerHTML = `<div class="empty"><p>İçerik yüklenemedi. İnternet varken bir kez aç.</p></div>`; return; }
  BUILD = await fetch('build.json').then(r => r.json()).catch(() => null);
  XT = examTab({ data: () => DATA, view, I, V, W });
  if (XT.on()) { ROUTES.push(...XT.routes); $('#tab-exam').hidden = false; tabs.classList.add('five'); }
  addEventListener('hashchange', render);
  render();
  document.body.classList.add('ready');
  if ('serviceWorker' in navigator) {
    try {
      const had = !!navigator.serviceWorker.controller;
      // Tells the next version's worker that this app can show the "Güncelle" button, so it waits for the tap.
      try { await (await caches.open('afe-ucak-meta')).put('ui', new Response('2')); } catch { /* ignore */ }
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!had) return checkMedia(true); // first install: the worker has just taken control
        if (reloading) return;
        if (upd.state !== 'applying' && $('textarea:focus')) return setUpd('ready'); // never reload under someone typing
        reloading = true; flush().then(() => location.reload());
      });
      const reg = upd.reg = await navigator.serviceWorker.register('sw.js');
      if (reg.waiting && had) setUpd('ready');
      trackWorker(reg.installing);
      reg.addEventListener('updatefound', () => trackWorker(reg.installing));
      await navigator.serviceWorker.ready;
    } catch { media.err = 'Çevrimdışı kurulum yapılamadı.'; }
  }
  checkMedia(true);
  checkUpdate(false);
  addEventListener('online', () => { checkMedia(true); checkUpdate(false); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { checkUpdate(false); checkMedia(true); } });
  setInterval(() => { if (!document.hidden) { addTime(15); save(); } }, 15000);
}
boot();
