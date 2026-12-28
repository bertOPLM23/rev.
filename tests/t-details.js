// 28/12/2026 : écran « Détails » des Statistiques (période, quatre chiffres, graphique et tableau), calculé sur l'historique des réponses.
const H = require('./lib/h'), M = require('./lib/md');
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
  // « Ta vue » : une feuille pour la période et les chiffres
  t.ok(!await p.locator('#app .xhs').count() && await txt(d, '#app .xvl') === '30 derniers jours Les 4 chiffres Modifier', 'plus d\'onglets de période : une ligne résume la vue', await txt(d, '#app .xvl'));
  await p.locator('#app .xvl').click(); await wait(500); const val = () => p.evaluate(() => document.querySelector('#xvd').value);
  t.ok(await val() === '30' && await p.locator('#asd [role="switch"]').count() === 5, 'la feuille : nombre de jours, depuis le début, quatre chiffres');
  await p.locator('#asd .xvb').last().click(); await p.locator('#asd .xvb').last().click(); await p.locator('#asd .xvb').first().click(); t.ok(await val() === '31' && /^31 derniers jours/.test(await txt(d, '#app .xvl')), 'moins et plus : un jour à la fois, l\'écran suit');
  await p.locator('#xvd').click(); await p.keyboard.type('6x'); t.ok(await val() === '6' && /^6 derniers jours/.test(await txt(d, '#app .xvl')) && /200 réponses/.test(await txt(d, '#app .xhf')), 'nombre tapé : chiffres seulement, l\'écran suit', await txt(d, '#app .xhf'));
  await p.keyboard.type('00'); await wait(50); t.ok(await val() === '600', 'nombre trop grand : accepté pendant la frappe'); await p.locator('#asd .shf [data-a="asc"]').click(); await wait(400); t.ok(!await p.locator('#asd').count(), '« Terminé » ferme du premier coup, même depuis le champ');
  t.ok(await p.evaluate(() => xv().d === xvMax() && xvMax() >= 60 && xvMax() <= 62), 'puis ramené au nombre de jours enregistrés', await txt(d, '#app .xvl'));
  await p.locator('#app .xvl').click(); await wait(500); await p.locator('#xvd').click(); await p.keyboard.press('Backspace'); await p.evaluate(() => document.activeElement.blur()); t.ok(+await val() >= 60, 'champ vidé : le dernier nombre revient');
  const swi = k => p.locator('#asd [role="switch"][data-v="' + k + '"]'); await swi('0').click(); t.ok(await swi('0').getAttribute('aria-checked') === 'true' && /^Depuis le début/.test(await txt(d, '#app .xvl')), '« Depuis le début »');
  await swi('n').click(); await swi('t').click(); t.ok(await txt(d, '#app .xhk small') === 'Oubli | Heures' && /Oubli, Heures/.test(await txt(d, '#app .xvl')), 'chiffres masqués', await txt(d, '#app .xhk small'));
  await swi('h').click(); t.ok(await p.evaluate(() => XD) === 'o' && /Tu retiens/.test(await txt(d, '#app .xhd h2')), 'le chiffre ouvert est masqué : le premier restant s\'ouvre');
  t.ok(await swi('o').isDisabled() && /au moins un/.test(await swi('o').innerText()), 'le dernier chiffre ne peut pas être masqué'); await p.evaluate(() => A.xvk('o')); t.ok(await txt(d, '#app .xhk small') === 'Oubli', 'même par une action directe');
  for (const k of 'nth') await swi(k).click(); await p.keyboard.press('Escape'); await wait(400); t.ok(!await p.locator('#asd').count() && await p.locator('#app .xhk button').count() === 4, 'Échap ferme, les quatre chiffres sont revenus'); await p.evaluate(() => A.xht('h')); await wait(100);
  t.ok(/1 100 réponses/.test((await txt(d, '#app .xhf')).replace(/\u202f|\u00a0/g, ' ')) && /contre 60 %/.test(await txt(d, '#app .xhd')), '« Depuis le début » ajoute les anciennes', await txt(d, '#app .xhf'));
  await p.locator('#app .xhk [data-v="n"]').focus(); await p.keyboard.press('Enter'); await wait(200); t.ok(await p.evaluate(() => XD + document.activeElement.dataset.v) === 'nn', 'au clavier, le sujet choisi garde le focus'); await p.evaluate(() => A.xht('h'));
  await p.evaluate(() => document.activeElement.blur()); await p.locator('#app .xhk [data-v="t"]').click(); await wait(200); t.ok(await p.evaluate(() => XD == 't' && !document.querySelector('#app .xhk :focus-visible')), 'au clic, aucun contour de clavier'); await p.evaluate(() => A.xht('h'));
  t.ok(!/S2|Rein/.test(await txt(d, '#app')), 'aucun rapport par dossier ou par matière');
  await p.locator('#app .tb .bk').click(); await wait(300); t.ok(await txt(d, '#app h1') === 'Statistiques', 'retour : Statistiques');
  await p.locator('#app [data-a="xhd"]').click(); await wait(200); await p.evaluate(() => history.back()); await wait(300); t.ok(await txt(d, '#app h1') === 'Statistiques', 'geste retour du navigateur : Statistiques');
  await p.locator('#app [data-a="xhd"]').click(); await wait(200); await p.locator('#app .tb [aria-label="Statistiques"]').last().click(); await wait(300); t.ok(await txt(d, '#app h1') === 'Statistiques', 'l\'icône Statistiques revient aussi');
  await p.locator('#app .tb [aria-label="Statistiques"]').last().click(); await wait(300); t.ok(await p.evaluate(() => view) === 'browse', 'la retoucher sort, comme avant');
  // la dernière vue est gardée après fermeture
  await p.evaluate(() => { A.stats(); A.xhd(); A.xvp('0'); xvSet({ d: 12 }); A.xvk('t'); A.xht('n') }); await wait(900); await d.reload(); await p.evaluate(() => { A.stats(); A.xhd() }); await wait(200);
  t.ok(await txt(d, '#app .xvl') === '12 derniers jours Oubli, Notes, Heures Modifier' && await p.evaluate(() => XD) === 'n', 'app fermée puis rouverte : période, chiffres et chiffre ouvert gardés', await txt(d, '#app .xvl'));
  t.ok(await p.evaluate(() => { const a = xvT0(1), b = xvT0(3), z = new Date(a); return z.getHours() === 4 && Math.floor((a - z.getTimezoneOffset() * 6e4 - DSH) / 864e5) === day() && Math.round((a - b) / 864e5) === 2 && xvL(1) === "Aujourd'hui" }), 'un jour commence à 4 h, comme partout dans l\'app');
  t.ok(await p.evaluate(() => { const r = []; for (const c of [{ d: 'x' }, { d: -3 }, { n: '' }, { n: 'zz' }, { s: 'q' }, null]) { G('xv').c = c; const v = xv(); r.push(v.on.length === 4 && v.d === 30 && v.s === 'o') } return r.every(Boolean) }), 'vue illisible : la vue de départ, sans erreur');
  t.ok(!d.errs.length, 'aucune erreur JavaScript', d.errs.join(' | ')); await d.ctx.close();
  // deux appareils : la vue suit, et ne remplace jamais un réglage
  { const e = await M.setup({ browser: b }), { d1, d2 } = e, V = x => x.page.evaluate(() => { const v = xv(); return v.d + v.on.join('') + v.s });
    await d1.page.evaluate(Y => { S.nodes.push({ id: 'log-dev1-y0', p: '-', k: 'log', h: {}, u: hlc(), y: Y }); save(); A.stats(); A.xhd() }, Y.slice(-500)); await e.both(2);
    d2.offline = true; await d2.page.evaluate(() => { cfg.nl = 7; saveCfg() }); const u0 = await d1.page.evaluate(() => (G('set') || {}).u); await d1.page.evaluate(() => { xvSet({ d: 21 }); A.xvk('t'); A.xht('h') }); await H.sync(d1);
    t.ok(await d1.page.evaluate(() => (G('set') || {}).u) === u0, 'changer de vue ne touche pas aux réglages'); d2.offline = false; await e.both(3);
    t.ok(await V(d1) === '21onhh' && await V(d2) === '21onhh', 'la vue suit sur l\'autre appareil', await V(d2)); t.ok(await d1.page.evaluate(() => cfg.nl) === 7 && await d2.page.evaluate(() => cfg.nl) === 7, 'le réglage changé hors ligne sur l\'autre appareil est gardé');
    await d2.page.evaluate(() => { view = 'stats'; XD = 'o'; render(); A.xvo() }); await d2.page.locator('#xvd').focus(); await d2.page.keyboard.type('4'); await d1.page.evaluate(() => xvSet({ n: 'on' })); await H.sync(d1); await H.sync(d2); t.ok(await d2.page.evaluate(() => document.activeElement.id) === 'xvd', 'une synchronisation ne vide pas le champ en cours de frappe');
    await e.both(3); const n0 = e.srv.log.length; await e.both(3); t.ok(e.srv.log.length === n0 && await V(d1) === await V(d2), 'mêmes vues, aucune écriture au repos', await V(d1) + ' ' + await V(d2)); t.ok(!d1.errs.concat(d2.errs).length, 'aucune erreur sur les deux appareils', d1.errs.concat(d2.errs).join(' | ')); await e.close() }
  // heures sans écart net, trop peu de réponses, sans répétition espacée
  d = await dev([...Array(400)].map((_, i) => L(1 + i % 20, i % 2 ? 9 : 15, i % 20 < 2 ? 1 : 3, 6, 7, '7.0', 'f', i)), 1180, 820); await d.page.evaluate(() => { A.xhd(); A.xht('h') }); await wait(200);
  t.ok(/Aucune heure ne sort du lot/.test(await txt(d, '#app .xhd')), 'deux tranches égales : aucun écart annoncé'); await d.page.evaluate(() => A.xht('o')); t.ok(/conforme à la prévision/.test(await txt(d, '#app .xhd')), 'rappel égal à la prévision : dit comme tel', await txt(d, '#app .xhd')); await d.ctx.close();
  d = await dev(Y.slice(0, 84)); await d.page.evaluate(() => A.xhd()); await wait(200); a = await txt(d, '#app .sxgr'); t.ok(/Il en faut 200/.test(a) && /Tu en as 84/.test(a) && !await d.page.locator('#app .xhk').count(), 'moins de 200 réponses : l\'écran attend', a); await d.ctx.close();
  d = await dev([], 390, 844, { srs: false }); t.ok(!await d.page.locator('#app [data-a="xhd"]').count(), 'sans répétition espacée : pas de ligne « Détails »'); await d.ctx.close();
  // aucun débordement, dans les quatre sujets
  for (const [w, h, fs] of [[320, 568], [320, 568, 2], [390, 844, 2], [390, 844], [844, 390], [820, 1180], [1440, 900]]) { d = await dev(Y, w, h, { fs: fs || 0 }); const r = await d.page.evaluate(async () => { const o = []; A.xhd(); A.xvo(); await new Promise(r => setTimeout(r, 500)); { const m = document.querySelector('#asd .sh').getBoundingClientRect(); if (m.left < 0 || m.right > innerWidth || [...document.querySelectorAll('#asd .asr *')].some(e => e.getBoundingClientRect().right > m.right - 12)) o.push('feuille') } A.asc(); for (const v of 'onth') { A.xht(v); await new Promise(r => setTimeout(r, 120)); const c = document.querySelector('#app .xhd').getBoundingClientRect(); if (document.documentElement.scrollWidth > innerWidth || [...document.querySelectorAll('#app .xhd table,#app .xhd svg')].some(e => e.getBoundingClientRect().right > c.right - 12)) o.push(v) } return o.join() }); t.ok(r === '', 'aucun débordement, ' + w + ' × ' + h + (fs ? ', texte très grand' : ''), r); await d.ctx.close() }
  return t;
}
module.exports = { run };
if (require.main === module) require('./run').main([__filename]);
