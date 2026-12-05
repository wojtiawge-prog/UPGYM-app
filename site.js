// Website <-> app: rooster, PowerMama-startdatum, mededeling en intake-aanvragen komen uit dezelfde data.
{
  const { load, save, uid, today, addDays, monday, esc } = window.UPG;
  const LG = document.documentElement.lang, EN = LG === 'en', PL = LG === 'pl';
  const DAYS = EN ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] : PL ? ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb', 'Nd'] : window.UPG.DAYS;
  const DL = EN ? ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] : PL ? ['poniedziałek', 'wtorek', 'środę', 'czwartek', 'piątek', 'sobotę', 'niedzielę'] : window.UPG.DAYS_LONG;
  const W = PL ? { none: (d) => `W ${d} nie ma zajęć grupowych. Członkowie mogą trenować 24/7.`, min: 'min', with: 'z', past: 'Zakończone', full: 'Brak miejsc', wait: 'lista oczekujących w aplikacji', spots: 'miejsc', book: 'Zapisz na darmowy trening próbny', pm: (d) => `Następna grupa startuje ${d}, 19:15`, trial: 'Trening próbny ' } : EN ? { none: (d) => `No group classes on ${d}. Members can train 24/7.`, min: 'min', with: 'with', past: 'Finished', full: 'Full', wait: 'waitlist in app', spots: 'spots', book: 'Book free trial', pm: (d) => `Next group starts ${d}, 19:15`, trial: 'Trial class ' } : { none: (d) => `Geen groepslessen op ${d}. De gym is wel 24/7 open voor leden.`, min: 'min', with: 'met', past: 'Afgelopen', full: 'Vol', wait: 'wachtlijst in app', spots: 'plekken', book: 'Proefles boeken', pm: (d) => `Volgende groep start ${d}, 19:15`, trial: 'Proefles ' };
  const ref = new URLSearchParams(location.search).get('ref') || '';
  let S = load();

  // Bewerkbare inhoud uit het panel (gepubliceerd, of concept bij ?preview=1)
  const LK = EN ? 'en' : PL ? 'pl' : 'nl';
  const applyContent = () => {
    const V = UPG.view(S), C = (V.content && V.content[LK]) || {};
    const rich = (v) => esc(v).replace(/\*([^*]+)\*/g, '<em>$1</em>').replace(/\n/g, '<br>');
    document.querySelectorAll('[data-k]').forEach((el) => { if (el.dataset.d0 == null) el.dataset.d0 = el.innerHTML; const v = C[el.dataset.k]; el.innerHTML = v != null && v !== '' ? rich(v) : el.dataset.d0; });
    document.querySelectorAll('[data-img]').forEach((el) => { const v = V.img && V.img[el.dataset.img]; if (v) { el.src = v; el.removeAttribute('srcset'); } });
    const fmt = (n) => '€' + (EN ? Number(n).toFixed(2).replace('.00', '') : Number(n).toFixed(2).replace('.', ',').replace(',00', ''));
    document.querySelectorAll('[data-price]').forEach((el) => { const v = UPG.price(S, el.dataset.price); if (v !== '' && v != null) el.textContent = fmt(v); });
    const adr = C.loc1; const rt = document.querySelector('a[href*="google.com/maps"]'); if (adr && rt) rt.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(adr);
  };
  applyContent();
  if (UPG.isPreview()) document.body.insertAdjacentHTML('afterbegin', `<div style="position:fixed;left:12px;top:12px;z-index:99;background:#111;color:#fff;border-radius:99px;padding:8px 14px;font:600 13px Barlow,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.3)">${EN ? 'Preview – not published yet' : PL ? 'Podgląd – jeszcze nieopublikowane' : 'Voorbeeld – nog niet gepubliceerd'}</div>`);
  const t = today(), mon = monday(t);

  // mededeling
  const ann = document.getElementById('ann');
  if (S.site.announcement.on && S.site.announcement.text) { ann.textContent = S.site.announcement.text; ann.hidden = false; }

  // PowerMama volgende start
  const pm = document.getElementById('pmnext');
  if (pm && S.site.pmStart) {
    const d = new Date(S.site.pmStart + 'T12:00:00');
    pm.textContent = W.pm(d.toLocaleDateString(EN ? 'en-GB' : PL ? 'pl-PL' : 'nl-NL', { weekday: 'long', day: 'numeric', month: 'long' }));
  }

  // rooster
  const daysEl = document.getElementById('days'), clsEl = document.getElementById('cls');
  let sel = Math.min(6, Math.max(0, UPG.dow(t)));
  // drukte nu (zelfde data als de app)
  try { if (!S.entries.length) throw 0; const c = UPG.crowd(S), L = { rustig: EN ? 'quiet' : PL ? 'spokojnie' : 'rustig', normaal: EN ? 'average' : PL ? 'średnio' : 'gemiddeld', druk: EN ? 'busy' : PL ? 'tłoczno' : 'druk' };
    const col = { rustig: '#1f9d55', normaal: '#c77700', druk: '#e1262d' }[c.level];
    daysEl.insertAdjacentHTML('beforebegin', `<p class="crowdnow" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 14px;font-weight:600"><span style="width:10px;height:10px;border-radius:50%;background:${col}"></span>${EN ? 'In the gym now' : PL ? 'Teraz na siłowni' : 'Nu in de gym'}: ${L[c.level]}${c.quietOk ? `<span style="color:var(--muted);font-weight:400">· ${EN ? 'quietest today' : PL ? 'najluźniej dziś' : 'rustigst vandaag'} ${c.quiet[0]}–${c.quiet[1]} ${EN ? 'h' : PL ? 'h' : 'uur'}</span>` : ''}</p>`);
  } catch {}
  const renderDays = () => {
    daysEl.innerHTML = DAYS.map((d, i) => { const date = addDays(mon, i); return `<button aria-pressed="${i === sel}" class="${date === t ? 'today' : ''}" data-i="${i}">${d}<b>${Number(date.slice(8))}</b></button>`; }).join('');
  };
  const renderCls = () => {
    const date = addDays(mon, sel);
    const list = S.schedule.filter((c) => c.day === sel).sort((a, b) => a.time.localeCompare(b.time));
    if (!list.length) { clsEl.innerHTML = `<div class="emp">${W.none(DL[sel])}</div>`; return; }
    clsEl.innerHTML = list.map((c) => {
      const ty = S.types[c.type], co = S.coaches.find((x) => x.id === c.coach);
      const n = (S.bookings[c.id + '|' + date] || []).length, left = c.cap - n, past = date < t;
      return `<div class="cl"><div class="tm">${esc(c.time)}<small>${c.dur} ${W.min}</small></div><div><span class="ty" style="background:${ty.color}">${esc(ty.name)}</span><div class="co">${W.with} ${esc(co?.name || '')}</div></div>
        <div class="sp ${left <= 0 ? 'full' : ''}">${past ? `<b style="color:var(--muted)">${W.past}</b>` : left <= 0 ? `<b>${W.full}</b>${W.wait}` : `<b>${left} ${W.spots}</b><a href="#intake" data-type="${c.type}" style="color:var(--red);font-weight:600;display:inline-flex;align-items:center;min-height:44px">${W.book}</a>`}</div></div>`;
    }).join('');
  };
  daysEl.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; sel = +b.dataset.i; renderDays(); renderCls(); });
  clsEl.addEventListener('click', (e) => { const a = e.target.closest('a[data-type]'); if (!a) return; const f = document.getElementById('form'); f.d.selectedIndex = a.dataset.type === 'powermama' ? 2 : 3; f.m.value = W.trial + S.types[a.dataset.type].name; });
  renderDays(); renderCls();

  // intake -> app
  document.getElementById('form').addEventListener('submit', (e) => {
    e.preventDefault(); const f = e.target;
    if (!f.n.value.trim() || !f.t.value.trim() || !f.c.checked) { f.reportValidity?.(); return; }
    S = load();
    S.leads.unshift({ id: uid(), name: f.n.value.trim().slice(0, 80), phone: f.t.value.trim().slice(0, 30), goal: ['Afvallen', 'Fitter & gezonder', 'PowerMama', 'Sterker & presteren'][f.d.selectedIndex] || f.d.value, msg: f.m.value.trim().slice(0, 500), at: Date.now(), status: 'new', ref: S.members.some((m) => m.id === ref) ? ref : '', lang: LG });
    save(S); f.reset(); document.getElementById('ok').style.display = 'block';
  });
  // galerij-knoppen
  const strip = document.getElementById('strip');
  document.querySelectorAll('.nav2 button').forEach((b) => b.addEventListener('click', () => strip.scrollBy({ left: +b.dataset.g * strip.clientWidth * 0.8, behavior: 'smooth' })));
  if (ref && S.members.some((m) => m.id === ref)) { const n = S.members.find((m) => m.id === ref).name.split(' ')[0]; const ok = document.getElementById('form'); ok?.insertAdjacentHTML('afterbegin', `<p style="margin:0 0 4px;background:#fdeceb;color:#8c1218;border-radius:12px;padding:10px 12px;font-weight:600">${PL ? `Zaprasza cię ${esc(n)} – trening próbny jest darmowy.` : EN ? `${esc(n)} invited you – your trial class is free.` : `Uitgenodigd door ${esc(n)} – je proefles is gratis.`}</p>`); }
  let rl; addEventListener('storage', (e) => { if (e.key === UPG.KEY) { if (UPG.isPreview()) { clearTimeout(rl); rl = setTimeout(() => location.reload(), 250); return; } S = load(); renderCls(); applyContent(); } });
}
