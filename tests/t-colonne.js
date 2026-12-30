// 30/12/2026 : replier un dossier dans la colonne de gauche, synchronisé entre appareils (drapeau zp / zu du dossier).
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const H = require('./lib/h'), M = require('./lib/md');
const OLD = path.join(os.tmpdir(), 'rev-old-573340d.html');   // rev-2026-12-29-2 : ne connaît pas zp / zu
if (!fs.existsSync(OLD)) fs.writeFileSync(OLD, cp.execSync('git show 573340d:index.html', { cwd: H.ROOT, maxBuffer: 1 << 26 }));
const tree = [['m', 0, 'Maths'], ['m1', 'm', 'Dénombrement'], ['m2', 'm', 'Ensembles et applications'], ['s', 0, 'S1'], ['a', 's', 'Anatomie'], ['o', 'a', 'OS'], ['o1', 'o', 'Appar cardiocirculatoire'], ['o2', 'o', 'Appareil dig'],
  ...[1, 2, 3, 4, 5].map(i => ['d' + i, 'o2', 'App dig ' + i]), ...[1, 2, 3, 4, 5, 6, 7, 8].map(i => ['z' + i, 0, 'Zone ' + i]), ['z8a', 'z8', 'Sous-zone']];
const add = d => d.page.evaluate(t => { t.forEach(([id, p, name]) => S.nodes.push({ id, p, k: 'f', name, u: hlc() })); save(); A.cd(0) }, tree);
const rows = d => d.page.evaluate(() => [...document.querySelectorAll('#app .sb .sd')].map(e => e.dataset.v));
const fold = (d, id) => d.page.evaluate(id => !!G(id).zp, id);

async function run(b) {
  const t = H.suite('Colonne de gauche : replier un dossier, synchronisé'), cfg = { ipad: true, sb: 0, vw: 'list' };
  const e = await M.setup({ browser: b, cfg }), { d1, d2 } = e, p = d1.page, wait = ms => p.waitForTimeout(ms);
  for (const d of [d1, d2]) await d.page.setViewportSize({ width: 1180, height: 820 });
  await add(d1); await e.both(3); await d2.page.evaluate(() => A.cd(0));
  const z = id => p.locator('#app .sdz[data-v="' + id + '"]');

  // 1) affichage et toucher
  t.ok((await rows(d1)).length === tree.length + 4, 'au départ, tout est déplié');
  t.ok(await p.evaluate(() => [...document.querySelectorAll('#app .sdz')].map(x => x.dataset.v).sort().join()) === 'a,f1,m,o,o2,s,z8', 'chevron seulement sur les dossiers qui ont des sous-dossiers');
  t.ok(await p.evaluate(() => [...document.querySelectorAll('#app .sdz')].every(x => { const r = x.getBoundingClientRect(); return r.width >= 44 && r.height >= 44 })), 'cible de 44 px');
  t.ok(await p.evaluate(() => { const s = document.querySelector('#app .sb'); return s.scrollWidth <= s.clientWidth && document.documentElement.scrollWidth <= innerWidth }), 'aucun débordement horizontal');
  await z('o2').click(); await wait(300);
  let r = await rows(d1);
  t.ok(!r.some(x => /^d\d/.test(x)) && r.includes('o2') && r.includes('o1') && await p.evaluate(() => cur === 0), 'toucher le chevron : sous-dossiers masqués, sans ouvrir le dossier');
  t.ok(await z('o2').getAttribute('aria-expanded') === 'false', 'état annoncé par VoiceOver');
  await z('s').click(); await wait(300); r = await rows(d1);
  t.ok(!['a', 'o', 'o1', 'o2'].some(x => r.includes(x)), 'replier un dossier masque toute sa branche');
  await z('s').click(); await wait(300); r = await rows(d1);
  t.ok(r.includes('o1') && !r.includes('d1'), 'le déplier : les dossiers repliés à l\'intérieur le restent');
  await p.locator('#app .sd[data-v="o2"]').click(); await wait(300);
  t.ok(await p.evaluate(() => cur === 'o2') && await fold(d1, 'o2'), 'toucher le nom ouvre toujours le dossier et ne le déplie pas');
  await p.evaluate(() => A.cd('d3')); await wait(100);
  t.ok(await p.evaluate(() => [...document.querySelectorAll('#app .sb .sd.on')].map(x => x.dataset.v).join()) === 'o2', 'dossier ouvert caché : le dossier replié qui le contient est marqué');
  await p.evaluate(() => A.cd(0));

  // 2) défilement de la colonne gardé
  await p.evaluate(() => { document.querySelector('#app .sb').scrollTop = 9999 }); const y0 = await p.evaluate(() => document.querySelector('#app .sb').scrollTop);
  await p.evaluate(() => render()); const y1 = await p.evaluate(() => document.querySelector('#app .sb').scrollTop);
  t.ok(y0 > 20 && y1 === y0, 'la colonne ne remonte plus en haut quand l\'écran est redessiné', y0 + ' / ' + y1);
  await z('z8').click(); await wait(300);
  t.ok(await fold(d1, 'z8') && await p.evaluate(() => document.querySelector('#app .sb').scrollTop) > 0, 'replier en bas de la colonne : on reste en bas');
  await p.evaluate(() => { document.querySelector('#app .sb').scrollTop = 0 });
  // clavier
  await z('m').focus(); await p.keyboard.press('Enter'); await wait(300);
  t.ok(await fold(d1, 'm') && await p.evaluate(() => document.activeElement.dataset.v === 'm' && document.activeElement.classList.contains('sdz')), 'clavier : Entrée replie et garde le focus');

  // 3) synchronisation
  const u = await p.evaluate(() => G('m').u), n0 = await d2.page.evaluate(() => document.querySelectorAll('#app .sb .sd').length);
  await e.both(2);
  t.ok(await fold(d2, 'm') && await fold(d2, 'o2') && !(await fold(d2, 's')), 'replis reçus par l\'autre appareil');
  t.ok((await rows(d2)).join() === (await rows(d1)).join() && (await rows(d2)).length < n0, 'son écran se met à jour tout seul', await rows(d2));
  t.ok(await p.evaluate(() => G('m').u) === u, 'le contenu du dossier (u) n\'est pas touché');
  await d2.page.evaluate(() => A.sdz('m')); await e.both(2);
  t.ok(!(await fold(d1, 'm')) && (await rows(d1)).includes('m1'), 'déplié sur l\'autre appareil : déplié ici aussi');
  await d1.page.evaluate(() => flagSet([G('z1')], 'pn', 'pu', true, 'x')); await e.both(2);
  t.ok(await d2.page.evaluate(() => G('z1').pn === 1), 'les autres drapeaux passent toujours');
  d1.offline = d2.offline = true;
  await d1.page.evaluate(() => { A.sdz('m'); A.sdz('a') }); await wait(20); await d2.page.evaluate(() => { A.sdz('o'); A.sdz('a'); A.sdz('a'); const n = G('m'); n.name = 'Maths 2'; n.u = hlc(); save() });
  d1.offline = d2.offline = false; await e.both(3);
  const st = d => d.page.evaluate(() => ['m', 'o', 'a'].map(i => +!!G(i).zp).join('') + G('m').name);
  t.ok(await st(d1) === '110Maths 2' && await st(d2) === '110Maths 2', 'hors ligne des deux côtés : replis différents et changement de nom gardés, le plus récent gagne sur le même dossier', await st(d1) + ' / ' + await st(d2));
  // repli fait hors ligne, puis dossier renommé et envoyé par l'autre appareil AVANT le retour du premier : repli (et exclusion) étaient perdus pour les autres
  d1.offline = true; await d1.page.evaluate(() => { A.sdz('s'); flagSet([G('z2')], 'h', 'hu', true, 'x') }); await wait(20);
  await d2.page.evaluate(() => { ['s', 'z2'].forEach(i => { const n = G(i); n.name += ' bis'; n.u = hlc() }); save() }); await H.sync(d2); d1.offline = false; await e.both(3);
  const s2 = d => d.page.evaluate(() => G('s').name + +!!G('s').zp + G('z2').name + +!!G('z2').h);
  t.ok(await s2(d1) === 'S1 bis1Zone 2 bis1' && await s2(d2) === await s2(d1), 'renommé ailleurs après un repli hors ligne : nom et repli gardés sur les deux', await s2(d1) + ' / ' + await s2(d2));
  await p.evaluate(() => A.sdz('s')); await e.both(2);
  await d1.reload(); t.ok(await fold(d1, 'm'), 'gardé après avoir fermé puis rouvert l\'app');
  const w = e.srv.log.length; for (let k = 0; k < 4; k++) await e.both(1);
  t.ok(e.srv.log.length === w, 'au repos : 0 écriture', e.srv.log.length - w);

  // 4) appareil resté sur la version précédente
  const d3 = await e.mk('dev3', { html: OLD }); e.all.push(d3); await e.both(3);
  await d3.page.evaluate(() => { const n = G('m'); n.name = 'Maths 3'; n.u = hlc(); save() }); await e.both(3);
  t.ok(await st(d1) === '110Maths 3' && await st(d2) === '110Maths 3', 'un appareil resté sur l\'ancienne version renomme le dossier : le repli est gardé', await st(d1));
  await d3.page.evaluate(() => { const n = G('m'); const { zp, zu, ...o } = n; S.nodes[S.nodes.indexOf(n)] = { ...o, name: 'Maths 4', u: hlc() }; save() }); await e.both(3);
  t.ok(await st(d1) === '110Maths 4' && await st(d2) === '110Maths 4' && e.srv.T.get('m').data.zp === 1, 'même s\'il renvoie le dossier sans le repli : rétabli, y compris en ligne', await st(d1));
  const w2 = e.srv.log.length; for (let k = 0; k < 4; k++) await e.both(1);
  t.ok(e.srv.log.length === w2, 'trois appareils au repos : 0 écriture', e.srv.log.length - w2);

  // 5) restauration d'une sauvegarde : elle fait foi partout
  const bak = await p.evaluate(() => JSON.parse(JSON.stringify(S.nodes))); await p.evaluate(() => { A.sdz('m'); A.sdz('s') }); await e.both(2);
  await p.evaluate(n => { rs = { date: 'test', np: 1, nodes: n }; return A.rsok() }, bak); await e.both(3);
  t.ok(await fold(d1, 'm') && await fold(d2, 'm') && !(await fold(d2, 's')), 'restauration : replis de la sauvegarde, sur les deux appareils');

  // 6) iPhone : pas de colonne, rien ne change
  await p.setViewportSize({ width: 390, height: 844 }); await p.evaluate(() => { view = 'browse'; A.cd(0) }); await wait(150);
  t.ok(await p.evaluate(() => document.querySelector('#app .sb').offsetWidth === 0 && !!document.querySelector('#app #lst .item[data-id="m"]') && document.documentElement.scrollWidth <= innerWidth), 'iPhone : la liste des dossiers reste entière');
  t.ok(!e.all.some(d => d.errs.length), 'aucune erreur', e.all.map(d => d.errs.join(' ')).join(' | '));
  await e.close(); return t;
}
module.exports = { run };
if (require.main === module) require('./run').main([__filename]);
