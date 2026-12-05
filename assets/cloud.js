// UP-Gym productie: inloggen, gegevens laden van de server, opslaan met versiecontrole.
// Laadt vóór de app; start de app pas als de gegevens binnen zijn.
(() => {
  const CFG = window.UPG_CFG;
  const sb = supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: true, storageKey: 'upg-auth' } });
  const app = document.getElementById('root');
  const C = { gym: null, role: null, coach: null, email: '', version: 0, dirty: null, timer: null, saving: false };
  window.UPG_CLOUD = C;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const css = document.createElement('style');
  css.textContent = `.auth{min-height:100vh;display:grid;place-items:center;padding:24px;background:#141517}
  .auth .box{width:100%;max-width:380px;background:#fff;border-radius:22px;padding:28px 22px}
  .auth img{display:block;width:150px;margin:0 auto 18px;filter:invert(1)}
  .auth h1{font-family:'Barlow Condensed',sans-serif;font-weight:800;font-size:30px;margin:0 0 4px;text-transform:none}
  .auth p{margin:0 0 16px;color:#5b5d63;font-size:15px}
  .auth label{display:block;font-size:14px;font-weight:600;margin:12px 0 6px}
  .auth input{width:100%;min-height:48px;border:1.5px solid #d9d9dc;border-radius:12px;padding:0 14px;font:inherit;font-size:16px}
  .auth button{width:100%;min-height:52px;margin-top:18px;border:0;border-radius:14px;background:#e1262d;color:#fff;font:inherit;font-weight:700;font-size:17px;cursor:pointer}
  .auth .err{color:#b0141b;font-weight:600;margin:12px 0 0;min-height:1.4em}
  .acct{background:#141517!important;color:#cfd0d4!important}.acct button{background:#2a2c30!important;color:#fff!important;margin-left:6px}
  #sync{font-style:normal;margin-left:8px;opacity:.8}
  .cm{position:fixed;inset:0;background:rgba(0,0,0,.55);display:grid;place-items:end center;z-index:60}
  .cm .p{background:#fff;width:100%;max-width:520px;border-radius:22px 22px 0 0;padding:22px 18px 28px;max-height:90vh;overflow:auto}
  @media(min-width:700px){.cm{place-items:center}.cm .p{border-radius:22px}}
  .cm h2{margin:0 0 12px;font-size:22px}.cm table{width:100%;border-collapse:collapse;font-size:14px;margin-bottom:16px}
  .cm td{padding:8px 4px;border-top:1px solid #eee}.cm select,.cm input{width:100%;min-height:46px;border:1.5px solid #d9d9dc;border-radius:12px;padding:0 12px;font:inherit;margin:4px 0 10px}
  .cm .row2{display:flex;gap:8px}.cm .row2>*{flex:1}.cm .pw{font:600 20px ui-monospace,monospace;background:#f3f3f4;border-radius:12px;padding:14px;text-align:center;letter-spacing:.05em;user-select:all}`;
  document.head.appendChild(css);

  function screen(html) { app.innerHTML = `<div class="auth"><div class="box"><img src="img/logo.webp" alt="UP-Gym">${html}</div></div>`; }

  function loginScreen(msg = '') {
    screen(`<h1>Inloggen</h1><p>Voor eigenaar, receptie en coaches.</p>
      <form id="lf" novalidate><label for="em">E-mailadres</label><input id="em" type="email" autocomplete="username" required>
      <label for="pw">Wachtwoord</label><input id="pw" type="password" autocomplete="current-password" required>
      <button type="submit">Inloggen</button><p class="err" role="alert">${esc(msg)}</p></form>
      <p style="margin:14px 0 0;font-size:13px">Wachtwoord kwijt? Vraag de eigenaar om een nieuw account, of bel Wojciech.</p>`);
    document.getElementById('lf').onsubmit = async (e) => {
      e.preventDefault();
      const b = e.target.querySelector('button'); b.disabled = true; b.textContent = 'Bezig…';
      const { error } = await sb.auth.signInWithPassword({ email: document.getElementById('em').value.trim(), password: document.getElementById('pw').value });
      if (error) return loginScreen(error.status === 400 ? 'E-mailadres of wachtwoord klopt niet.' : 'Geen verbinding. Probeer het opnieuw.');
      start();
    };
  }

  function pwScreen() {
    screen(`<h1>Kies je eigen wachtwoord</h1><p>Je bent ingelogd met een tijdelijk wachtwoord. Kies er nu een dat alleen jij kent (minimaal 10 tekens).</p>
      <form id="pf"><label for="n1">Nieuw wachtwoord</label><input id="n1" type="password" autocomplete="new-password" minlength="10" required>
      <label for="n2">Nog een keer</label><input id="n2" type="password" autocomplete="new-password" minlength="10" required>
      <button type="submit">Opslaan</button><p class="err" role="alert"></p></form>`);
    document.getElementById('pf').onsubmit = async (e) => {
      e.preventDefault(); const er = e.target.querySelector('.err');
      if (document.getElementById('n1').value.length < 10) { er.textContent = 'Minimaal 10 tekens.'; return; }
      if (document.getElementById('n1').value !== document.getElementById('n2').value) { er.textContent = 'De wachtwoorden zijn niet gelijk.'; return; }
      const { error } = await sb.auth.updateUser({ password: document.getElementById('n1').value });
      if (error) { er.textContent = 'Opslaan lukte niet: kies een ander wachtwoord.'; return; }
      await sb.rpc('pw_changed'); start();
    };
  }

  const leadFromRow = (r) => ({ id: r.id, name: r.name, phone: r.phone, goal: r.goal || '', msg: r.msg || '', at: Date.parse(r.created_at), status: 'new', ref: r.ref || '', lang: r.lang || 'nl' });
  function mergeLeads(data, rows) {
    const have = new Set((data.leads || []).map((l) => l.id)); let n = 0;
    rows.forEach((r) => { if (!have.has(r.id)) { data.leads.unshift(leadFromRow(r)); n++; } });
    data.leads.sort((a, b) => b.at - a.at); return n;
  }

  async function fetchState() {
    const [{ data: st, error }, { data: leads }] = await Promise.all([
      sb.from('gym_state').select('data,version').eq('gym_id', C.gym).single(),
      sb.from('leads').select('*').eq('gym_id', C.gym).order('created_at', { ascending: false }).limit(500),
    ]);
    if (error) throw error;
    const d = st.data; d.leads = d.leads || [];
    mergeLeads(d, leads || []);
    C.version = st.version;
    localStorage.setItem(UPG.KEY, JSON.stringify(d));
    return d;
  }

  async function start() {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return loginScreen();
    C.email = session.user.email;
    const { data: rows, error } = await sb.from('staff').select('gym_id,role,coach_key,must_change_pw,gyms(slug)').eq('user_id', session.user.id);
    if (error) return loginScreen('Geen verbinding met de server.');
    const me = (rows || []).find((r) => r.gyms?.slug === CFG.gym);
    if (!me) { await sb.auth.signOut(); return loginScreen('Dit account hoort niet bij deze sportschool.'); }
    if (me.must_change_pw) return pwScreen();
    C.gym = me.gym_id; C.role = me.role; C.coach = me.coach_key;
    try { await fetchState(); } catch { if (!localStorage.getItem(UPG.KEY)) return loginScreen('Gegevens laden lukte niet. Controleer je internet.'); }
    sessionStorage.setItem('upg-staff', C.role); sessionStorage.setItem('upg-role', 'coach'); sessionStorage.setItem('upg-coach', C.coach || 'johan');
    if (!location.hash.startsWith('#coach/')) location.hash = '#coach/dashboard';
    const s = document.createElement('script'); s.textContent = document.getElementById('appjs').textContent; document.body.appendChild(s);
    setInterval(poll, 60000); addEventListener('online', flush);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
  }

  // ---- opslaan ----
  const ind = (t) => { const el = document.getElementById('sync'); if (el) el.textContent = t; };
  C.push = (s) => { C.dirty = s; clearTimeout(C.timer); ind('•'); C.timer = setTimeout(flush, 700); };
  async function flush() {
    if (!C.dirty || C.saving) return;
    if (!navigator.onLine) { ind('offline – wordt later opgeslagen'); return; }
    C.saving = true; const data = C.dirty; C.dirty = null;
    const { data: v, error } = await sb.rpc('save_state', { g: C.gym, new_data: data, expected: C.version });
    C.saving = false;
    if (!error) { C.version = v; ind('✓ opgeslagen'); setTimeout(() => ind(''), 1500); if (C.dirty) flush(); return; }
    if (error.code === '40001' || /conflict/.test(error.message)) {
      await fetchState(); alertBox('Iemand anders heeft net iets gewijzigd. De nieuwste versie is geladen; controleer je laatste wijziging.');
      return;
    }
    C.dirty = C.dirty || data; ind('niet opgeslagen – opnieuw proberen…'); setTimeout(flush, 5000);
  }
  addEventListener('beforeunload', (e) => { if (C.dirty || C.saving) { flush(); e.preventDefault(); e.returnValue = ''; } });

  async function poll() {
    if (!C.gym || C.dirty || C.saving) return;
    const { data } = await sb.from('gym_state').select('version').eq('gym_id', C.gym).single();
    const { data: leads } = await sb.from('leads').select('*').eq('gym_id', C.gym).order('created_at', { ascending: false }).limit(50);
    const cur = JSON.parse(localStorage.getItem(UPG.KEY) || 'null');
    if (data && data.version !== C.version) { await fetchState(); reload(); return; }
    if (cur && leads && mergeLeads(cur, leads)) { localStorage.setItem(UPG.KEY, JSON.stringify(cur)); reload('Nieuwe aanvraag via de website'); }
  }
  function reload(msg) { try { window.UPG_APP?.reload(msg); } catch {} }

  // ---- account-balk: uitloggen + accounts (eigenaar) ----
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-cloud]'); if (!b) return;
    if (b.dataset.cloud === 'logout') { await flush(); await sb.auth.signOut(); localStorage.removeItem(UPG.KEY); sessionStorage.clear(); location.hash = ''; location.reload(); }
    if (b.dataset.cloud === 'accounts') accounts();
    if (b.dataset.cloud === 'close') b.closest('.cm').remove();
  });
  function modal(html) { document.querySelector('.cm')?.remove(); document.body.insertAdjacentHTML('beforeend', `<div class="cm" role="dialog" aria-modal="true"><div class="p">${html}<button class="btn g w" data-cloud="close" style="margin-top:12px">Sluiten</button></div></div>`); }
  function alertBox(t) { modal(`<h2>Let op</h2><p>${esc(t)}</p>`); }
  const ROLE = { owner: 'Eigenaar', desk: 'Receptie', coach: 'Coach' };
  async function accounts() {
    const { data: list } = await sb.from('staff').select('email,role,coach_key,must_change_pw').eq('gym_id', C.gym).order('created_at');
    const coaches = (JSON.parse(localStorage.getItem(UPG.KEY) || '{}').coaches || []);
    modal(`<h2>Accounts</h2><table>${(list || []).map((r) => `<tr><td>${esc(r.email)}</td><td>${ROLE[r.role]}${r.coach_key ? ' · ' + esc(r.coach_key) : ''}</td><td>${r.must_change_pw ? 'nog niet ingelogd' : 'actief'}</td></tr>`).join('')}</table>
      <form id="af"><b>Nieuw account</b><input id="ae" type="email" placeholder="e-mailadres" required>
      <div class="row2"><select id="ar"><option value="desk">Receptie</option><option value="coach">Coach</option><option value="owner">Eigenaar</option></select>
      <select id="ac"><option value="">– coach –</option>${coaches.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></div>
      <button class="btn p w" type="submit">Account maken</button><p class="err" style="color:#b0141b;font-weight:600"></p></form>`);
    document.getElementById('af').onsubmit = async (e) => {
      e.preventDefault(); const er = e.target.querySelector('.err'); er.textContent = 'Bezig…';
      const { data, error } = await sb.functions.invoke('create-staff', { body: { gym_id: C.gym, email: document.getElementById('ae').value, role: document.getElementById('ar').value, coach_key: document.getElementById('ac').value || null } });
      if (error || data?.error) { let m = data?.error; try { m = m || (await error.context.json()).error; } catch {} er.textContent = m || 'Account maken mislukt.'; return; }
      modal(`<h2>Account gemaakt</h2><p>Geef dit tijdelijke wachtwoord persoonlijk aan <b>${esc(data.email)}</b>. Het wordt maar één keer getoond; bij de eerste login kiest de persoon een eigen wachtwoord.</p><div class="pw">${esc(data.password)}</div>`);
    };
  }

  // Voorbeeldmodus: zonder server en zonder inloggen, met voorbeelddata; er wordt niets naar de server gestuurd.
  const PREVIEW = CFG.key === 'brak' || /[?&]voorbeeld/.test(location.search);
  async function preview() {
    if (!window.UPG_DEMO) { const sc = document.createElement('script'); sc.src = 'assets/demo.js?v=' + CFG.v; await new Promise((r) => { sc.onload = r; sc.onerror = r; document.head.appendChild(sc); }); }
    if (!localStorage.getItem('upg-preview')) { localStorage.setItem(UPG.KEY, JSON.stringify(window.UPG_DEMO || window.UPG_BASE)); localStorage.setItem('upg-preview', '1'); }
    C.push = () => {}; C.role = 'owner';
    sessionStorage.setItem('upg-staff', sessionStorage.getItem('upg-staff') || 'owner'); sessionStorage.setItem('upg-role', 'coach'); sessionStorage.setItem('upg-coach', 'johan');
    if (!location.hash.startsWith('#coach/')) location.hash = '#coach/dashboard';
    const s = document.createElement('script'); s.textContent = document.getElementById('appjs').textContent; document.body.appendChild(s);
    const bar = () => { const a = document.querySelector('.acct'); if (a && !a.dataset.pv) { a.dataset.pv = 1; a.style.background = '#e1262d'; a.querySelector('span').innerHTML = 'Voorbeeldmodus · voorbeelddata · <b>' + ({ owner: 'Eigenaar', desk: 'Receptie', coach: 'Coach' }[sessionStorage.getItem('upg-staff')]) + '</b>'; a.lastElementChild.innerHTML = '<button data-cloud="role">Rol wisselen</button><button data-cloud="pvreset">Opnieuw</button>'; } };
    new MutationObserver(bar).observe(app, { childList: true }); bar();
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cloud]'); if (!b || !PREVIEW) return;
    if (b.dataset.cloud === 'role') { const order = ['owner', 'desk', 'coach'], cur = sessionStorage.getItem('upg-staff'); sessionStorage.setItem('upg-staff', order[(order.indexOf(cur) + 1) % 3]); location.hash = '#coach/dashboard'; location.reload(); }
    if (b.dataset.cloud === 'pvreset') { localStorage.removeItem('upg-preview'); location.reload(); }
  });
  PREVIEW ? preview() : start();
})();
