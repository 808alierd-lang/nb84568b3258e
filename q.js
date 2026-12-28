// Question widgets: mcq, multi, gap, short, match, order. Each calls onDone(correct) once.
import { esc, inline, shuffle, norm } from './util.js';

const KIND = { mcq: 'Tek doğru', multi: 'Birden çok doğru', gap: 'Boşluk doldur', short: 'Kısa cevap', match: 'Eşleştir', order: 'Sırala' };

export function renderQuestion(host, q, { onDone, saved, onDraft } = {}) {
  host.innerHTML = `<div class="q"><div class="qkind">${KIND[q.type] || ''}</div><div class="qtext">${inline(q.q)}</div><div class="qbody"></div><div class="qfb" hidden></div></div>`;
  const body = host.querySelector('.qbody'), fb = host.querySelector('.qfb');
  let done = false;
  const finish = (ok, extra = '') => {
    if (done) return; done = true;
    const ex = q.explain_tr ? `<p>${inline(q.explain_tr)}</p><p class="en">${inline(q.explain || '')}</p>` : `<p>${inline(q.explain || '')}</p>`;
    fb.hidden = false;
    fb.className = 'qfb ' + (ok ? 'ok' : 'no');
    fb.innerHTML = `<b>${ok ? 'Doğru' : 'Yanlış'}</b>${extra}${ex}`;
    onDone?.(ok);
  };

  if (q.type === 'mcq') {
    body.innerHTML = q.options.map((o, i) => `<button class="opt" data-i="${i}"><i>${'ABCDEF'[i]}</i><span>${inline(o)}</span></button>`).join('');
    body.onclick = e => {
      const b = e.target.closest('.opt'); if (!b || done) return;
      const i = +b.dataset.i, ok = i === q.answer;
      body.querySelectorAll('.opt').forEach((x, k) => { x.disabled = true; if (k === q.answer) x.classList.add('right'); });
      if (!ok) b.classList.add('wrong');
      finish(ok);
    };
  } else if (q.type === 'multi') {
    body.innerHTML = q.options.map((o, i) => `<button class="opt multi" data-i="${i}" aria-pressed="false"><i></i><span>${inline(o)}</span></button>`).join('') + `<button class="btn primary chk">Kontrol et</button>`;
    body.onclick = e => {
      if (done) return;
      const b = e.target.closest('.opt');
      if (b) { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); return; }
      if (!e.target.closest('.chk')) return;
      const picked = [...body.querySelectorAll('.opt')].map(x => x.getAttribute('aria-pressed') === 'true');
      const ok = picked.every((p, i) => p === q.answers.includes(i));
      body.querySelectorAll('.opt').forEach((x, i) => { x.disabled = true; if (q.answers.includes(i)) x.classList.add('right'); else if (picked[i]) x.classList.add('wrong'); });
      body.querySelector('.chk').remove();
      finish(ok);
    };
  } else if (q.type === 'gap') {
    body.innerHTML = `<div class="gaprow"><input class="gapin" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Cevabı yaz" enterkeyhint="done"><button class="btn primary chk">Kontrol et</button></div>`;
    const inp = body.querySelector('.gapin');
    const go = () => {
      if (done || !inp.value.trim()) return;
      const ok = (q.answers || []).map(norm).includes(norm(inp.value));
      inp.disabled = true; inp.classList.add(ok ? 'right' : 'wrong'); body.querySelector('.chk').remove();
      finish(ok, ok ? '' : `<p>Doğru cevap: <strong>${esc(q.answers[0])}</strong></p>`);
    };
    body.querySelector('.chk').onclick = go;
    inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); go(); } };
  } else if (q.type === 'short') {
    body.innerHTML = `<textarea class="note" rows="5" placeholder="Cevabını yaz ya da klavyedeki mikrofonla söyle (İngilizce yazmayı dene)">${esc(saved || '')}</textarea><button class="btn primary chk">Model cevabı göster</button>`;
    const ta = body.querySelector('textarea');
    ta.oninput = () => onDraft?.(ta.value);
    body.querySelector('.chk').onclick = () => {
      if (done) return;
      body.querySelector('.chk').remove();
      const pts = q.key_points || [];
      const box = document.createElement('div');
      box.className = 'model';
      box.innerHTML = `<h4>Model cevap</h4><p>${inline(q.model_answer || '')}</p>${pts.length ? `<h4>Cevabında var mı?</h4>${pts.map((p, i) => `<label class="tick"><input type="checkbox" data-i="${i}"><span>${inline(p)}</span></label>`).join('')}` : ''}<div class="selfmark"><button class="btn bad" data-ok="0">Eksik kaldı</button><button class="btn good" data-ok="1">Yeterince iyi</button></div>`;
      body.appendChild(box);
      box.querySelector('.selfmark').onclick = e => {
        const b = e.target.closest('button'); if (!b) return;
        box.querySelector('.selfmark').remove();
        done = true; fb.hidden = false; fb.className = 'qfb ' + (b.dataset.ok === '1' ? 'ok' : 'no');
        fb.innerHTML = `<b>${b.dataset.ok === '1' ? 'Tamam' : 'Hata listesine eklendi'}</b>`;
        onDone?.(b.dataset.ok === '1');
      };
    };
  } else if (q.type === 'match') {
    const rights = shuffle(q.pairs.map((p, i) => ({ t: p[1], i })));
    const pick = {}; // left index → right original index
    let cur = 0;
    const draw = () => {
      body.innerHTML = `<p class="qhint">Soldakini seç, sonra eşine dokun.</p><div class="match"><div>${q.pairs.map((p, i) => `<button class="mleft${cur === i ? ' cur' : ''}" data-l="${i}"><i>${pick[i] != null ? i + 1 : ''}</i><span>${inline(p[0])}</span></button>`).join('')}</div><div>${rights.map(r => { const l = Object.keys(pick).find(k => pick[k] === r.i); return `<button class="mright${l != null ? ' used' : ''}" data-r="${r.i}"><i>${l != null ? +l + 1 : ''}</i><span>${inline(r.t)}</span></button>`; }).join('')}</div></div><button class="btn primary chk"${Object.keys(pick).length < q.pairs.length ? ' disabled' : ''}>Kontrol et</button>`;
    };
    draw();
    body.onclick = e => {
      if (done) return;
      const l = e.target.closest('.mleft'), r = e.target.closest('.mright');
      if (l) { cur = +l.dataset.l; delete pick[cur]; draw(); return; }
      if (r) {
        const ri = +r.dataset.r;
        for (const k of Object.keys(pick)) if (pick[k] === ri) delete pick[k];
        if (cur == null) return draw();
        pick[cur] = ri;
        const next = q.pairs.findIndex((_, i) => pick[i] == null);
        cur = next < 0 ? null : next; draw(); return;
      }
      if (e.target.closest('.chk') && Object.keys(pick).length === q.pairs.length) {
        const ok = q.pairs.every((_, i) => pick[i] === i);
        body.innerHTML = `<div class="matchres">${q.pairs.map((p, i) => `<div class="${pick[i] === i ? 'right' : 'wrong'}"><b>${inline(p[0])}</b><span>${inline(p[1])}</span></div>`).join('')}</div>`;
        finish(ok);
      }
    };
  } else if (q.type === 'order') {
    const items = shuffle(q.items.map((t, i) => ({ t, i })));
    if (items.every((x, k) => x.i === k) && items.length > 1) items.reverse();
    const seq = [];
    const draw = () => {
      body.innerHTML = `<p class="qhint">Sırayla dokun; yanlış dokunduysan tekrar dokunup kaldır.</p><div class="order">${items.map(x => { const n = seq.indexOf(x.i); return `<button class="oitem${n >= 0 ? ' used' : ''}" data-i="${x.i}"><i>${n >= 0 ? n + 1 : ''}</i><span>${inline(x.t)}</span></button>`; }).join('')}</div><button class="btn primary chk"${seq.length < items.length ? ' disabled' : ''}>Kontrol et</button>`;
    };
    draw();
    body.onclick = e => {
      if (done) return;
      const b = e.target.closest('.oitem');
      if (b) { const i = +b.dataset.i, n = seq.indexOf(i); if (n >= 0) seq.splice(n, 1); else seq.push(i); draw(); return; }
      if (e.target.closest('.chk') && seq.length === items.length) {
        const ok = seq.every((v, k) => v === k);
        body.innerHTML = `<ol class="orderres">${q.items.map(t => `<li>${inline(t)}</li>`).join('')}</ol>`;
        finish(ok);
      }
    };
  }
}
