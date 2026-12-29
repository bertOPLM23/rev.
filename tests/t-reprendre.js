// « Reprendre » sur l'accueil (29/12/2026) : séance quittée avant la fin, sinon dernier cours, sinon grisé ; suit sur tous les appareils.
const H = require('./lib/h'), M = require('./lib/md');
const wait = ms => new Promise(r => setTimeout(r, ms));
async function run(b) {
  const t = H.suite('« Reprendre » sur l\'accueil'), T = H.dayNow();
  const R = (i, x = {}) => ({ q: 'Q' + i, a: 'R' + i, st: 2, s: 10, df: 5, l: T - 10, d: T, n: 3, m: 0, t: 1e12, ...x });
  const Q = (i, x = {}) => ({ q: 'QQ' + i, o: [0, 1, 2, 3, 4].map(j => ({ t: 'p' + j, k: j < 2 })), e: 'x', st: 2, s: 10, df: 5, l: T - 10, d: T, n: 3, m: 0, t: 1e12, ...x });
  const seed = (x = {}) => ({ gid: 'g', t: Date.now(), nodes: [{ id: 'f1', p: 0, k: 'f', name: 'Physio', u: 1, ...x }, { id: 'f2', p: 0, k: 'f', name: 'Anat', u: 1 },
    { id: 'a', p: 'f1', k: 'fc', name: 'Échanges gazeux · Flashcards', u: 2, items: [1, 2, 3, 4, 5, 6].map(i => R(i)) }, { id: 'b', p: 'f1', k: 'qcm', name: 'Échanges gazeux · QCM', u: 3, items: [1, 2, 3].map(i => Q(i)) },
    { id: 'c', p: 'f2', k: 'fc', name: 'Carpe', u: 4, items: [11, 12, 13].map(i => R(i)) }] });
  const dev = async (sd, cfg = {}, w = 390, h = 844) => { const d = await H.device(b, { seed: sd, cfg: { srs: true, nl: 20, vw: 'list', ipad: true, sb: 0, ...cfg } }); await d.page.setViewportSize({ width: w, height: h }); return d };
  const L = d => d.page.evaluate(() => { const e = document.querySelector('#app .rpl'); return e ? e.innerText.replace(/\s+/g, ' ').trim() + (e.disabled ? ' [grisé]' : '') : '' });
  const enc = d => d.page.evaluate(() => (document.querySelector('#app .nxrh') || document.body).innerText.replace(/\s+/g, ' '));
  const note = (d, g) => d.page.evaluate(g => { back = true; A.rate(g) }, g), home = async d => { await d.page.evaluate(() => A.back()); await wait(60) }, left = d => d.page.evaluate(() => deck.k == 'fc' ? q.map(i => deck.items[i].q).join() : order.slice(idx).map(i => deck.items[i].q).join());

  let d = await dev(seed()), p = d.page;
  t.ok(await L(d) === 'Rien à reprendre [grisé]', 'jamais révisé : « Rien à reprendre », grisé', await L(d));
  t.ok(await p.evaluate(() => { const y = s => document.querySelector(s).getBoundingClientRect().top; return y('#app .nxdl') < y('#app .rpl') && y('#app .rpl') < y('#app #lst') }), 'entre la ligne du jour et les dossiers');
  await p.evaluate(() => A.rvs('a')); await wait(400); await p.locator('#asd [data-a="rvgo"]').click(); await wait(200); await home(d);
  t.ok(await L(d) === 'Rien à reprendre [grisé]' && await p.evaluate(() => !G('rp')), 'séance ouverte puis fermée sans répondre : rien n\'est noté');
  await p.evaluate(() => { A.rvs('a'); AS = null; A.rvgo(); asRender() }); await note(d, 3); await note(d, 3); await note(d, 1); const l0 = await left(d); await home(d);
  t.ok(await L(d) === 'Échanges gazeux Reprendre · 4 cartes restantes', 'séance quittée : le cours et ce qui reste, carte oubliée comprise', await L(d));
  t.ok(await p.evaluate(() => document.querySelector('#app .rpg').style.getPropertyValue('--p')) === '33', 'l\'anneau : 2 cartes faites sur 6');
  await d.reload(); t.ok(/4 cartes restantes/.test(await L(d)), 'gardé après avoir fermé l\'app');
  await p.locator('#app .rpl').click(); await wait(300); t.ok(await left(d) === l0 && /Encore 4 cartes/.test(await enc(d)), 'un toucher : les mêmes cartes, dans le même ordre', await left(d) + ' / ' + l0);
  for (let i = 0; i < 4; i++) await note(d, 3); await wait(100); t.ok(/Continuer avec les QCM \(3\)/.test(await p.locator('#app .done').innerText()), 'séance finie : la suite prévue (QCM) est toujours proposée');
  await home(d); t.ok(await L(d) === 'Échanges gazeux Reprendre · 3 questions restantes', 'parti avant les QCM : ce sont eux qu\'on reprend', await L(d));
  await p.locator('#app .rpl').click(); await wait(300); t.ok(await p.evaluate(() => deck.k) === 'qcm', 'la reprise ouvre les QCM');
  await p.evaluate(() => { sel = { 0: 1 }; A.val() }); await home(d); t.ok(/2 questions restantes/.test(await L(d)), 'question validée puis séance quittée : elle ne revient pas', await L(d));
  await p.locator('#app .rpl').click(); await wait(200); await p.evaluate(() => { for (let k = 0; k < 2; k++) { sel = {}; po(deck.items[order[idx]]).forEach((o, i) => { if (o.k) sel[i] = true }); A.val(); A.next() } }); await home(d);
  t.ok(/^Échanges gazeux Reprendre · 1 à réviser$/.test(await L(d)), 'séance finie : le dernier cours, tant qu\'il a des cartes à réviser', await L(d));
  t.ok(!await p.locator('#app .rpg').count(), 'pour un cours, pas d\'anneau'); await p.locator('#app .rpl').click(); await wait(200); await p.evaluate(() => { sel = {}; po(deck.items[order[idx]]).forEach((o, i) => { if (o.k) sel[i] = true }); A.val(); A.next() }); await home(d);
  t.ok(await L(d) === 'Rien à reprendre [grisé]', 'cours terminé : grisé', await L(d)); t.ok(await p.locator('#app .rpl').isDisabled(), 'et on ne peut pas le toucher');
  await p.evaluate(() => { A.nxr() }); await wait(400); t.ok(!/Reprendre/.test(await p.locator('#asd').innerText()), 'plus de « Reprendre » en double dans la feuille Réviser'); await p.evaluate(() => A.asc()); await wait(300);
  // tout réviser, dossier, suppression, exclusion, annulation
  await p.evaluate(() => { rvStart('fc', rvMk(0)) }); await note(d, 3); await home(d); t.ok(await L(d) === 'Tous les cours Reprendre · 2 cartes restantes', 'séance sur tous les cours', await L(d));
  await p.evaluate(() => { G('c').h = 1; G('c').hu = hlc(); save(); render() }); t.ok(/grisé/.test(await L(d)), 'cours exclu des révisions : plus proposé', await L(d));
  await p.evaluate(() => { G('c').h = 0; save(); G('c').items.pop(); save(); render() }); t.ok(/1 carte restante$|2 cartes restantes$/.test(await L(d)), 'carte supprimée : elle ne compte plus', await L(d));
  await p.evaluate(() => { G('c').x = 1; save(); render() }); t.ok(/grisé/.test(await L(d)), 'cours supprimé : plus proposé', await L(d));
  t.ok(!d.errs.length, 'aucune erreur JavaScript', d.errs.join(' | ')); await d.ctx.close();

  d = await dev(seed()); p = d.page; await p.evaluate(() => { A.rvs('f1'); RVS.qcm = false; AS = null; A.rvgo(); asRender() }); for (let i = 0; i < 6; i++) await note(d, 3); await p.evaluate(() => A.rundo()); await home(d);
  t.ok(await L(d) === 'Physio Reprendre · 1 carte restante', 'dernière note annulée puis séance quittée : la carte est à refaire', await L(d));
  await p.evaluate(() => { A.rvs('c'); RVS.free = true; AS = null; A.rvgo(); asRender() }); await p.evaluate(() => { back = true; A.yes() }); await home(d); t.ok(/^Carpe Reprendre · 2 cartes restantes/.test(await L(d)), 'relecture sans modifier le planning : reprise aussi', await L(d));
  await p.locator('#app .rpl').click(); await wait(200); await p.evaluate(() => { back = true; A.yes(); A.yes() }); t.ok(await p.evaluate(() => deck.free && G('c').items.every(i => i.n === 3 && i.t === 1e12)), 'et la reprise ne modifie toujours pas le planning'); await home(d);
  await p.evaluate(() => { rvStart('fc', rvMk(0, ['c'])) }); await note(d, 3); await p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')) }); await wait(200); await d.reload();
  t.ok(/^Carpe Reprendre · 2 cartes restantes/.test(await L(d)), 'app fermée en pleine séance', await L(d));
  await p.evaluate(() => { const i = G('c').items.find(x => x.t === 1e12); i.t = hlc(); i.d = day() + 9; save(); render() }); t.ok(/1 carte restante/.test(await L(d)), 'carte révisée autrement entre-temps : retirée', await L(d));
  await p.evaluate(() => { A.sel(); }); t.ok(!await p.locator('#app .rpl').count(), 'caché pendant la sélection'); await p.evaluate(() => A.sel()); await p.evaluate(() => A.cd('f1')); t.ok(!await p.locator('#app .rpl').count(), 'seulement sur l\'accueil'); await d.ctx.close();

  d = await dev({ gid: 'g', t: 1, nodes: [] }); t.ok(await L(d) === '', 'aucun cours : pas de ligne du tout'); await d.ctx.close();
  d = await dev(seed(), { srs: false }); await d.page.evaluate(() => A.go('c')); await d.page.evaluate(() => { back = true; A.yes() }); await home(d); t.ok(/^Carpe Reprendre · 2 cartes restantes/.test(await L(d)), 'sans répétition espacée aussi', await L(d)); await d.ctx.close();
  d = await dev(seed()); await d.page.evaluate(() => { localStorage.setItem('revis-last', JSON.stringify({ a: 'go', id: 'c' })); TDv++; render() }); t.ok(/^Carpe Reprendre · 3 à réviser/.test(await L(d)), 'après la mise à jour : le dernier cours déjà connu de l\'appareil', await L(d));
  await d.ctx.close();
  // examen en cours et rien à reprendre
  d = await dev(seed()); await d.page.evaluate(() => { const o = { it: [['b', 0]], i: 0, end: Date.now() + 6e5, s: [{}] }; localStorage.setItem('revis-exam', JSON.stringify(o)); render() }); const n = await d.page.evaluate(() => [document.querySelectorAll('#app .rpl').length, /EXAMEN EN COURS/i.test(document.querySelector('#app').innerText)]); t.ok(n[0] === 0 && n[1], 'examen en cours : pas de « Rien à reprendre » à côté de son bouton', n.join()); await d.ctx.close();

  // deux appareils
  { const e = await M.setup({ browser: b }), { d1, d2 } = e; await d1.page.evaluate(() => { rvStart('fc', rvMk(0, ['pD'])) }); for (let i = 0; i < 3; i++) await note(d1, 4); const w0 = await d1.page.evaluate(() => G('rp').u); await note(d1, 4); t.ok(await d1.page.evaluate(() => G('rp').u) === w0, 'rien n\'est réécrit à chaque carte'); await home(d1); const a = await L(d1); await e.both(2);
    t.ok(/16 cartes restantes/.test(a) && await L(d2) === a, 'la séance suit sur l\'autre appareil', await L(d2)); await d2.page.locator('#app .rpl').click(); await wait(200); await note(d2, 4); await note(d2, 4); await home(d2); await e.both(2);
    t.ok(await L(d1) === await L(d2) && /14 cartes restantes/.test(await L(d1)), 'puis revient, avancée', await L(d1)); const n0 = e.srv.log.length; await e.both(3); t.ok(e.srv.log.length === n0, 'aucune écriture au repos'); t.ok(!d1.errs.concat(d2.errs).length, 'aucune erreur', d1.errs.concat(d2.errs).join(' | ')); await e.close() }

  // aucun débordement, cible assez grande
  for (const [w, h, fs] of [[320, 568, 2], [390, 844], [844, 390], [820, 1180], [1440, 900]]) { d = await dev(seed(), { fs: fs || 0 }, w, h); const r = await d.page.evaluate(() => { G('a').name = 'Physiologie de la ventilation et des échanges alvéolo-capillaires · Flashcards'; G('b').name = G('a').name.replace('Flashcards', 'QCM'); const o = []; const ck = () => { render(); const e = document.querySelector('#app .rpl'), q = e.getBoundingClientRect(); if (document.documentElement.scrollWidth > innerWidth || q.right > innerWidth || q.height < 44 || [...e.querySelectorAll('*')].some(x => x.getBoundingClientRect().right > q.right)) o.push(e.innerText) }; ck(); rvStart('fc', rvMk(0, ['a'])); back = true; A.rate(3); A.back(); ck(); return o.join() }); t.ok(r === '', 'aucun débordement, ' + w + ' × ' + h, r); await d.ctx.close() }
  return t;
}
module.exports = { run };
if (require.main === module) require('./run').main([__filename]);
