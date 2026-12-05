// UP-Gym productie – gedeelde data voor website én app (localStorage in deze browser).
// Productie: dezelfde structuur in Supabase (tabellen per onderdeel, RLS per sportschool).
(() => {
  const KEY = 'upgym-prod-v1';
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => iso(new Date());
  const addDays = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); };
  const dow = (s) => (new Date(s + 'T12:00:00').getDay() + 6) % 7; // ma=0
  const monday = (s) => addDays(s, -dow(s));
  const uid = () => Math.random().toString(36).slice(2, 9);

  const COACHES = [
    { id: 'johan', name: 'Johan', full: 'Johan Vermonden', role: 'Oprichter', img: 'img/johan.webp' },
    { id: 'camelia', name: 'Camelia', full: 'Camelia Vermonden', role: 'Mede-eigenaar · PowerMama coach', img: 'img/camelia.webp' },
    { id: 'bart', name: 'Bart', full: 'Bart Reukers', role: 'Coach', img: 'img/bart.webp' },
    { id: 'chris', name: 'Chris', full: 'Chris Mulder', role: 'Coach', img: 'img/chris.webp' },
    { id: 'flor', name: 'Flor', full: 'Flor Theeuwes', role: 'Coach', img: 'img/flor.webp' },
    { id: 'gurcan', name: 'Gurcan', full: 'Gurcan Yigit', role: 'Coach', img: 'img/gurcan.webp' },
  ];
  const TYPES = {
    wod: { name: 'WOD', color: '#e1262d', power: true },
    endurance: { name: 'Endurance', color: '#f06a1d', power: true },
    powermama: { name: 'PowerMama', color: '#b83d7a' },
  };
  // Echte prijzen van up-gym.nl
  const PLANS = {
    fit18: { name: 'Fitness 24/7 · 18 mnd', price: 37.5, months: 18 }, fit12: { name: 'Fitness 24/7 · 12 mnd', price: 40, months: 12 },
    fit6: { name: 'Fitness 24/7 · 6 mnd', price: 45, months: 6 }, flex: { name: 'Fitness 24/7 · flex', price: 70, months: 1 },
    fitplus: { name: 'Fitness+', price: 100, months: 6 }, fam1: { name: 'Gezin 1+2', price: 72.5, months: 6 }, fam2: { name: 'Gezin 2+2', price: 92.5, months: 6 },
    g1: { name: 'Groepslessen 1x/week', price: 50, months: 3 }, g2: { name: 'Groepslessen 2x/week', price: 55, months: 3 }, gu: { name: 'Groepslessen onbeperkt', price: 65, months: 3 },
  };


  const EXERCISES = [
    ['Back squat', 'Benen', 'Halter', 'Borst omhoog, knieën in lijn met tenen'], ['Goblet squat', 'Benen', 'Dumbbell/kettlebell', 'Ellebogen tussen de knieën'], ['Leg press', 'Benen', 'Machine', 'Onderrug blijft tegen het kussen'],
    ['Walking lunges', 'Benen', 'Dumbbells', 'Rechte romp, knie net boven de grond'], ['Romanian deadlift (DB)', 'Hamstrings', 'Dumbbells', 'Heupen naar achteren, rug neutraal'], ['Deadlift', 'Rug/benen', 'Halter', 'Stang langs de benen, lats aanspannen'],
    ['Kettlebell deadlift', 'Hamstrings', 'Kettlebell', 'Duw de vloer weg'], ['Hip thrust', 'Billen', 'Halter/bank', 'Kin in, kantel het bekken'], ['Glute bridge', 'Billen', 'Lichaamsgewicht', 'Knijp 1 tel bovenin'],
    ['Bench press', 'Borst', 'Halter', 'Schouderbladen samen, voeten plat'], ['Dumbbell bench press', 'Borst', 'Dumbbells', 'Gecontroleerd zakken'], ['Push-up (incline)', 'Borst', 'Bank', 'Lichaam in één lijn'],
    ['Overhead press', 'Schouders', 'Halter', 'Billen aan, stang over het hoofd'], ['Dumbbell shoulder press', 'Schouders', 'Dumbbells', 'Niet overstrekken in de onderrug'], ['Lat pulldown', 'Rug', 'Kabel', 'Borst naar de stang'],
    ['Seated cable row', 'Rug', 'Kabel', 'Ellebogen langs het lichaam'], ['Cable row', 'Rug', 'Kabel', 'Schouders laag'], ['Barbell row', 'Rug', 'Halter', 'Romp 45°, stang naar de navel'],
    ['Plank', 'Core', 'Lichaamsgewicht', 'Buik en billen aan'], ['Side plank', 'Core', 'Lichaamsgewicht', 'Heup omhoog'], ['Side plank (knie)', 'Core', 'Lichaamsgewicht', 'Opbouwvariant'],
    ['Dead bug', 'Core', 'Lichaamsgewicht', 'Onderrug blijft op de grond'], ['Bird dog', 'Core', 'Lichaamsgewicht', 'Rustig, zonder te draaien'], ['Pallof press', 'Core', 'Kabel/band', 'Weersta het draaien'],
    ['360° ademhaling', 'Core', '–', 'Adem naar ribben en flanken'], ['Kettlebell swing', 'Conditie', 'Kettlebell', 'Kracht uit de heupen'], ['Roeien', 'Conditie', 'Roeitrainer', 'Benen – romp – armen'],
    ['Assault bike', 'Conditie', 'Airbike', 'Armen en benen samen'], ['SkiErg', 'Conditie', 'SkiErg', 'Buig vanuit de heup'], ['Sled push', 'Conditie', 'Slee', 'Lage hoek, korte passen'],
    ['Sled pull', 'Conditie', 'Slee', 'Achteruit lopen, armen gestrekt'], ['Farmers walk', 'Grip/conditie', 'Dumbbells', 'Rechtop, kleine passen'], ['Wall balls', 'Conditie', 'Medicine ball', 'Diep zitten, bal naar het doel'],
    ['Burpee broad jump', 'Conditie', 'Lichaamsgewicht', 'Land zacht'], ['Sandbag lunges', 'Benen', 'Sandbag', 'Bag hoog op de schouders'], ['Run', 'Conditie', '–', 'Rustig tempo opbouwen'],
  ].map(([n, g, eq, cue]) => ({ n, g, eq, cue }));

  function seed() {
    const t = today(), mon = monday(t);
    const sched = [
      [0, '07:00', 'wod', 'johan', 12], [0, '19:00', 'wod', 'bart', 12], [0, '20:15', 'endurance', 'chris', 10],
      [1, '19:00', 'wod', 'johan', 12], [1, '19:15', 'powermama', 'camelia', 6],
      [2, '07:00', 'wod', 'gurcan', 12], [2, '19:00', 'endurance', 'chris', 10],
      [3, '19:00', 'wod', 'bart', 12], [3, '20:15', 'endurance', 'johan', 10],
      [4, '07:00', 'wod', 'gurcan', 12], [4, '18:30', 'wod', 'flor', 12],
      [5, '09:00', 'wod', 'johan', 14], [5, '10:15', 'endurance', 'chris', 10],
      [6, '10:00', 'wod', 'bart', 12],
    ].map(([day, time, type, coach, cap]) => ({ id: uid(), day, time, dur: 60, type, coach, cap }));

    const names = [
      ['Lisa de Vries', 'fitplus', 'Afvallen', 'camelia'], ['Mark Janssen', 'gu', 'Sterker & presteren', 'johan'], ['Sanne Bakker', 'fit12', 'Fitter & gezonder', 'bart'],
      ['Tom Peeters', 'g2', 'Sterker & presteren', 'chris'], ['Eva Willems', 'fit18', 'Afvallen', 'gurcan'], ['Joost van Dijk', 'flex', 'Fitter & gezonder', 'bart'],
      ['Anouk Mertens', 'gu', 'Sterker & presteren', 'johan'], ['Ruben Smits', 'fit6', 'Fitter & gezonder', 'flor'], ['Femke Hendriks', 'fam1', 'Afvallen', 'camelia'],
      ['Daan Claes', 'g1', 'Sterker & presteren', 'chris'],
    ];
    const members = names.map(([name, plan, goal, coach], i) => ({
      id: 'm' + (i + 1), name, plan, goal, coach, demo: true,
      email: name.split(' ')[0].toLowerCase() + '@voorbeeld.nl', phone: '+31 6 0000 00' + pad(i + 10),
      start: addDays(t, -[240, 410, 95, 180, 520, 30, 300, 150, 60, 20][i]),
      templateId: ['t2', 't3', 't1', 't4', 't2', 't1', 't3', 't1', 't2', 't4'][i], notes: '', measurements: [],
      pay: [0, 0, 0, 55, 0, 0, 0, 90, 0, 0][i], consent: i === 0 || i === 1, ref: '',
    }));
    // deur-check-ins (24/7) laatste 21 dagen – piek ochtend en avond
    let seedN = 7; const rnd = () => (seedN = (seedN * 9301 + 49297) % 233280) / 233280;
    const entries = [];
    const freq = { m1: 4, m2: 5, m3: 3, m4: 3, m5: 1, m6: 2, m7: 5, m8: 1, m9: 3, m10: 0 };
    for (let dd = 20; dd >= 0; dd--) {
      const date = addDays(t, -dd);
      for (const m of members) {
        if (rnd() > (freq[m.id] || 0) / 7) continue;
        if (m.id === 'm5' && dd < 16) continue; if (m.id === 'm8' && dd < 19) continue;
        const peak = rnd() < 0.35 ? 6.5 + rnd() * 2 : rnd() < 0.8 ? 17 + rnd() * 3.5 : 9 + rnd() * 7;
        const h = Math.floor(peak), mi = Math.floor((peak - h) * 60);
        if (dd === 0 && h > new Date().getHours()) continue;
        entries.push({ m: m.id, d: date, t: `${pad(h)}:${pad(mi)}` });
      }
    }
    // nieuwe leden (eerste 90 dagen) – voor "eerste 5 bezoeken"
    [['m11', 'Yara Bos', 'fit12', 'Afvallen', 'gurcan', 6, [5, 3, 1]], ['m12', 'Sem de Jong', 'gu', 'Sterker & presteren', 'johan', 24, [22]], ['m13', 'Fatima El Amrani', 'fit18', 'Fitter & gezonder', 'bart', 15, [14, 12, 9, 6, 2]]].forEach(([id, name, plan, goal, coach, ago, visits], k) => {
      members.push({ id, name, plan, goal, coach, demo: true, email: name.split(' ')[0].toLowerCase() + '@voorbeeld.nl', phone: '+31 6 0000 00' + pad(30 + k), start: addDays(t, -ago), templateId: ['t2', 't3', 't1'][k], notes: '', measurements: [], pay: 0, consent: false, ref: '' });
      visits.forEach((dd, j) => entries.push({ m: id, d: addDays(t, -dd), t: ['07:10', '18:20', '19:05', '12:30', '17:45'][j % 5] }));
    });
    // Lisa: 8 weken voortgang
    members[0].measurements = [82.0, 81.1, 80.6, 79.8, 79.2, 78.5, 78.1, 77.4].map((w, i) => ({ date: addDays(t, -7 * (7 - i)), weight: w, fat: +(31.5 - i * 0.6).toFixed(1) }));
    members[0].notes = 'Lichte knieklachten links – geen diepe lunges. Doel: -8 kg voor de zomer.';
    members[1].measurements = [88.2, 88.6, 89.1, 89.0, 89.6].map((w, i) => ({ date: addDays(t, -14 * (4 - i)), weight: w, fat: +(16.2 - i * 0.3).toFixed(1) }));

    const templates = [
      { id: 't1', name: 'Starter full body', goal: 'Fitter & gezonder', level: 'Beginner', weeks: 6, perWeek: 3, days: [
        { name: 'Dag A', ex: [['Goblet squat', 3, '10', 75], ['Dumbbell bench press', 3, '10', 75], ['Seated cable row', 3, '12', 60], ['Romanian deadlift (DB)', 3, '10', 75], ['Plank', 3, '30 s', 45]] },
        { name: 'Dag B', ex: [['Leg press', 3, '12', 75], ['Lat pulldown', 3, '10', 75], ['Dumbbell shoulder press', 3, '10', 60], ['Hip thrust', 3, '12', 60], ['Dead bug', 3, '10', 45]] } ] },
      { id: 't2', name: 'Afvallen – 12 weken', goal: 'Afvallen', level: 'Alle niveaus', weeks: 12, perWeek: 3, days: [
        { name: 'Kracht', ex: [['Goblet squat', 4, '12', 60], ['Push-up (incline)', 3, '10', 60], ['Kettlebell deadlift', 4, '12', 60], ['Cable row', 3, '12', 60], ['Farmers walk', 3, '40 m', 60]] },
        { name: 'Conditie', ex: [['Roeien', 5, '250 m', 60], ['Kettlebell swing', 4, '15', 45], ['Walking lunges', 3, '20', 60], ['Assault bike', 6, '20 s', 40], ['Side plank', 3, '30 s', 30]] } ] },
      { id: 't3', name: 'Hyrox voorbereiding', goal: 'Sterker & presteren', level: 'Gevorderd', weeks: 8, perWeek: 4, days: [
        { name: 'Stations', ex: [['SkiErg', 4, '500 m', 90], ['Sled push', 4, '20 m', 90], ['Farmers walk', 4, '50 m', 60], ['Wall balls', 4, '20', 60], ['Burpee broad jump', 3, '10', 60]] },
        { name: 'Engine', ex: [['Roeien', 4, '1000 m', 120], ['Sandbag lunges', 3, '20 m', 75], ['Sled pull', 4, '20 m', 75], ['Run', 4, '800 m', 90]] } ] },
      { id: 't4', name: 'Kracht 5×5', goal: 'Sterker & presteren', level: 'Gemiddeld', weeks: 8, perWeek: 3, days: [
        { name: 'Dag A', ex: [['Back squat', 5, '5', 150], ['Bench press', 5, '5', 150], ['Barbell row', 5, '5', 120]] },
        { name: 'Dag B', ex: [['Back squat', 5, '5', 150], ['Overhead press', 5, '5', 150], ['Deadlift', 1, '5', 180]] } ] },
      { id: 't5', name: 'Core Restore – basis', goal: 'Na de bevalling', level: 'Opbouw', weeks: 4, perWeek: 2, days: [
        { name: 'Sessie', ex: [['360° ademhaling', 3, '6 ademhalingen', 30], ['Glute bridge', 3, '10', 45], ['Bird dog', 3, '8 per kant', 45], ['Side plank (knie)', 3, '20 s', 45], ['Pallof press', 3, '10', 45]] } ] },
    ].map((tp) => ({ ...tp, days: tp.days.map((d) => ({ name: d.name, ex: d.ex.map(([n, sets, reps, rest]) => ({ n, sets, reps, rest, rpe: /^\d+$/.test(String(reps)) ? (tp.level === 'Beginner' ? 7 : 8) : '', note: '' })) })) }));

    // boekingen deze week + check-ins voor afgelopen dagen
    const bookings = {}, checkins = {};
    for (const c of sched) {
      const date = addDays(mon, c.day);
      const n = Math.min(c.cap, 3 + ((c.day * 7 + c.time.charCodeAt(1)) % (c.cap - 2)));
      const ids = members.filter((m) => m.id !== 'm1').map((m) => m.id).slice(0, Math.min(n, 9));
      bookings[c.id + '|' + date] = ids;
      if (date < t) checkins[c.id + '|' + date] = ids.slice(0, Math.max(1, ids.length - 1));
    }
    // logs Lisa
    const logs = [];
    const sq = [16, 18, 18, 20, 20, 22, 22, 24];
    logs.push({ id: uid(), member: 'm1', date: addDays(t, -1), templateId: 't2', day: 1, sets: { 0: Array.from({ length: 5 }, () => ({ w: '', r: 250, done: true })), 1: Array.from({ length: 4 }, () => ({ w: 16, r: 15, done: true })) }, done: true });
    sq.forEach((w, i) => logs.push({ id: uid(), member: 'm1', date: addDays(t, -7 * (7 - i) - 3), templateId: 't2', day: 0, sets: { 0: Array.from({ length: 4 }, () => ({ w, r: 12, done: true })) }, done: true }));
    // retentie-voorbeelden: Joost gepauzeerd (vakantie), Sanne wil opzeggen (te duur)
    members[5].freeze = { from: addDays(t, -10), until: addDays(t, 20), reason: 'Vakantie of reizen' };
    members[4].planNext = { plan: 'fitplus', from: (() => { const x = new Date(t + 'T12:00:00'); x.setMonth(x.getMonth() + 1, 1); return x.toISOString().slice(0, 10); })(), at: addDays(t, -2) };
    members[2].cancelReq = { at: addDays(t, -1), reason: 'Te duur', status: 'open' };
    const retention = [{ type: 'freeze', m: 'm6', at: addDays(t, -10), value: 0 }, { type: 'saved', m: 'm7', at: addDays(t, -24), value: 65 * 12 }, { type: 'downgrade', m: 'm10', at: addDays(t, -40), value: 50 * 12 }];
    const atDay = (ago, hh, mm) => { const x = new Date(addDays(t, -ago) + 'T00:00:00'); x.setHours(hh, mm); return Math.min(x.getTime(), Date.now() - 6e5); };
    return {
      v: 2, retention, coaches: COACHES, entries, exercises: EXERCISES, types: TYPES, plans: PLANS, schedule: sched, bookings, checkins, members, templates, logs,
      leads: [
        { id: uid(), name: 'Iris (voorbeeld)', phone: '+31 6 0000 0101', goal: 'Afvallen', msg: 'Ik heb nog nooit in een sportschool getraind. Kan ik gewoon beginnen?', at: atDay(0, 8, 42), status: 'new' },
        { id: uid(), name: 'Noor (voorbeeld)', phone: '+31 6 0000 0103', goal: 'Fitter & gezonder', msg: 'Via Lisa doorgestuurd – wil graag een proefles.', at: atDay(1, 19, 37), status: 'new', ref: 'm1' },
        { id: uid(), name: 'Kevin (voorbeeld)', phone: '+31 6 0000 0102', goal: 'Sterker & presteren', msg: 'Wil me voorbereiden op Hyrox in april.', at: atDay(2, 21, 5), status: 'new' },
        { id: uid(), name: 'Sem (voorbeeld)', phone: '+31 6 0000 0104', goal: 'Afvallen', msg: 'Liever eerst een proefles.', at: atDay(6, 12, 18), status: 'called' },
        { id: uid(), name: 'Mila (voorbeeld)', phone: '+31 6 0000 0105', goal: 'PowerMama', msg: 'Zwanger, week 14. Mag ik nog meedoen?', at: atDay(9, 18, 50), status: 'lid' },
      ],
      site: { announcement: { on: false, text: '' }, pmStart: '2026-12-22', pub: blankSite(), draft: null, hist: [] },
      me: 'm1',
    };
  }

  // Extra prijzen die geen abonnement zijn (bewerkbaar in het panel)
  const EXTRA_PRICES = { rit10: 120, pm1: 160, pm2: 250, core: 170, pt: '' };
  function blankSite() { return { content: { nl: {}, en: {}, pl: {} }, img: {}, prices: {} }; }
  const migrate = (s) => { Object.values(s.plans).forEach((p) => { if (p.base == null) p.base = p.price; }); s.site.pub ||= blankSite(); s.site.hist ||= []; if (!('draft' in s.site)) s.site.draft = null; return s; };
  const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 2) return migrate(s); } catch {} return migrate(JSON.parse(JSON.stringify(window.UPG_BASE))); };
  // Wat de website toont: gepubliceerde versie, of het concept bij ?preview=1
  const isPreview = () => { try { return new URLSearchParams(location.search).has('preview'); } catch { return false; } };
  const view = (s) => (isPreview() && s.site.draft) || s.site.pub || blankSite();
  const price = (s, k) => { const v = view(s).prices[k]; if (v !== undefined && v !== '') return v; return s.plans[k] ? s.plans[k].price : EXTRA_PRICES[k]; };
  const save = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} if (window.UPG_CLOUD && window.UPG_CLOUD.push) window.UPG_CLOUD.push(s); return true; };
  const reset = () => { try { localStorage.removeItem(KEY); } catch {} return load(); };
  const eur = (n) => '€' + Number(n).toLocaleString('nl-NL', { minimumFractionDigits: Number(n) % 1 ? 2 : 0, maximumFractionDigits: 2 });
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  // Drukte: niveau nu + rustigste blok vandaag, op basis van deur-check-ins (gemiddelde per uur, zelfde weekdag weegt dubbel)
  const crowd = (s) => {
    const t = today(), dw = dow(t), hrs = Array(24).fill(0);
    for (const e of s.entries) { if (e.d >= t) continue; const h = +e.t.slice(0, 2); hrs[h] += dow(e.d) === dw ? 2 : 1; }
    const h = new Date().getHours(), open = hrs.slice(6, 23), max = Math.max(1, ...open);
    const lvl = (v) => v / max < 0.35 ? 'rustig' : v / max < 0.7 ? 'normaal' : 'druk';
    let best = 8, bv = Infinity; for (let x = 8; x <= 20; x++) { const v = hrs[x] + hrs[x + 1]; if (x + 1 > h && v < bv) { bv = v; best = x; } }
    return { level: lvl(hrs[h]), hour: h, hours: hrs, max, quiet: [best, best + 2], quietOk: bv !== Infinity };
  };
  window.UPG = { KEY, load, save, reset, crowd, view, price, isPreview, blankSite, EXTRA_PRICES, uid, today, addDays, dow, monday, eur, esc, DAYS: ['Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo'], DAYS_LONG: ['maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag', 'zondag'] };
})();
