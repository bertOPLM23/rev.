// Examen passé (24/12/2026) : dès le lendemain de l'examen d'un dossier, il n'est plus proposé dans les révisions (accueil, feuille Réviser, séance, compteurs,
// à venir, souvent ratées, reprendre). On peut toujours l'ouvrir et le réviser. Rien n'est écrit : dates, progression et synchronisation intactes.
const H = require('./lib/h'), M = require('./lib/md');

async function run(b) {
  const t = H.suite('Examen passé : le dossier sort des révisions, reste révisable, revient si la date change');
  const e = await M.setup({ browser: b, cfg: { nl: 200 } }), { d1, d2 } = e, p = d1.page;
  await p.setViewportSize({ width: 390, height: 844 });
  const ev = (f, a) => p.evaluate(f, a), click = async s => { await p.locator(s).first().click(); await p.waitForTimeout(380) };
  // dossier X (examen) : 6 cartes à réviser dont 2 souvent ratées, 3 nouvelles, 1 QCM ; sous-dossier Xr (rattrapage) avec sa propre date plus tardive
  await ev(() => {
    const T = day(), r = (q, x) => ({ q, a: 'r', st: 2, s: 9, df: 5, l: T - 9, d: T - 1, n: 4, m: 0, t: 1e12, ...x }), u = () => hlc();
    S.nodes.push({ id: 'X', p: 0, k: 'f', name: 'Semestre 1', u: u() }, { id: 'Xr', p: 'X', k: 'f', name: 'Rattrapage', u: u() },
      { id: 'x1', p: 'X', k: 'fc', name: 'Chimie', u: u(), items: [0, 1, 2, 3].map(i => r('C' + i)).concat([4, 5].map(i => r('C' + i, { n: 9, m: 4 })), [6, 7, 8].map(i => ({ q: 'C' + i, a: 'r' })), [r('C9', { d: T + 3 })]) },
      { id: 'x2', p: 'X', k: 'qcm', name: 'Chimie QCM', u: u(), items: [{ ...r('M0'), a: undefined, o: [0, 1, 2, 3, 4].map(j => ({ t: 'p' + j, k: j < 2 })), e: '' }] },
      { id: 'x3', p: 'Xr', k: 'fc', name: 'Physique', u: u(), items: [r('P0'), r('P1')] });
    save(); render();
  });
  await e.both(3);
  const setX = (id, n) => ev(([id, n]) => { const x = G(id); if (n == null) delete x.xd; else x.xd = day() + n; x.u = hlc(); save(); A.cd(0) }, [id, n]);
  const st = () => ev(() => { const o = { cur }; A.cd(0); const c = cn(desc(0).filter(n => isPack(n) && !hidRel(n, 0))); o.r = c.r; o.w = c.w; o.td = TD().due;
    o.row = dn(G('X')); o.btn = (document.querySelector('#app .dock .nxrv') || {}).textContent; const w = document.querySelector('#app .item[data-id="X"]'); o.hid = !!w && w.classList.contains('hid'); o.txt = w ? w.textContent : '';
    o.hard = hardList().map(x => x.i.q).join(); A.stats(); o.fut = document.querySelector('#app .sxg').getAttribute('aria-label').split(', ').map(x => +x.match(/\d+$/)[0]); o.late = TD().odf + TD().odq; A.cd(0); return o });
  const snap = () => ev(() => JSON.stringify(S.nodes.filter(n => n.items || n.k == 'f')));

  const s0 = await st();
  await setX('X', 0); const s1 = await st();
  t.ok(s1.r === s0.r && s1.row === s0.row && !s1.hid, 'le jour de l\'examen : le dossier est encore proposé', JSON.stringify([s0, s1]));
  await setX('X', -1); await e.both(3); const before0 = await ev(() => { optMk(); save() }), before = await (e.both(3).then(snap)), n0 = e.srv.log.length, s2 = await st();
  t.ok(s2.r === s0.r - 9 && s2.td === s0.td - 9, 'le lendemain : ses 9 cartes à réviser ne comptent plus', s0.r + ' → ' + s2.r + ', ' + s0.td + ' → ' + s2.td);
  t.ok(s2.w === s0.w - 3 && s2.row === 0, 'ni ses 3 nouvelles, ni sa pastille', JSON.stringify([s0.w, s2.w, s2.row]));
  t.ok(s2.hid && /Examen passé/.test(s2.txt), 'la ligne du dossier dit « Examen passé »', s2.txt);
  t.ok(s2.late === s0.late - 9 && s2.fut[3] === s0.fut[3] - 1, '« À venir » : ni son retard, ni ses révisions futures', JSON.stringify([s0.late, s2.late, s0.fut, s2.fut]));
  t.ok(/C4/.test(s0.hard) && !/C[45]/.test(s2.hard), '« Cartes qui te résistent » ne le propose plus', s2.hard);
  // séance lancée depuis l'accueil, vrais clics
  await click('#app .dock .nxrv');
  t.ok(/3 paquets ne sont plus proposés ici : leur examen est passé/.test(await ev(() => document.querySelector('#asd').textContent)), 'feuille Réviser : elle dit pourquoi des paquets manquent', await ev(() => document.querySelector('#asd').textContent.slice(-160)));
  await click('#asd .rvgo');
  t.ok(await ev(() => view === 'study' && deck.items.length > 0 && !deck.items.some(i => /^(C\d|P\d|M0)$/.test(i.q))), 'séance depuis l\'accueil : aucune carte du dossier', await ev(() => view + ' ' + (deck && deck.items.length)));
  await ev(() => A.cd(0));
  // ouvrir le dossier permet de réviser quand même
  await click('#app .item[data-id="X"] .main');
  t.ok(await ev(() => cur === 'X' && dn(G('x1')) === 6 && !document.querySelector('#app .item[data-id="x1"]').classList.contains('hid')) && /\d/.test(await ev(() => document.querySelector('#app .dock .nxrv').textContent)), 'dossier ouvert : ses cartes restent révisables');
  await click('#app .item[data-id="x1"] .main'); await ev(() => { if (document.querySelector('#asd')) A.asc() });
  await ev(() => { localStorage.setItem('revis-last', JSON.stringify({ a: 'go', id: 'x1' })); A.cd(0) });
  t.ok(await ev(() => rpInfo() === null), '« Reprendre » ne le propose plus');
  t.ok(await ev(() => { const o = optMk(), v = o.xd; o.xd = day() + 60; const a = capInfo(G('x1')), z = capInfo(G('pA')); if (v == null) delete o.xd; else o.xd = v; return a === null && !!z }), 'il ne prend plus de place dans la répartition avant l\'examen suivant');
  await e.both(3);
  t.ok(await snap() === before && e.srv.log.length === n0, 'rien n\'est écrit : cartes, dates et serveur identiques', (e.srv.log.length - n0) + ' écriture(s)');
  t.ok(await d2.page.evaluate(() => { A.cd(0); return hidRel(G('x1'), 0) && dn(G('X')) === 0 }), 'même résultat sur l\'autre appareil');
  // sous-dossier avec une date plus tardive
  await setX('Xr', 40); const s3 = await st();
  t.ok(s3.r === s2.r + 2 && s3.row === 2, 'un sous-dossier qui a une date plus tardive reste proposé', s2.r + ' → ' + s3.r);
  await setX('Xr', null);
  // menu, fiche, feuille de la date
  await click('#app .item[data-id="X"] .dots');
  t.ok(/Examen passé : /.test(await ev(() => document.querySelector('#asd').textContent)), 'menu du dossier : « Examen passé »');
  await click('#asd [data-a="xd"]');
  t.ok(/n'est plus proposé dans les révisions/.test(await ev(() => document.querySelector('#xdp').textContent)), 'feuille de la date : elle explique', await ev(() => document.querySelector('#xdp').textContent));
  await p.fill('#xdi', await ev(() => isoD(day() + 60))); await p.waitForTimeout(80);
  t.ok(/^3 nouvelles cartes à voir/.test(await ev(() => document.querySelector('#xdp').textContent)), 'nouvelle date saisie : ses nouvelles cartes sont de nouveau comptées', await ev(() => document.querySelector('#xdp').textContent));
  await click('#asd [data-a="xds"]'); const s4 = await st();
  t.ok(s4.r === s0.r && !s4.hid && !/Examen passé/.test(s4.txt), 'date repoussée : le dossier revient dans les révisions', s4.r + ' / ' + s0.r);
  await setX('X', -1); await ev(() => A.info('X')); await p.waitForTimeout(150);
  t.ok(/· passé/.test(await ev(() => document.querySelector('#asd').textContent)) && /Aucune, examen passé/.test(await ev(() => document.querySelector('#asd').textContent)), 'fiche : examen passé, aucune révision prévue');
  await ev(() => { A.asc(); A.xdr('X') }); t.ok((await st()).r === s0.r, 'date retirée : le dossier revient aussi');
  // passage de la date pendant que l'app est ouverte (4 h du matin le lendemain)
  await setX('X', 0); const r0 = (await st()).r;
  await ev(() => { window.__off = (window.__off || 0) + 864e5; document.dispatchEvent(new Event('visibilitychange')) }); await p.waitForTimeout(200);
  t.ok(await ev(() => document.querySelector('#app .item[data-id="X"]').classList.contains('hid')), 'app restée ouverte : le lendemain, l\'accueil se met à jour seul');
  await ev(() => { window.__off -= 864e5; render() }); t.ok((await st()).r === r0, 'retour au jour de l\'examen : identique');
  // exclusion à la main, date générale, répétition espacée coupée
  await ev(() => { const o = optMk(); delete G('X').xd; o.xd = day() - 3; o.u = hlc(); save(); render() });
  t.ok((await st()).r === s0.r, 'date générale des Réglages passée : aucun dossier exclu');
  await ev(() => { G('X').xd = day() - 1; cfg.srs = false; render() });
  t.ok(await ev(() => !hidRel(G('x1'), 0)), 'répétition espacée coupée (dates masquées) : rien n\'est exclu');
  await ev(() => { cfg.srs = true; render() });
  t.ok(!d1.errs.length && !d2.errs.length, 'aucune erreur JavaScript', d1.errs.concat(d2.errs).join(' | '));
  t.ok(await ev(() => document.documentElement.scrollWidth <= innerWidth), 'aucun débordement');
  await e.close();
  return t;
}
module.exports = { run };
if (require.main === module) require('./run').main([__filename]);
