// 28/12/2026 : écran « Détails » des Statistiques (période, quatre chiffres, graphique et tableau), calculé sur l'historique des réponses.
const H = require('./lib/h');
async function run(b) {
  const t = H.suite('Statistiques, écran Détails'), T = H.dayNow(), wait = ms => new Promise(r => setTimeout(r, ms));
  const mk = Y => ({ gid: 'g', t: Date.now(), nodes: [{ id: 'f', p: 0, k: 'f', name: 'S2', u: 1 }, { id: 'a', p: 'f', k: 'fc', name: 'Rein · Flashcards', u: 2, items: [{ q: 'q', a: 'r', st: 2, s: 9, df: 5, l: T - 1, d: T + 5, n: 2, m: 0, t: 1e12, f: T - 9 }] },
    ...[0, 1, 2, 3, 4, 5].filter(i => Y.length > i * 500).map(i => ({ id: 'log-d1-y' + i, p: '-', k: 'log', h: {}, u: 10 + i, y: Y.slice(i * 500, i * 500 + 500) }))] });
  // heure locale de Paris, jours d'hiver ou d'été : on part de minuit local calculé dans le test
  const at = (days, h) => { const z = new Date(Date.now() - days * 864e5).toLocaleDateString('sv', { timeZone: 'Europe/Paris' }); const u = Date.parse(z + 'T12:00:00Z'), lh = +new Date(u).toLocaleString('sv', { timeZone: 'Europe/Paris' }).slice(11, 13); return Math.floor((u + (h - lh) * 36e5) / 1000) };
  const L = (days, h, g, dt, el, s, k, n) => ['c' + n, at(days, h).toString(36), g, dt, el, s, s == '-' ? '-' : '5.0', k].join(' ');
  // 400 révisions à 9 h (95 % réussies, 7 j), 200 à 22 h (60 %, 20 j) ; 100 jamais vues ; 100 QCM ; 300 anciennes il y a 60 jours
  const Y = []; let n = 0;
  for (let i = 0; i < 400; i++) Y.push(L(1 + i % 20, 9, i % 20 ? (i % 4 ? 3 : 4) : 1, 6, 7, '7.0', 'f', n++));
  for (let i = 0; i < 200; i++) Y.push(L(1 + i % 20, 22, i % 5 < 2 ? 1 : 3, i % 5 < 2 ? 12 : 6, 20, '20.0', 'f', n++));
  for (let i = 0; i < 100; i++) Y.push(L(1 + i % 20, 9, 2, 8, '-', '-', 'f', n++));
  for (let i = 0; i < 100; i++) Y.push(L(1 + i % 20, 9, 3, 30, '-', '-', 'q', n++));
  for (let i = 0; i < 300; i++) Y.push(L(60, 9, 3, 0, 7, '7.0', 'f', n++));
  Y.sort((a, b) => parseInt(a.split(' ')[1], 36) - parseInt(b.split(' ')[1], 36));
  const dev = async (Y, w = 390, h = 844, cfg = {}) => { const d = await H.device(b, { seed: mk(Y), cfg: { srs: true, vw: 'list', ipad: true, sb: 0, nl: 0, ...cfg }, dev: 'd1' }); await d.page.setViewportSize({ width: w, height: h }); await d.page.evaluate(() => A.stats()); await wait(250); return d };
  const txt = (d, s) => d.page.evaluate(s => [...document.querySelectorAll(s)].map(e => e.innerText.replace(/\s+/g, ' ').trim()).join(' | '), s);
  let d = await dev(Y), p = d.page;
  t.ok(await txt(d, '#app h1') === 'Statistiques' && await p.locator('#app .sxhero').count() === 1, 'l\'écran Statistiques ne change pas');
  await p.locator('#app [data-a="xhd"]').click(); await wait(250);
  t.ok(await txt(d, '#app h1') === 'Détails' && await p.evaluate(() => scrollY) === 0, 'la ligne « Détails » ouvre le nouvel écran');
  let k = await txt(d, '#app .xhk b'); t.ok(k === '83 % | 60 % | 6 s | 8 h - 10 h', 'les quatre chiffres', k);
  t.ok(/800 réponses/.test(await txt(d, '#app .xhf')), 'un mois par défaut : les réponses plus anciennes ne comptent pas', await txt(d, '#app .xhf'));
  let a = await txt(d, '#app .xhd'); t.ok(/Tu retiens 83 % de tes cartes, 90 % étaient prévus/.test(a) && /revues après 15 à 30 jours : 60 % au lieu de 90 %/.test(a) && /4-7 j 90 % 95 % 400/.test(a), 'oubli : prévu par le calcul, réel mesuré, et d\'où vient l\'écart', a);
  await p.locator('#app .xhk [data-v="n"]').click(); await wait(150); a = await txt(d, '#app .xhd');
  t.ok(/Oubliée 14 % 100 12 s/.test(a) && /Difficile 14 % 100 8 s/.test(a) && /Bien 60 % 420 6 s Facile 11 % 80 6 s/.test(a) && await p.evaluate(() => document.querySelector('#app .xhk [data-v="n"]').getAttribute('aria-pressed')) === 'true', 'notes : part, nombre et temps, flashcards seulement', a);
  await p.locator('#app .xhk [data-v="t"]').click(); await wait(150); a = await txt(d, '#app .xhd');
  t.ok(/6 s par carte, 30 s par question/.test(a) && /Une carte oubliée te prend 12 s, une carte réussie 6 s/.test(a) && /QCM réussi 30 s 100 50 min/.test(a) && !/QCM raté 0/.test(a), 'temps par carte et par question', a);
  await p.locator('#app .xhk [data-v="h"]').click(); await wait(150); a = await txt(d, '#app .xhd');
  t.ok(/entre 8 h et 10 h 95 % de réussite, contre 60 % le reste du temps/.test(a) && /pas forcément causé par l'heure/.test(a), 'heures : la meilleure tranche, sans en faire une cause', a);
  await p.locator('#app .xhv').dispatchEvent('pointerdown', { clientX: 60, clientY: 500, pointerType: 'touch' }); t.ok(/De 8 h à 10 h : 95 % de réussite, 400 révisions/.test(await txt(d, '#app .xhc')), 'toucher le graphique donne la valeur', await txt(d, '#app .xhc'));
  await p.locator('#app [data-a="xhp"][data-v="0"]').click(); await wait(150);
  t.ok(/1 100 réponses/.test((await txt(d, '#app .xhf')).replace(/\u202f|\u00a0/g, ' ')) && /contre 60 %/.test(await txt(d, '#app .xhd')), '« Tout » ajoute les anciennes, le sujet reste ouvert', await txt(d, '#app .xhf'));
  await p.locator('#app .xhk [data-v="n"]').focus(); await p.keyboard.press('Enter'); await wait(200); t.ok(await p.evaluate(() => XD + document.activeElement.dataset.v) === 'nn', 'au clavier, le sujet choisi garde le focus'); await p.evaluate(() => A.xht('h'));
  await p.evaluate(() => document.activeElement.blur()); await p.locator('#app .xhk [data-v="t"]').click(); await wait(200); t.ok(await p.evaluate(() => XD == 't' && !document.querySelector('#app .xhk :focus-visible')), 'au clic, aucun contour de clavier'); await p.evaluate(() => A.xht('h'));
  t.ok(!/S2|Rein/.test(await txt(d, '#app')), 'aucun rapport par dossier ou par matière');
  await p.locator('#app .tb .bk').click(); await wait(300); t.ok(await txt(d, '#app h1') === 'Statistiques', 'retour : Statistiques');
  await p.locator('#app [data-a="xhd"]').click(); await wait(200); await p.evaluate(() => history.back()); await wait(300); t.ok(await txt(d, '#app h1') === 'Statistiques', 'geste retour du navigateur : Statistiques');
  await p.locator('#app [data-a="xhd"]').click(); await wait(200); await p.locator('#app .tb [aria-label="Statistiques"]').last().click(); await wait(300); t.ok(await txt(d, '#app h1') === 'Statistiques', 'l\'icône Statistiques revient aussi');
  await p.locator('#app .tb [aria-label="Statistiques"]').last().click(); await wait(300); t.ok(await p.evaluate(() => view) === 'browse', 'la retoucher sort, comme avant');
  t.ok(!d.errs.length, 'aucune erreur JavaScript', d.errs.join(' | ')); await d.ctx.close();
  // heures sans écart net, trop peu de réponses, sans répétition espacée
  d = await dev([...Array(400)].map((_, i) => L(1 + i % 20, i % 2 ? 9 : 15, i % 20 < 2 ? 1 : 3, 6, 7, '7.0', 'f', i)), 1180, 820); await d.page.evaluate(() => { A.xhd(); A.xht('h') }); await wait(200);
  t.ok(/Aucune heure ne sort du lot/.test(await txt(d, '#app .xhd')), 'deux tranches égales : aucun écart annoncé'); await d.page.evaluate(() => A.xht('o')); t.ok(/conforme à la prévision/.test(await txt(d, '#app .xhd')), 'rappel égal à la prévision : dit comme tel', await txt(d, '#app .xhd')); await d.ctx.close();
  d = await dev(Y.slice(0, 84)); await d.page.evaluate(() => A.xhd()); await wait(200); a = await txt(d, '#app .sxgr'); t.ok(/Il en faut 200/.test(a) && /Tu en as 84/.test(a) && !await d.page.locator('#app .xhk').count(), 'moins de 200 réponses : l\'écran attend', a); await d.ctx.close();
  d = await dev([], 390, 844, { srs: false }); t.ok(!await d.page.locator('#app [data-a="xhd"]').count(), 'sans répétition espacée : pas de ligne « Détails »'); await d.ctx.close();
  // aucun débordement, dans les quatre sujets
  for (const [w, h] of [[320, 568], [390, 844], [844, 390], [820, 1180], [1440, 900]]) { d = await dev(Y, w, h); const r = await d.page.evaluate(async () => { const o = []; A.xhd(); for (const v of 'onth') { A.xht(v); await new Promise(r => setTimeout(r, 120)); const c = document.querySelector('#app .xhd').getBoundingClientRect(); if (document.documentElement.scrollWidth > innerWidth || [...document.querySelectorAll('#app .xhd table,#app .xhd svg')].some(e => e.getBoundingClientRect().right > c.right - 12)) o.push(v) } return o.join() }); t.ok(r === '', 'aucun débordement, ' + w + ' × ' + h, r); await d.ctx.close() }
  return t;
}
module.exports = { run };
if (require.main === module) require('./run').main([__filename]);
