// The "Sınav" tab: a self-contained exam course. It never sends the reader to a week page; what it needs is in DATA.xc
// (built from flight/content/exam/*.json) and in the exam-technique lessons (Week 11), which are shown here inside the tab.
// State lives in S.x: { read: {"x1:0": ts, want: ts}, prac: {x1: {text, ticks}, want: {…}}, run: current timed attempt | null, runs: [finished attempts] }.
import { S, save } from './store.js';
import { esc, inline, paras, ranges, shuffle, words, mmss, $, $$ } from './util.js';
import { dataTable } from './vis.js';

export const STEPS = ['Baştan anlatım', 'Kavramlar ve modeller', 'Eleştiri', 'Bağlantılar', 'Sorular ve çözüm yolu', 'Çözümlü örnek', 'Sıra sende'];
const EXAM_DAY = Date.UTC(2027, 0, 12);
const HOW = 11; // the week whose topics teach exam technique

export function examTab({ data, view, I, V, W }) {
  const X = () => data().xc, themes = () => X()?.themes || [], T = id => themes().find(t => t.id === id);
  const st = () => (S.x ||= { read: {}, prac: {}, run: null, runs: [] });
  const how = () => data().weeks.find(d => d.week === HOW && d.v2);
  const stepsRead = t => STEPS.filter((_, i) => st().read[`${t.id}:${i}`]).length;
  const pct = () => { const l = themes(); return l.length ? Math.round(l.reduce((n, t) => n + stepsRead(t) / STEPS.length, 0) / l.length * 100) : 0; };
  const daysLeft = () => { const n = new Date(); return Math.round((EXAM_DAY - Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5); }; // calendar days
  // where a passage comes from: one source or several
  const srcText = s => (Array.isArray(s) ? s : [s]).filter(Boolean).map(x => [`Week ${x.w}`, x.slides?.length ? `slayt ${ranges([...new Set(x.slides)].sort((a, b) => a - b))}` : '', x.other_tr || ''].filter(Boolean).join(', ')).join(' · ');
  const srcs = s => srcText(s) ? `<p class="src">Kaynak: ${esc(srcText(s))}</p>` : '';
  const row = (href, ic, title, sub, state = '', cls = '') => `<a class="step ${cls}${state === 'done' ? ' done' : ''}" href="${href}"><i>${ic}</i><span><b>${title}</b><em>${sub}</em></span><u>${state === 'done' ? I.check : state}</u>${I.go}</a>`;
  const en = s => `<blockquote class="examdef" lang="en"><small lang="tr">Sınavda yazabileceğin cümle</small><p>${inline(s)}</p></blockquote>`;
  // A model's boxes. `inputs` boxes point side by side into the next one (TPB: 3); the rest is a chain; `loop` returns to the start;
  // `parts` lists elements that are not connected by arrows at all.
  const nodes = m => { const k = Math.max(1, m.inputs || 1), box = x => `<b>${esc(x)}</b>`; return m.parts ? `<div class="xnodes" lang="en">${m.nodes.map(box).join('')}</div>`
    : `<div class="xnodes" lang="en">${k > 1 ? `<div class="xin">${m.nodes.slice(0, k).map(box).join('')}</div>` : box(m.nodes[0])}${m.nodes.slice(k).map(x => `<span>${I.go}</span>${box(x)}`).join('')}${m.loop ? `<span class="xloop">${I.repeat}<em lang="tr">başa döner</em></span>` : ''}</div>`; };
  const pool = () => themes().flatMap(t => [
    { id: t.id + '-s', t, q: t.solved.q, origin: t.solved.origin_tr, solved: true },
    ...t.questions.map((x, i) => ({ id: `${t.id}-q${i}`, t, q: x.q, origin: x.origin_tr, plan: x })),
    { id: t.id + '-p', t, q: t.practice.q, origin: 'Pratik sorusu', practice: true },
  ]).filter((x, i, a) => a.findIndex(y => y.q.trim().toLowerCase() === x.q.trim().toLowerCase()) === i);
  const inPool = id => pool().find(p => p.id === id);
  // "Hocanın senden istediği": its four checks close every exam checklist. They are numbered from 100, so a topic list that
  // grows later never shifts a tick that is already saved.
  const want = () => X()?.core.want, WB = 100;
  const ticks = (items, on, base = 0) => items.map((r, k) => `<label class="tick"><input type="checkbox" data-i="${base + k}" ${on.includes(base + k) ? 'checked' : ''}><span>${inline(r)}</span></label>`).join('');
  const shared = on => want() ? `<p class="xckh">${esc(want().title_tr)}</p>${ticks(want().check, on, WB)}` : '';
  // a practice box (text and checklist) saved under S.x.prac[id]
  const pracMount = (root, id, q, title) => {
    const el = $('#xp', root), put = o => { st().prac[id] = { text: '', ticks: [], ...(st().prac[id] || {}), ...o, q, title, updated: new Date().toISOString() }; save(); };
    const grow = () => { el.style.height = 'auto'; el.style.height = Math.max(el.scrollHeight + 2, 180) + 'px'; }; grow();
    el.oninput = () => { grow(); $('#xpw', root).textContent = words(el.value) + ' kelime'; put({ text: el.value }); };
    $('#xpt', root).onchange = e => { const k = +e.target.dataset.i, cur = st().prac[id]?.ticks || []; put({ ticks: e.target.checked ? [...new Set([...cur, k])] : cur.filter(z => z !== k) }); };
  };
  const cards = id => themes().filter(t => !id || t.id === id).flatMap(t => t.cards.map((_, i) => `x:${t.id}-${i}`));
  const deck = w => (X().core.deck || []).filter(c => !w || c.w === w).map(c => `x:d-${c.id}`);
  const next = () => {
    const h = how(); if (h && !h.learn.some(c => S.read[`${HOW}:${c.id}`])) return { href: '#/x/how', small: 'Buradan başla', label: 'Soru nasıl çözülür' };
    if (want() && !st().read.want) return { href: '#/x/want', small: 'Sunum geri bildirimi', label: want().title_tr };
    for (const t of themes()) for (let i = 0; i < STEPS.length; i++) if (!st().read[`${t.id}:${i}`]) return { href: `#/x/k/${t.id}/${i}`, small: `Konu ${themes().indexOf(t) + 1} · adım ${i + 1}/${STEPS.length}`, label: t.title_tr.split(':')[0] };
    return themes().length ? { href: '#/x/try', small: 'Konular bitti', label: 'Zamanlı deneme yap' } : null;
  };
  const v = {};

  // ---------- home ----------
  v.home = () => {
    if (!X()) return null;
    const n = next(), d = daysLeft(), h = how(), hr = h ? h.learn.filter(c => S.read[`${HOW}:${c.id}`]).length : 0, nq = pool().filter(p => p.plan).length, run = st().run;
    const soon = X().core.soon || [];
    return {
      tab: 'exam',
      html: `<header class="phead"><p class="eyebrow" lang="en">Consumer Behaviour</p><h1>Sınav</h1><p class="sub">12 Ocak 2027 Salı, 14:00${d > 0 ? ` · <b>${d} gün kaldı</b>` : d === 0 ? ' · <b>bugün</b>' : ''}</p><div class="bar"><i style="width:${pct()}%"></i></div></header>
      <a class="xwarn" href="#/x/info"><b>Süreyi kontrol et</b><span>Modül belgeleri 90 dakika diyor, sınav takvimindeki yer 60 dakika. Ayrıntı künyede.</span>${I.go}</a>
      ${run ? `<a class="cta" href="#/x/try/run"><span><small>Yarım kalan deneme</small><b>Yazmaya devam et</b></span>${I.go}</a>` : n ? `<a class="cta" href="${n.href}"><span><small>${n.small}</small><b>${esc(n.label)}</b></span>${I.go}</a>` : ''}
      <h2 class="sec">1 · Önce sınavı tanı</h2><div class="steps">
        ${row('#/x/info', I.sum, 'Sınav künyesi ve puanlama', 'Tarih, biçim, süre çelişkisi, neye puan veriliyor')}
        ${h ? row('#/x/how', I.pen, 'Soru nasıl çözülür', `${h.learn.length} ders · soru kökü, plan, paragraf, eleştiri, süre`, hr === h.learn.length ? 'done' : `${hr}/${h.learn.length}`) : ''}
        ${want() ? row('#/x/want', I.target, esc(want().title_tr), 'Sunum geri bildirimi · betimlemeden eleştiriye, dar tüketici, zincir', st().read.want ? 'done' : 'Yeni') : ''}</div>
      <h2 class="sec">2 · Konular, en olasıdan başlayarak</h2><div class="steps">
        ${themes().map((t, i) => { const r = stepsRead(t); return `<a class="step${r === STEPS.length ? ' done' : ''}" href="#/x/k/${t.id}/${Math.min(STEPS.length - 1, STEPS.findIndex((_, k) => !st().read[`${t.id}:${k}`]) < 0 ? 0 : STEPS.findIndex((_, k) => !st().read[`${t.id}:${k}`]))}"><i>${i + 1}</i><span><b>${esc(t.title_tr)}</b><em>Olasılık: ${esc(t.likelihood)} · ~${t.minutes} dk</em></span><u>${r === STEPS.length ? I.check : r ? `${r}/${STEPS.length}` : ''}</u>${I.go}</a>`; }).join('')}
        ${soon.map((s, i) => `<div class="step off"><i>${themes().length + i + 1}</i><span><b>${esc(s)}</b><em>Bir sonraki güncellemede</em></span></div>`).join('')}</div>
      <h2 class="sec">3 · Soru bankası</h2><div class="steps">
        ${row('#/x/q', I.quiz, 'Olası sorular', `${nq} soru · her birinin çözüm yolu ve birleştirilecek haftalar`)}
        ${row('#/x/mock', I.check, 'Çözümlü sınav soruları', `${themes().length} tam model cevap · mock kâğıdı dahil`)}
        ${h?.exam?.length ? row('#/x/mix', I.link, 'Karma sorular', `${h.exam.length} soru · birden fazla konuyu birleştirir, model iskeletli`) : ''}</div>
      <h2 class="sec">4 · Kendini dene</h2><div class="steps">
        ${row('#/x/try', I.target, 'Zamanlı deneme', '5 soru çek, 2 seç, süreyle yaz', st().runs.length ? `${st().runs.length}` : '')}
        ${row('#/x/cards', I.cards, 'Ezber kartları', `${cards().length + deck().length} kart · kavram, yazar, yıl, örnek`, cards().filter(k => S.srs[k]).length ? `${cards().filter(k => S.srs[k]).length}/${cards().length}` : '')}</div>
      <h2 class="sec">5 · Son tekrar</h2><div class="steps">
        ${row('#/x/must', I.table, 'Mutlaka bil', 'Kavram, yazar, yıl listesi ve karıştırılan çiftler')}
        ${row('#/x/last', I.repeat, 'Son 24 saat', 'Sınavdan önce okunacak tek sayfa')}</div>
      <p class="mut xnote">Konu sırası bizim tahminimiz: mock kâğıdına, ders sonu sorularına ve seminerlere dayanıyor. Ders, Week 1–10'un tamamının sınava dahil olduğunu ve tek bir soruya göre çalışmanın hata olduğunu söylüyor.</p>`,
    };
  };

  // ---------- facts and marking ----------
  v.info = () => { const c = X().core; return {
    back: '#/x', title: 'Sınav künyesi',
    html: `<header class="chead"><p class="eyebrow">Sınav künyesi</p><h1>Ne biliyoruz, nereden biliyoruz?</h1></header>
      <aside class="box warn"><h4>Çelişki: süre 90 mı, 60 mı?</h4>${paras(c.conflict_tr)}</aside>
      <div class="xfacts">${c.facts.map(f => `<div class="${f.flag ? 'flag' : ''}"><small>${esc(f.k)}</small><b>${inline(f.v)}</b><em>${esc(f.src)}</em></div>`).join('')}</div>
      <h2 class="sec">Neye puan veriliyor?</h2><p class="lead">${inline(c.marking_tr)}</p>
      ${c.marking.map(m => `<div class="pstep"><h4 lang="en">${esc(m.h)}</h4>${paras(m.tr)}</div>`).join('')}
      <h2 class="sec">Yüksek ve düşük not alan kâğıt</h2>${dataTable({ id: 'xhl', columns: ['', 'Yüksek not', 'Düşük not'], rows: c.highlow }, S.settings.tview.xhl)}<p class="src">Kaynak: Week 11, slayt 13–14 ve 16</p>
      <h2 class="sec">Süre planı</h2>${dataTable({ id: 'xtime', columns: ['İş', '90 dakika ise (soru başına 45)', '60 dakika ise (soru başına 30)'], rows: c.time }, S.settings.tview.xtime || 'grid')}<p class="src">${esc(c.time_src)}</p>
      <nav class="pager"><span></span><a class="btn primary" href="${how() ? '#/x/how' : '#/x'}">${how() ? 'Soru nasıl çözülür' : 'Tamam'}${I.go}</a></nav>`,
  }; };

  // ---------- exam technique: the Week 11 lessons, shown inside this tab ----------
  v.how = () => { const d = how(); if (!d) return null; return {
    back: '#/x', title: 'Soru nasıl çözülür',
    html: `<header class="chead"><p class="eyebrow">Sınav tekniği</p><h1>Soru nasıl çözülür</h1></header><p class="lead">${inline(d.summary_tr)}</p>
      <div class="steps">${d.learn.map((c, i) => `<a class="step${S.read[`${HOW}:${c.id}`] ? ' done' : ''}" href="#/x/how/${i}"><i>${i + 1}</i><span><b>${esc(c.concept)}</b><em>~${(c.deep?.min || 3) + 4} dk · ${c.deep?.quiz.length || 0} soruluk quiz</em></span><u>${S.read[`${HOW}:${c.id}`] ? I.check : ''}</u>${I.go}</a>`).join('')}</div>
      ${d.tables?.length ? `<h2 class="sec">Tablolar</h2>${d.tables.filter(t => t.kind !== 'links').map(t => `<section class="tblock"><h2>${inline(t.title_tr)}</h2>${t.intro_tr ? `<p class="mut">${inline(t.intro_tr)}</p>` : ''}${dataTable(t, S.settings.tview[t.id])}</section>`).join('')}` : ''}`,
  }; };
  const inTab = h => h.replaceAll(`href="#/w/${HOW}/c/`, 'href="#/x/how/').replaceAll(`href="#/w/${HOW}/tq/`, 'href="#/x/tq/').replaceAll(`href="#/w/${HOW}"`, 'href="#/x/how"');
  v.howto = n => { const d = how(); if (!d) return null; const c = V.concept(HOW, n); return { ...c, back: '#/x/how', title: `Soru çözme · ${Math.min(+n + 1, d.learn.length)}/${d.learn.length}`, html: inTab(c.html) }; };
  v.howq = id => { const d = how(); if (!d) return null; const i = Math.max(0, d.learn.findIndex(x => x.id === id)); return V.tquiz(HOW, id, { back: `#/x/how/${i}`, title: 'Soru çözme · quiz', next: i < d.learn.length - 1 ? { href: `#/x/how/${i + 1}`, label: 'Sonraki ders' } : { href: '#/x', label: 'Konulara geç' } }); };

  // ---------- the presentation feedback, turned into exam advice ----------
  v.want = () => {
    const w = want(); if (!w) return null;
    const p = st().prac.want || { text: '', ticks: [] }, KEYS = ['ladder', 'pair', 'consumer', 'chain', 'cite', 'try'], strong = w.pair.rows.map(r => r.strong).join(' '), tried = w.try.strong.map(s => s.en).join(' ');
    const sec = (k, html) => `<section class="dsec" id="wn-${k}"><h2><i>${KEYS.indexOf(k) + 1}</i>${inline(w[k].h)}</h2>${html}${srcs(w[k].src)}</section>`;
    const table = (id, t, mode) => `<h3 class="xh3">${inline(t.title_tr)}</h3>${dataTable({ id, columns: t.columns, rows: t.rows }, S.settings.tview[id] || mode)}`;
    const list = t => `<h3 class="xh3">${inline(t.title_tr)}</h3><div class="xparts">${t.rows.map(([k, q, e]) => `<div><b>${inline(k)}</b><span>${inline(q)}</span><p${t.en ? ' lang="en"' : ''}>${inline(e)}</p></div>`).join('')}</div>`;
    const link = (k, word, s) => `<li><small>${k}${word ? `<b lang="en">${word}</b>` : ''}</small><p lang="en">${inline(s)}</p></li>`;
    const whole = (label, s) => `<div class="xans"><small>${label} · ${words(s)} kelime</small><div lang="en">${paras(s)}</div></div>`;
    return {
      back: '#/x', title: w.title_tr,
      html: `<header class="chead"><p class="eyebrow">${esc(w.sub_tr)}</p><h1>${esc(w.title_tr)}</h1></header><p class="lead">${inline(w.lead_tr)}</p>
        <div class="xsaid">${w.said.map(s => `<div class="${s.good ? 'good' : ''}"><small>${s.good ? 'Koru' : 'Değiştir'}</small><b>${inline(s.fb)}</b><span>${inline(s.ex)}</span>${s.to ? `<em>Bölüm ${esc(s.to)}</em>` : ''}</div>`).join('')}</div>
        <nav class="toc" aria-label="Bölümler">${KEYS.map((k, i) => `<button data-go="wn-${k}">${i + 1}. ${esc(w[k].short)}</button>`).join('')}</nav>
        ${sec('ladder', `${paras(w.ladder.tr)}<ol class="xladder">${w.ladder.rungs.map((r, i) => `<li class="r${i + 1}"><i>${i + 1}</i><div><b>${esc(r.k)}</b><p lang="en">${inline(r.en)}</p><em>${inline(r.tr)}</em></div></li>`).join('')}</ol><aside class="box tip"><p>${inline(w.ladder.after_tr)}</p></aside>${list(w.moves)}`)}
        ${sec('pair', `<div class="xq"><small>${esc(w.pair.q_tr)}</small><p lang="en">${inline(w.pair.q)}</p></div>${paras(w.pair.tr)}
          ${w.pair.rows.map((r, i) => `<div class="xrow"><h4>${i + 1}. ${esc(r.k)}</h4><div class="xcols"><div class="weak"><small>Zayıf</small>${r.weak ? `<p lang="en">${inline(r.weak)}</p>` : '<p class="none">Bu adım yok.</p>'}</div><div class="strong"><small>Güçlü</small><p lang="en">${inline(r.strong)}</p></div></div><em>${inline(r.tr)}</em></div>`).join('')}
          ${whole('Güçlü paragrafın tamamı', strong)}<ul class="bul">${w.pair.why_tr.map(x => `<li>${inline(x)}</li>`).join('')}</ul>`)}
        ${sec('consumer', `${paras(w.consumer.tr)}${list(w.consumer.parts)}${en(w.consumer.line_en)}${paras(w.consumer.use_tr)}${table('xw-wide', w.consumer.wide, 'cards')}
          <h3 class="xh3">Üç tuzak</h3><ul class="bul">${w.consumer.traps_tr.map(x => `<li>${inline(x)}</li>`).join('')}</ul>${en(w.consumer.limit_en)}`)}
        ${sec('chain', `${paras(w.chain.tr)}<div class="xlinks broken"><h4>Kopuk zincir</h4><ol>${w.chain.broken.steps.map(([k, s]) => link(k, '', s)).join('')}</ol><p>${inline(w.chain.broken.tr)}</p></div>${paras(w.chain.intro_tr)}
          ${w.chain.items.filter(x => T(x.t)).map(x => `<details class="fold xqq"><summary><em>Konu ${themes().indexOf(T(x.t)) + 1} · ${esc(T(x.t).title_tr.split(':')[0])}</em><span lang="en">${inline(x.who)}</span></summary><div class="xlinks"><ol>${link('İçgörü', '', x.insight)}${link('Teori', 'because', x.theory)}${link('Öneri', 'so', x.reco)}${link('Sınır', 'however', x.limit)}</ol></div></details>`).join('')}<p class="mut">${inline(w.chain.note_tr)}</p>`)}
        ${sec('cite', `${paras(w.cite.tr)}${w.cite.rows.map(([a, b]) => `<div class="xrow"><div class="xcols"><div class="weak"><small>${esc(w.cite.columns[0])}</small><p lang="en">${inline(a)}</p></div><div class="strong"><small>${esc(w.cite.columns[1])}</small><p lang="en">${inline(b)}</p></div></div></div>`).join('')}${paras(w.cite.after_tr)}`)}
        ${sec('try', `<div class="xq"><small>${esc(w.try.q_tr)}</small><p lang="en">${inline(w.try.q)}</p></div><div class="xcols one"><div class="weak"><small>Betimleyen paragraf</small><p lang="en">${inline(w.try.weak)}</p></div></div>
          <section class="work"><h3>Güçlü hâli</h3><p class="prompt">${inline(w.try.prompt_tr)}</p><textarea class="note" id="xp" rows="9" placeholder="For students who …">${esc(p.text)}</textarea><div class="row"><span class="saved on" id="xpw">${words(p.text)} kelime</span></div></section>
          <details class="fold"><summary>Takılırsan: dört soru</summary><ul class="bul">${w.try.hint_tr.map(x => `<li>${inline(x)}</li>`).join('')}</ul></details>
          <details class="fold"><summary>Model paragraf (önce kendin yaz)</summary>${w.try.strong.map(s => `<div class="xsent"><p lang="en">${inline(s.en)}</p><em>${inline(s.tr)}</em></div>`).join('')}${whole('Paragrafın tamamı', tried)}</details>
          <h3 class="xh3">Kontrol listesi</h3><div id="xpt">${ticks(w.check, p.ticks, WB)}${ticks(w.try.check, p.ticks)}</div><p class="mut">${inline(w.check_tr)}</p>`)}
        <nav class="pager"><a class="btn ghost" href="${how() ? '#/x/how' : '#/x'}">${I.back}Soru nasıl çözülür</a><a class="btn primary nextb" href="#/x">Okudum${I.check}</a></nav>`,
      mount(root) { $('.nextb', root).addEventListener('click', () => { st().read.want ||= Date.now(); save(); }); pracMount(root, 'want', w.try.q, w.title_tr); },
    };
  };

  // questions that combine themes (from the same technique lessons), with a plan, two model paragraphs and a checklist
  v.mix = () => { const d = how(); if (!d?.exam?.length) return null; return {
    back: '#/x', title: 'Karma sorular',
    html: `<header class="chead"><p class="eyebrow">Soru bankası</p><h1>Karma sorular</h1></header><p class="lead">Bu sorular tek konuya sığmaz. Önce hangi iki ya da üç konuyu birleştireceğini söyle, planını yaz, sonra model iskeletle karşılaştır.</p>
      <div class="steps">${d.exam.map((x, i) => { const z = S.exam[x.id]; return `<a class="step${z?.outline ? ' done' : ''}" href="#/x/mix/${i}"><i>${i + 1}</i><span><b class="clamp" lang="en">${esc(x.q)}</b><em>${esc(x.origin_tr)}</em></span><u>${z?.outline ? I.check : ''}</u>${I.go}</a>`; }).join('')}</div>`,
  }; };
  v.mixq = n => { const c = how() && V.exam(HOW, n, shared); return c ? { ...c, back: '#/x/mix', title: `Karma soru ${n + 1}`, html: c.html.replaceAll(`href="#/w/${HOW}/exam/`, 'href="#/x/mix/').replaceAll(`href="#/w/${HOW}"`, 'href="#/x/mix"').replace('Haftaya dön', 'Listeye dön') } : null; };

  // ---------- a theme: seven steps ----------
  const body = [
    t => `<div class="xwhy"><h4>Neden çıkar?</h4>${paras(t.why_tr)}</div><nav class="toc" aria-label="Bölümler">${t.start.map((s, i) => `<button data-go="st-${i}">${esc(s.h)}</button>`).join('')}</nav>
      ${t.start.map((s, i) => `<section class="dsec" id="st-${i}"><h2><i>${i + 1}</i>${inline(s.h)}</h2>${paras(s.tr)}${srcs(s.src)}</section>`).join('')}`,
    t => `<h2 class="sec">Kavramlar ve yazarlar</h2>${dataTable({ id: t.id + '-c', columns: ['Kavram', 'Yazar / yıl', 'Ana fikir', 'Örnek', 'Kaynak'], rows: t.concepts.map(c => [c.term, c.who, c.idea_tr, c.ex_tr, srcText(c.src)]) }, S.settings.tview[t.id + '-c'])}
      <h2 class="sec">Modeller: nasıl çizilir?</h2>${t.models.map(m => `<div class="pstep xmodel"><p class="theory" lang="en">${inline(m.name)}</p><p>${inline(m.for_tr)}</p>${nodes(m)}<ol class="bul num">${m.draw_tr.map(x => `<li>${inline(x)}</li>`).join('')}</ol>${en(m.line_en)}${srcs(m.src)}</div>`).join('')}
      <h2 class="sec">Cevapta kullanılacak örnekler</h2>${t.examples.map(x => `<div class="pstep"><p class="theory" lang="en">${inline(x.brand)}</p>${paras(x.what_tr)}<dl><div><dt>Cevapta nasıl kullanılır</dt><dd>${inline(x.use_tr)}</dd></div></dl>${srcs(x.src)}</div>`).join('')}`,
    t => `<p class="lead">Yüksek not, teoriyi anlatmaktan çok tartmaktan gelir. Her tartışmanın sonunda sınavda yazabileceğin bir cümle var.</p>${t.critique.map((x, i) => `<section class="dsec"><h2><i>${i + 1}</i>${inline(x.h)}</h2>${paras(x.tr)}${en(x.en)}${srcs(x.src)}</section>`).join('')}`,
    t => `<p class="lead">Sorular çoğu zaman birden fazla haftayı birleştirir. Bu bağlantılar cevabını tek haftalık bir özetten ayırır.</p>${t.synthesis.map((x, i) => `<section class="dsec"><h2><i>${i + 1}</i><span lang="en">${inline(x.with)}</span></h2>${paras(x.tr)}${en(x.en)}<p class="src">Kaynak: Week ${x.w}</p></section>`).join('')}`,
    t => `<h2 class="sec">Bu konuda gelebilecek sorular</h2>${t.questions.map(x => qBlock(x, t)).join('')}
      <h2 class="sec">Hangi soruda hangi bileşim?</h2>${t.combos.map(c => `<div class="pstep"><h4>${inline(c.ask_tr)}</h4><p class="theory" lang="en">${inline(c.use)}</p><p>${inline(c.why_tr)}</p><dl><div><dt>Riski</dt><dd>${inline(c.risk_tr)}</dd></div></dl></div>`).join('')}
      <aside class="box tip"><h4>Hocanın puan verdiği noktalar</h4><ul class="bul">${t.points.map(x => `<li>${inline(x)}</li>`).join('')}</ul></aside>`,
    t => solvedHtml(t),
    t => { const p = st().prac[t.id] || { text: '', ticks: [] }; return `<div class="xq"><small>Pratik sorusu</small><p lang="en">${inline(t.practice.q)}</p></div>
      <section class="work"><h3>Cevabın</h3><p class="prompt">Önce 5 dakikada plan yaz, sonra en az girişi ve bir gövde paragrafını tam yaz. İstersen klavyedeki mikrofonla söyle.</p><textarea class="note" id="xp" rows="9" placeholder="Plan: …">${esc(p.text)}</textarea><div class="row"><span class="saved on" id="xpw">${words(p.text)} kelime</span></div></section>
      <details class="fold"><summary>Takılırsan: ipuçları</summary><ul class="bul">${t.practice.hint_tr.map(x => `<li>${inline(x)}</li>`).join('')}</ul></details>
      <h2 class="sec">Kontrol listesi</h2><div id="xpt">${ticks(t.practice.check, p.ticks)}${shared(p.ticks)}</div>
      ${t.check?.length ? `<details class="fold"><summary>Sınavdan önce kontrol et (${t.check.length})</summary><p class="mut">Bunlar ders malzemesinde yazmıyor ya da bizim yorumumuz.</p><ul class="bul">${t.check.map(x => `<li>${inline(x)}</li>`).join('')}</ul></details>` : ''}`; },
  ];
  const qBlock = (x, t) => `<details class="fold xqq"><summary><span lang="en">${inline(x.q)}</span><em>${esc(x.origin_tr)}</em></summary><h4>Soru kökü ne istiyor</h4><p>${inline(x.root_tr)}</p><h4>Çözüm yolu</h4><ol class="bul num">${x.path_tr.map(s => `<li>${inline(s)}</li>`).join('')}</ol><h4>Birleştir</h4><p>${t.weeks.map(w => `Week ${w}`).join(' + ')}</p><h4 class="bad">Tuzak</h4><p>${inline(x.trap_tr)}</p></details>`;
  const solvedHtml = t => { const s = t.solved, n = s.answer.reduce((a, p) => a + words(p.en), 0); return `<div class="xq"><small>${esc(s.origin_tr)}</small><p lang="en">${inline(s.q)}</p></div>
      <nav class="toc" aria-label="Bölümler"><button data-go="sv-0">Düşünce süreci</button><button data-go="sv-1">Plan</button><button data-go="sv-2">Model cevap</button><button data-go="sv-3">Neden yüksek not</button></nav>
      <section class="dsec" id="sv-0"><h2><i>1</i>Adım adım düşünce süreci</h2>${s.thinking.map((x, i) => `<div class="pstep"><h4>${i + 1}. ${inline(x.h)}</h4>${paras(x.tr)}</div>`).join('')}</section>
      <section class="dsec" id="sv-1"><h2><i>2</i>Kâğıdın kenarındaki plan</h2><div class="xplan" lang="en">${s.plan.map(x => `<p>${inline(x)}</p>`).join('')}</div></section>
      <section class="dsec" id="sv-2"><h2><i>3</i>Tam model cevap</h2><p class="mut">${n} kelime. Her paragrafın altında ne iş yaptığı yazıyor.</p>${s.answer.map(p => `<div class="xans"><small>${esc(p.label_tr)}</small><div lang="en">${paras(p.en)}</div><em>${inline(p.note_tr)}</em></div>`).join('')}<aside class="box"><h4>Süre 60 dakikaysa</h4><p>Bu cevap soru başına 45 dakikaya göre yazıldı. 30 dakikan varsa yaklaşık 600 kelime hedefle: girişi, tezi en çok taşıyan üç gövde paragrafını ve sonucu tut; her paragrafta bir teori, bir örnek ve bir sınır kalsın (öneri bizim).</p></aside></section>
      <section class="dsec" id="sv-3"><h2><i>4</i>Bu cevap neden yüksek not alır?</h2><ul class="bul">${s.why_tr.map(x => `<li>${inline(x)}</li>`).join('')}</ul><aside class="box tip"><h4>Notu bir basamak daha yükselten nüanslar</h4><ul class="bul">${s.raise_tr.map(x => `<li>${inline(x)}</li>`).join('')}</ul></aside></section>`; };
  v.theme = (id, n) => {
    const t = T(id); if (!t) return null; n = Math.min(STEPS.length - 1, Math.max(0, +n || 0));
    const i = themes().indexOf(t), after = n < STEPS.length - 1 ? `#/x/k/${id}/${n + 1}` : '#/x';
    return {
      back: '#/x', title: `Konu ${i + 1} · ${STEPS[n]}`,
      html: `<div class="dots">${STEPS.map((_, k) => `<i class="${k === n ? 'on' : ''}${st().read[`${id}:${k}`] ? ' done' : ''}"></i>`).join('')}</div>
        <header class="chead"><p class="eyebrow">Adım ${n + 1}/${STEPS.length} · ${STEPS[n]}</p><h1>${esc(t.title_tr)}</h1><p class="auth" lang="en">${esc(t.title)}</p></header>
        <nav class="xsteps" aria-label="Adımlar">${STEPS.map((s, k) => `<a href="#/x/k/${id}/${k}" class="${k === n ? 'on' : ''}">${k + 1}. ${s}</a>`).join('')}</nav>
        ${body[n](t)}
        <nav class="pager">${n > 0 ? `<a class="btn ghost" href="#/x/k/${id}/${n - 1}">${I.back}Önceki</a>` : '<span></span>'}<a class="btn primary nextb" href="${after}">${n < STEPS.length - 1 ? STEPS[n + 1] : 'Konuyu bitir'}${I.go}</a></nav>`,
      mount(root) {
        $('.nextb', root).addEventListener('click', () => { st().read[`${id}:${n}`] ||= Date.now(); save(); });
        $('.xsteps .on', root)?.scrollIntoView({ inline: 'center', block: 'nearest' }); scrollTo(0, 0);
        if (n === STEPS.length - 1) pracMount(root, id, t.practice.q, t.title_tr);
      },
    };
  };

  // ---------- question bank ----------
  v.bank = () => ({
    back: '#/x', title: 'Olası sorular',
    html: `<header class="chead"><p class="eyebrow">Soru bankası</p><h1>Olası sorular</h1></header><p class="lead">Her soruya dokun: soru kökünün ne istediğini, çözüm yolunu, birleştirilecek haftaları ve tuzağı gör. Önce kendin 2 dakika düşün.</p>
      ${themes().map((t, i) => `<h2 class="sec">${i + 1} · ${esc(t.title_tr)}</h2>${t.questions.map(x => qBlock(x, t)).join('')}`).join('')}`,
  });
  v.mock = () => ({
    back: '#/x', title: 'Çözümlü sınav soruları',
    html: `<header class="chead"><p class="eyebrow">Soru bankası</p><h1>Çözümlü sınav soruları</h1></header><p class="lead">Her biri aynı düzende: soru, düşünce süreci, plan, tam model cevap, neden yüksek not aldığı.</p>
      <div class="steps">${themes().map((t, i) => `<a class="step${st().read[`${t.id}:5`] ? ' done' : ''}" href="#/x/k/${t.id}/5"><i>${i + 1}</i><span><b class="clamp" lang="en">${esc(t.solved.q)}</b><em>${esc(t.solved.origin_tr)}</em></span><u>${st().read[`${t.id}:5`] ? I.check : ''}</u>${I.go}</a>`).join('')}</div>`,
  });

  // ---------- flashcards (spaced repetition, same engine as the weeks; keys "x:<theme>-<n>") ----------
  v.cards = () => { const due = [...cards(), ...deck()].filter(k => S.srs[k] && S.srs[k].due <= new Date().toLocaleDateString('en-CA')), fresh = cards().filter(k => !S.srs[k]); return {
    back: '#/x', title: 'Ezber kartları',
    html: `<header class="chead"><p class="eyebrow">Ezber</p><h1>Ezber kartları</h1></header><p class="lead">Ön yüzde kavram, arkada tanım, yazar, yıl ve örnek. “Bilmedim” dediğin kart aynı turda geri gelir; bildiklerin aralıklarla yeniden karşına çıkar.</p>
      <div class="steps">${due.length ? row('#/x/cards/due', I.repeat, 'Tekrar zamanı gelenler', 'Aralıklı tekrar', `${due.length}`) : ''}${fresh.length ? row('#/x/cards/new', I.cards, 'Hiç görmediklerin', 'En olası konudan başlar', `${fresh.length}`) : ''}${row('#/x/cards/all', I.target, 'Hepsi karışık', `${cards().length} kart`)}</div>
      <h2 class="sec">Konuya göre</h2><div class="steps">${themes().map((t, i) => row(`#/x/cards/${t.id}`, i + 1, esc(t.title_tr), `${t.cards.length} kart`, `${cards(t.id).filter(k => S.srs[k]).length}/${t.cards.length}`)).join('')}</div>
      ${deck().length ? `<h2 class="sec">Modülün tamamı, kısa kartlar</h2><p class="mut">Çalışma notlarındaki ${deck().length} kart. Sınav Week 1'i de kapsadığı için o da burada.</p><div class="steps">${[...new Set(X().core.deck.map(c => c.w))].map(w => row(`#/x/cards/w${w}`, w, `Week ${w}`, `${deck(w).length} kart`, `${deck(w).filter(k => S.srs[k]).length}/${deck(w).length}`)).join('')}</div>` : ''}`,
  }; };
  v.cardrun = w => { const td = new Date().toLocaleDateString('en-CA'), k = w === 'all' ? cards() : w === 'due' ? [...cards(), ...deck()].filter(x => S.srs[x] && S.srs[x].due <= td) : w === 'new' ? cards().filter(x => !S.srs[x]).slice(0, 20) : /^w\d/.test(w) ? deck(+w.slice(1)) : cards(w); return k.length ? V.flashrun(k, '#/x/cards', 'Ezber kartları') : v.cards(); };
  const card = key => { const e = /^x:d-(\w+)$/.exec(key), dc = e && (X()?.core.deck || []).find(c => c.id === e[1]); if (dc) return { front: dc.front, back: dc.back, back_tr: dc.back_tr, label: `Week ${dc.w}` }; const m = /^x:(x\d)-(\d+)$/.exec(key), t = m && T(m[1]), c = t?.cards[+m[2]]; return c ? { front: c.front, back: c.back, back_tr: c.back_tr, ex: c.ex_tr, label: `Konu ${themes().indexOf(t) + 1}` } : null; };

  // ---------- timed practice ----------
  const CHECK = ['Tanım var mı? Ana kavramı ilk paragrafta tanımladım.', 'Teori var mı? En az iki teoriyi yazarıyla andım.', 'Örnek var mı? Her teoriye bir marka ya da durum bağladım.', 'Eleştiri var mı? En az iki teorinin sınırını yazdım.', 'Sorunun her parçasına cevap verdim.', 'Haftalar arası en az bir bağlantı kurdum.', 'Sonuçta özet değil yargı yazdım.', 'Paragraf yazdım, madde işareti kullanmadım.'];
  const checkN = () => CHECK.length + (want()?.check.length || 0);
  const left = r => r.on ? Math.max(0, r.left - (Date.now() - r.at) / 1000) : r.left;
  let draw5 = null, picks = [], mins = 90;
  v.try = () => {
    const five = () => { const by = new Map(); for (const p of shuffle(pool())) if (!by.has(p.t.id)) by.set(p.t.id, p); return shuffle([...by.values()]).slice(0, 5).map(p => p.id); };
    if (st().run) return v.run();
    draw5 = (draw5 || five()).filter(inPool); if (draw5.length < Math.min(5, themes().length)) draw5 = five(); picks = picks.filter(p => draw5.includes(p));
    const runs = st().runs;
    return {
      back: '#/x', title: 'Zamanlı deneme',
      html: `<header class="chead"><p class="eyebrow">Zamanlı deneme</p><h1>Sınavdaki gibi: 2 soru seç</h1></header><p class="lead">Gerçek kâğıtta 5 sorudan 2'sini cevaplayacaksın. Önce hepsini oku, sonra örnek ve eleştiri bulabildiğin ikisini seç.</p>
        <h2 class="sec">Süre</h2><div class="seg" id="xm"><button data-m="90" class="${mins === 90 ? 'on' : ''}">90 dk</button><button data-m="60" class="${mins === 60 ? 'on' : ''}">60 dk</button><button data-m="45" class="${mins === 45 ? 'on' : ''}">Tek soru, 45 dk</button></div>
        <h2 class="sec">Sorular</h2><div id="xf">${draw5.map((id, i) => { const p = inPool(id); return `<button class="xpick${picks.includes(id) ? ' on' : ''}" data-id="${id}"><i>${i + 1}</i><span lang="en">${inline(p.q)}</span></button>`; }).join('')}</div>
        <div class="row"><button class="btn ghost" id="xnew">Başka sorular çek</button><button class="btn primary" id="xgo" disabled>Başla</button></div>
        ${runs.length ? `<h2 class="sec">Önceki denemelerin</h2><div class="steps">${runs.map((r, i) => ({ r, i })).reverse().map(({ r, i }) => row(`#/x/try/${i}`, i + 1, new Date(r.done).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }), `${r.qs.length} soru · ${Object.values(r.text).reduce((n, t) => n + words(t), 0)} kelime · ${Math.round(r.used / 60)} dk`, `${Object.values(r.ticks).reduce((n, t) => n + t.length, 0)}/${r.qs.length * checkN()}`)).join('')}</div>` : ''}`,
      mount(root) {
        const need = () => mins === 45 ? 1 : 2, ready = () => { $('#xgo', root).disabled = picks.length !== need(); $('#xgo', root).textContent = picks.length === need() ? 'Başla' : `${need() - picks.length > 0 ? need() - picks.length : 0} soru daha seç`; $$('.xpick', root).forEach(b => b.classList.toggle('on', picks.includes(b.dataset.id))); };
        ready();
        $('#xm', root).onclick = e => { const b = e.target.closest('button'); if (!b) return; mins = +b.dataset.m; picks = picks.slice(0, need()); $$('#xm button', root).forEach(x => x.classList.toggle('on', x === b)); ready(); };
        $('#xf', root).onclick = e => { const b = e.target.closest('.xpick'); if (!b) return; const id = b.dataset.id; picks = picks.includes(id) ? picks.filter(x => x !== id) : [...picks, id].slice(-need()); ready(); };
        $('#xnew', root).onclick = () => { draw5 = null; picks = []; const a = v.try(); view.innerHTML = a.html; a.mount(view); scrollTo(0, 0); };
        $('#xgo', root).onclick = () => { st().run = { qs: picks.slice(), q: Object.fromEntries(picks.map(id => [id, inPool(id).q])), mins, left: mins * 60, on: true, at: Date.now(), text: {}, started: new Date().toISOString() }; picks = []; draw5 = null; save(); location.hash = '#/x/try/run'; };
      },
    };
  };
  let tick = null;
  v.run = () => {
    const r = st().run; if (!r) return v.try(); let cur = 0;
    return {
      back: '#/x', title: 'Zamanlı deneme',
      html: `<div class="xtimer" id="xt"><b id="xl"></b><span id="xs"></span><button class="btn ghost" id="xpause"></button></div>
        ${r.qs.length > 1 ? `<div class="seg" id="xqs">${r.qs.map((_, i) => `<button data-i="${i}" class="${i ? '' : 'on'}">Soru ${i + 1}</button>`).join('')}</div>` : ''}
        <div class="xq"><small id="xqn"></small><p lang="en" id="xqt"></p></div><textarea class="note" id="xa" rows="16" placeholder="Önce 5 satırlık plan, sonra paragraflar…"></textarea>
        <div class="row"><span class="saved on" id="xw"></span><button class="btn primary" id="xend">Bitir ve kontrol et</button></div><p class="mut">Yazdıkların her harfte bu telefona kaydedilir. Uygulamayı kapatsan da süre işlemeye devam eder; durdurmak için Duraklat'a bas.</p>`,
      mount(root) {
        const el = $('#xa', root), per = r.mins * 60 / r.qs.length;
        const paint = () => { const s = left(r); $('#xl', root).textContent = mmss(s); $('#xt', root).classList.toggle('low', s < 300); $('#xs', root).textContent = !r.on ? 'Duraklatıldı' : s <= 0 ? 'Süre doldu' : r.qs.length > 1 ? (s > per ? `1. soru için ${mmss(s - per)}` : '2. soruda olmalısın') : 'Kalan süre'; $('#xpause', root).textContent = r.on ? 'Duraklat' : 'Devam et'; };
        const show = () => { const id = r.qs[cur]; $('#xqn', root).textContent = `Soru ${cur + 1} · 50 puan`; $('#xqt', root).innerHTML = inline(r.q[id]); el.value = r.text[id] || ''; grow(); };
        const grow = () => { el.style.height = 'auto'; el.style.height = Math.max(el.scrollHeight + 2, 320) + 'px'; $('#xw', root).textContent = words(el.value) + ' kelime'; };
        show(); paint(); clearInterval(tick);
        tick = setInterval(() => { if (!root.contains(el) || !document.body.contains(el)) return clearInterval(tick); paint(); }, 1000);
        el.oninput = () => { r.text[r.qs[cur]] = el.value; grow(); save(); };
        const qs = $('#xqs', root); if (qs) qs.onclick = e => { const b = e.target.closest('button'); if (!b) return; cur = +b.dataset.i; $$('button', qs).forEach(x => x.classList.toggle('on', x === b)); show(); };
        $('#xpause', root).onclick = () => { if (r.on) { r.left = left(r); r.on = false; } else { r.at = Date.now(); r.on = true; } save(); paint(); };
        $('#xend', root).onclick = () => { clearInterval(tick); const s = left(r); st().runs.push({ qs: r.qs, q: r.q, mins: r.mins, used: Math.round(r.mins * 60 - s), text: r.text, ticks: {}, started: r.started, done: new Date().toISOString() }); st().run = null; save(); location.hash = `#/x/try/${st().runs.length - 1}`; };
      },
    };
  };
  v.result = n => {
    const r = st().runs[n]; if (!r) return v.try();
    return {
      back: '#/x/try', title: 'Denemeni kontrol et',
      html: `<header class="chead"><p class="eyebrow">Deneme ${n + 1} · ${Math.round(r.used / 60)} dk</p><h1>Kendi kâğıdını oku</h1></header><p class="lead">Hoca gibi oku: her madde için kâğıtta parmağını koyabildiğin bir cümle var mı?</p>
        ${r.qs.map((id, i) => { const p = inPool(id), k = r.ticks[id] || []; return `<section class="dsec"><h2><i>${i + 1}</i>Soru ${i + 1}</h2><div class="xq"><p lang="en">${inline(r.q[id])}</p></div>
          <details class="fold"><summary>Yazdığın cevap (${words(r.text[id])} kelime)</summary>${(r.text[id] || '').trim() ? `<div class="xmine">${esc(r.text[id]).replace(/\n/g, '<br>')}</div>` : '<p class="mut">Bu soruya bir şey yazmadın.</p>'}</details>
          <div class="xck" data-id="${id}">${ticks(CHECK, k)}${shared(k)}</div>
          ${p ? `<a class="btn ghost wide" href="#/x/k/${p.t.id}/${p.solved ? 5 : p.practice ? 6 : 4}">${p.solved ? 'Model cevapla karşılaştır' : 'Çözüm yoluyla karşılaştır'}${I.go}</a>` : ''}</section>`; }).join('')}
        <nav class="pager"><span></span><a class="btn primary" href="#/x">Tamam${I.check}</a></nav>`,
      mount(root) { $$('.xck', root).forEach(b => { b.onchange = e => { const id = b.dataset.id, j = +e.target.dataset.i, c = r.ticks[id] || []; r.ticks[id] = e.target.checked ? [...new Set([...c, j])] : c.filter(z => z !== j); save(); }; }); },
    };
  };

  // ---------- last revision ----------
  v.must = () => ({
    back: '#/x', title: 'Mutlaka bil',
    html: `<header class="chead"><p class="eyebrow">Son tekrar</p><h1>Mutlaka bil</h1></header><p class="lead">Sağ tarafı elinle kapat, kavramı görünce yazarı, yılı ve örneği söyle.</p>
      <nav class="toc">${themes().map((t, i) => `<button data-go="m-${t.id}">${i + 1}. ${esc(t.title_tr.split(':')[0])}</button>`).join('')}<button data-go="m-pairs">Karıştırılan çiftler</button></nav>
      ${themes().map((t, i) => `<section class="tblock" id="m-${t.id}"><h2>${i + 1}. ${esc(t.title_tr)}</h2>${dataTable({ id: 'must-' + t.id, columns: ['Kavram', 'Yazar / yıl', 'Özü', 'Örnek'], rows: t.must.map(m => [m.c, m.who, m.tr, m.ex]) }, S.settings.tview['must-' + t.id])}</section>`).join('')}
      <section class="tblock" id="m-pairs"><h2>Karıştırılan kavram çiftleri</h2>${dataTable({ id: 'xpairs', columns: ['Çift', 'Fark', 'Ayırt etme sorusu'], rows: themes().flatMap(t => t.pairs.map(p => [`${p.a} / ${p.b}`, p.tr, p.test_tr])) }, S.settings.tview.xpairs || 'cards')}</section>`,
  });
  v.last = () => { const c = X().core; return {
    back: '#/x', title: 'Son 24 saat',
    html: `<header class="chead"><p class="eyebrow">Son tekrar</p><h1>Son 24 saat</h1></header>
      ${c.last.map(b => `<section class="dsec"><h2>${inline(b.h)}</h2><ul class="bul">${b.li.map(x => `<li>${inline(x)}</li>`).join('')}</ul>${b.src ? `<p class="src">${esc(b.src)}</p>` : ''}</section>`).join('')}
      ${want() ? `<section class="dsec"><h2>${esc(want().title_tr)}</h2><ul class="bul">${want().last_tr.map(x => `<li>${inline(x)}</li>`).join('')}</ul><p class="src">Sunum geri bildirimine dayanıyor; ayrıntısı aynı adlı sayfada.</p></section>` : ''}
      <h2 class="sec">Konuların özü</h2>${themes().map((t, i) => `<div class="pstep"><h4>${i + 1}. ${esc(t.title_tr)}</h4><ul class="bul">${t.last_tr.map(x => `<li>${inline(x)}</li>`).join('')}</ul></div>`).join('')}`,
  }; };

  const routes = [
    [/^\/x$/, v.home], [/^\/x\/info$/, v.info], [/^\/x\/want$/, v.want], [/^\/x\/how$/, v.how], [/^\/x\/how\/(\d+)$/, v.howto], [/^\/x\/tq\/([\w-]+)$/, v.howq],
    [/^\/x\/k\/(x\d)\/(\d)$/, v.theme], [/^\/x\/q$/, v.bank], [/^\/x\/mock$/, v.mock], [/^\/x\/mix$/, v.mix], [/^\/x\/mix\/(\d+)$/, v.mixq], [/^\/x\/cards$/, v.cards], [/^\/x\/cards\/(all|due|new|x\d|w\d+)$/, v.cardrun],
    [/^\/x\/try$/, v.try], [/^\/x\/try\/run$/, v.run], [/^\/x\/try\/(\d+)$/, v.result], [/^\/x\/must$/, v.must], [/^\/x\/last$/, v.last],
  ];
  return { routes, card, on: () => !!X(), notes: () => [...(want() ? [{ t: { id: 'want', title_tr: want().title_tr, practice: { q: want().try.q } }, href: '#/x/want' }] : []), ...themes().map(t => ({ t, href: `#/x/k/${t.id}/6` }))].map(x => ({ ...x, p: st().prac[x.t.id] })).filter(x => (x.p?.text || '').trim()), runs: () => st().runs };
}
