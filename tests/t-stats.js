// 25/12/2026 : Statistiques « Cap sur l'examen » (un seul examen, aucun rapport par matière) et calculs corrigés.
const H = require('./lib/h'), M = require('./lib/md');
async function run(b) {
  const t = H.suite('Statistiques : cap sur l\'examen, calculs corrigés, examens blancs enregistrés');
  const T = H.dayNow();
  // S2 : 100 cartes (40 acquises, 30 en cours, 30 jamais vues) ; S1 : examen passé ; X : paquet exclu
  const mk = (left, o = {}) => {
    const n = []; let u = 1000; const F = (id, x) => n.push({ id, p: 0, k: 'f', name: id, u: u++, ...x }), P = (id, p, k, name, items, x) => n.push({ id, p, k, name, items, u: u++, cr: (T - 30) * 864e5 + 4e7, ...x });
    const c = (q, x) => ({ q, a: 'r', ...x }), R = (q, x) => c(q, { st: 2, s: 40, df: 5, l: T - 5, d: T + 9, n: 4, m: 0, t: 1e12, f: T - 30, ...x });
    F('S2', { xd: T + left }); F('S1', { xd: T - 10 });
    P('a', 'S2', 'fc', 'Rein · Flashcards', [...Array(40)].map((_, i) => R('A' + i)).concat([...Array(20)].map((_, i) => R('B' + i, { s: 5, f: T - 1 - (i % 14), d: T + 2 })), [...Array(20)].map((_, i) => c('N' + i))));
    P('q', 'S2', 'qcm', 'Rein · QCM', [...Array(10)].map((_, i) => ({ ...R('Q' + i, { s: 5, d: T + (i < 4 ? -2 : 3), m: i < 2 ? 5 : 0, n: 9 }), a: undefined, o: [0, 1, 2, 3, 4].map(j => ({ t: 'p' + j, k: j < 2 })), e: '' })).concat([...Array(10)].map((_, i) => ({ q: 'M' + i, o: [0, 1, 2, 3, 4].map(j => ({ t: 'p' + j, k: j < 2 })), e: '' }))));
    P('z', 'S1', 'fc', 'Ancien', [...Array(25)].map((_, i) => R('Z' + i, { d: T - 3, m: 9, s: 3 })));
    P('x', 'S2', 'fc', 'Exclu', [...Array(25)].map((_, i) => R('X' + i, { d: T - 3, m: 9, s: 3 })), { h: 1 });
    const h = {}, r = {}; for (let d = T - 60; d < T; d++) { h[d] = 20; r[d] = [20, d > T - 7 ? 12 : 17] } n.push({ id: 'log-old', p: '-', k: 'log', h, r, u: u++ });
    return { gid: 'g', t: Date.now(), nodes: n, ...o };
  };
  const dev = async (left, cfg, w = 390, hh = 844) => { const d = await H.device(b, { seed: mk(left), cfg: { srs: true, vw: 'list', ipad: true, sb: 0, nl: 0, ...cfg }, dev: 'd1' }); await d.page.setViewportSize({ width: w, height: hh }); await d.page.evaluate(() => A.stats()); await d.page.waitForTimeout(120); return d };
  const txt = (d, s) => d.page.evaluate(s => [...document.querySelectorAll(s)].map(e => e.innerText.replace(/\s+/g, ' ').trim()).join(' | '), s);

  // 1) écran, iPhone
  let d = await dev(50), p = d.page, a = await txt(d, '#app .sxhero');
  t.ok(/Examen dans 50 jours/.test(a) && await p.evaluate(() => document.querySelector('#app .sxbar').getAttribute('aria-label')) === '40 acquises, 30 en cours, 30 jamais vues', 'une barre pour toutes les cartes de l\'examen (paquet exclu et examen passé écartés)', a);
  t.ok(!/S1|S2|Ancien|Exclu/.test(await txt(d, '#app')), 'aucun rapport par dossier ou par matière');
  t.ok(/Tu avances assez vite/.test(a) && /Il reste 30 cartes à découvrir avant J-8\. 2 par jour suffisent, tu en découvres 1\./.test(a) && /cours déjà ajoutés/.test(a), 'le verdict compare le rythme réel au rythme nécessaire', a);
  const v = await p.evaluate(() => { const E = sxExam(sxPacks()), g = gInfo('S2'); return [E.need, g.q, E.dl, g.dl] });
  t.ok(v[0] === v[1] && v[2] === v[3], 'le nombre de cartes par jour est le même que dans le badge Examen de l\'accueil', v.join(' '));
  t.ok(await p.evaluate(() => [...document.querySelectorAll('#app .sxv svg')].length === 2 && document.documentElement.scrollWidth <= innerWidth), 'deux courbes dessinées, aucun débordement');
  t.ok(/^30 révisions d'ici/.test(await txt(d, '#app .sx7 h2')), 'charge de la semaine : seulement ce qui est proposé dans « Réviser »', await txt(d, '#app .sx7'));
  const bars = await p.evaluate(() => { const s = [...document.querySelectorAll('#app .sxg>span')].map(e => [e.querySelector('i').getBoundingClientRect().height, +(e.dataset.t.match(/: (\d+)/) || [0, 0])[1]]).filter(x => x[1]); return s.map(x => x[0] / x[1]) });
  t.ok(bars.length > 1 && Math.max(...bars) / Math.min(...bars) < 1.15, 'hauteur des barres proportionnelle au nombre de révisions', bars.map(x => x.toFixed(1)).join(' '));
  t.ok(/En baisse/.test(await txt(d, '#app .sx5')) && /%/.test(await txt(d, '#app .sx5')), 'révisions réussies : la baisse est dite en toutes lettres', await txt(d, '#app .sx5'));
  // lecture d'un jour au toucher et aux flèches
  const bx = await p.locator('#app .sxg').boundingBox(); await p.evaluate(y => scrollTo(0, y), bx.y - 200); const b2 = await p.locator('#app .sxg').boundingBox();
  await p.mouse.move(b2.x + b2.width * 2.5 / 14, b2.y + 50); t.ok(/: 20 révisions/.test(await txt(d, '#app .sx7 .sxcp')), 'toucher une barre : le jour et le nombre s\'affichent dessous', await txt(d, '#app .sx7 .sxcp'));
  await p.mouse.move(5, 5); t.ok(/plus gros jour/.test(await txt(d, '#app .sx7 .sxcp')), 'la phrase d\'origine revient ensuite');
  await p.locator('#app .sxg').focus(); await p.keyboard.press('ArrowLeft'); t.ok(/ : /.test(await txt(d, '#app .sx7 .sxcp')), 'les flèches du clavier font la même chose'); await p.evaluate(() => document.activeElement.blur());

  // 2) cartes qui résistent : feuille, modification, sortie de la liste
  t.ok(await p.evaluate(() => hardList().map(x => x.i.q).join()) === 'Q0,Q1', 'cartes qui résistent : 4 oublis au moins, pas les cartes acquises, exclues ou d\'un examen passé');
  await p.locator('#app .sxli[data-v="card"]').click(); await p.waitForTimeout(400);
  await p.locator('#asd .sxq .rqbtn').first().click(); await p.waitForTimeout(300);
  await p.evaluate(() => { const e = [...document.querySelectorAll('textarea,input')].find(x => /^Q0$/.test(x.value)); e.value = 'Q0 réécrite'; e.dispatchEvent(new Event('input', { bubbles: true })); A.cxs() }); await p.waitForTimeout(300);
  t.ok(await p.evaluate(() => { const i = G('q').items[0]; return i.q === 'Q0 réécrite' && i.rw === 5 && mOf(i) === 5 && hardList().length === 1 && /Cartes à réécrire/.test(document.getElementById('asd').innerText) }), 'une carte réécrite quitte la liste, ses compteurs ne changent pas, la feuille reste ouverte', JSON.stringify(await p.evaluate(() => [G('q').items[0].q, G('q').items[0].rw, hardList().length])));
  await p.evaluate(() => { AS = null; asRender(); G('q').items.forEach(i => { if (i.d != null) { i.f = day() - 25 } }); G('a').items.forEach(i => { if (i.s === 40) i.s = 9 }); save(); render() });
  t.ok(/Cours à reprendre 1/.test(await txt(d, '#app .sxrw')) && await p.evaluate(() => { const c = sxCours(); return c.length === 1 && c[0].n === 50 && c[0].a === 50 }), 'cours à reprendre : flashcards et QCM d\'un même cours comptés ensemble', await txt(d, '#app .sxrw'));

  // 3) régularité
  await p.locator('#app .sxli[data-v="reg"]').click(); await p.waitForTimeout(400);
  t.ok(/29 jours travaillés sur 30/.test(await txt(d, '#asd .cft')), 'régularité : jours travaillés sur 30', await txt(d, '#asd .cft'));
  await p.evaluate(() => document.querySelector('#asd .hm i[data-v="' + (day() - 3) + '"]').click());
  t.ok(/: 20 révisions/.test(await txt(d, '#asd .hmd')) && await p.evaluate(() => !!document.getElementById('asd')), 'toucher un jour du calendrier : la feuille reste ouverte', await txt(d, '#asd .hmd'));
  await p.locator('#asd .hm').focus(); const h0 = await txt(d, '#asd .hmd'); await p.keyboard.press('ArrowLeft'); t.ok(await txt(d, '#asd .hmd') !== h0, 'calendrier accessible au clavier');
  await p.evaluate(() => { AS = null; asRender() });

  // 4) examens blancs
  const exam = f => p.evaluate(src => { const f = eval(src); cur = 0; A.exs(); xs.ids = new Set(['q']); A.xgo(); deck.items.forEach((it, j) => { const s = f(j, po(it)); if (s) ex.s[j] = s }); A.xfin(); return [LG().h[day()] || 0, (LG().eb || []).length, document.querySelector('#app .done').innerText] }, f.toString());
  let e1 = await exam(() => null);
  t.ok(e1[0] === 0 && e1[1] === 0 && /n'est pas gardé/.test(e1[2]), 'examen rendu vide : ni révision, ni jour de série, ni score', JSON.stringify(e1));
  e1 = await exam((j, o) => j < 12 ? Object.fromEntries(o.map((x, k) => [k, j < 9 ? !!x.k : !x.k])) : null);
  const eb = await p.evaluate(() => LG().eb[0]);
  t.ok(e1[0] === 12 && eb.n === 20 && eb.ok === 9 && eb.d === T, 'examen à moitié rempli : 12 révisions comptées, score 9 / 20 enregistré', JSON.stringify([e1, eb]));
  await p.evaluate(() => { A.cd(0); A.stats() }); t.ok(/Examens blancs 9 sur 20/.test(await txt(d, '#app .sxrw')), 'le dernier score s\'affiche', await txt(d, '#app .sxrw'));

  // 5) une seule réponse par carte et par jour dans les révisions réussies
  const r = await p.evaluate(() => { A.cd(0); deck = G('a'); const i = G('a').items[0], L = LG(); i.st = 2; i.l = day() - 5; const n0 = ((L.r || {})[day()] || [0, 0])[0]; recR(i, true); i.l = day(); recR(i, true); recR(i, true); return L.r[day()][0] - n0 });
  t.ok(r === 1, 'revoir trois fois la même carte le même jour ne compte qu\'une fois', String(r));
  t.ok(!d.errs.length, 'aucune erreur JavaScript (iPhone)', d.errs.join(' | ')); await d.ctx.close();

  // courbe des cartes acquises : point du jour, puis ligne ; deux jours de relevé, un jour sauté
  d = await dev(50); p = d.page;
  const cv = () => p.evaluate(() => { const e = document.querySelector('#app .sxv[data-g=cv]'); return [[...e.querySelectorAll('text.b')].map(x => x.textContent).join(' | '), e.querySelectorAll('path.sxl1').length, e.querySelectorAll('circle').length, SXD.cv.Q0.slice(-4).join()] });
  let c0 = await cv(); t.ok(/70 vues \| 40 acquises/.test(c0[0]) && c0[1] === 0 && c0[2] === 2 && c0[3] === ',,,40', 'premier jour : un point « 40 acquises », pas de fausse courbe', JSON.stringify(c0));
  t.ok(await p.evaluate(() => { const o = LG().aq[day()]; return o && o[1].S2 === 40 && Object.keys(o[1]).length === 1 }), 'le relevé est rangé par dossier d\'examen, sans l\'examen passé ni les paquets exclus');
  await p.evaluate(() => { const L = LG(); L.aq[day() - 3] = [1, { S2: 22 }]; L.aq[day() - 1] = [1, { S2: 500 }]; L.aq[day() - 900] = [1, { S2: 3 }]; render() });
  c0 = await cv(); t.ok(c0[1] === 1 && c0[3] === '22,,70,40', 'ensuite : une ligne, le jour non ouvert est sauté, jamais plus d\'acquises que de vues', JSON.stringify(c0));
  const cb = await p.locator('#app .sxv[data-g=cv]').boundingBox(); await p.evaluate(y => scrollTo(0, y), cb.y - 200); await p.locator('#app .sxv[data-g=cv]').focus(); for (let k = 0; k < 4; k++) await p.keyboard.press('ArrowLeft');
  t.ok(/vues sur \d+ ajoutées, 22\u00a0acquises$/.test(await p.evaluate(() => document.querySelector('#app .sxv[data-g=cv] .sxcp').textContent)) , 'lecture d\'un jour passé : les trois nombres', await txt(d, '#app .sxv[data-g=cv] .sxcp'));
  await p.locator('#app [data-a="nxh"][data-v="acq"]').click(); t.ok(/courbe des cartes acquises commence le/.test(await txt(d, '#app .sxhero')), 'l\'aide dit depuis quand la courbe existe');
  await p.evaluate(() => { deck = G('a'); const i = G('a').items[0]; rec(i, false); applyP(i, opts(i)[0]); i.t = hlc(); save() });
  t.ok(await p.evaluate(() => LG().aq[day()][1].S2 === 39 && !LG().aq[day() - 900]), 'une carte oubliée fait baisser le relevé du jour ; les relevés de plus de 400 jours sont retirés');
  t.ok(!d.errs.length, 'aucune erreur JavaScript (courbe)', d.errs.join(' | ')); await d.ctx.close();

  // 6) compteur du jour : des cartes, pas des réponses
  d = await dev(50); p = d.page;
  const day3 = await p.evaluate(async () => { const o = []; const s = async () => { A.cd(0); await new Promise(r => setTimeout(r, 750)); const b = document.querySelector('#app .nxday b'); o.push(b ? b.textContent : '') }; G('q').items.forEach(i => { if (i.d == null) { i.st = 2; i.s = 40; i.l = day() - 1; i.d = day() + 30; i.n = 1 } }); G('a').items = G('a').items.filter(i => i.d != null); G('q').items.slice(0, 4).forEach(i => { i.d = day() }); save(); await s();
    const its = G('q').items.slice(0, 4), go = g => { its.forEach(i => { deck = G('q'); view = 'study'; rec(i, g > 1); recR(i, g > 1); applyP(i, opts(i)[g - 1]); i.t = hlc() }); save() }; go(1); await s(); go(3); await s(); return o });
  t.ok(/^0 sur 4$/.test(day3[0]) && /^0 sur 4$/.test(day3[1]) && /^4 sur 4$/.test(day3[2]), 'accueil : quatre cartes oubliées puis revues donnent « 4 sur 4 », pas « 8 sur 8 »', day3.join(' / ')); await d.ctx.close();

  // 7) la dernière semaine, l'absence d'examen, l'absence de cartes
  d = await dev(5); p = d.page; a = await txt(d, '#app');
  t.ok(/Tout est disponible jusqu'à l'examen/.test(a) && !/en retard/.test(a) && await p.evaluate(() => TD().odf + TD().odq) === 0 && !await p.evaluate(() => !!document.querySelector('#app .sx7')), 'dans les 8 derniers jours : ni faux retard, ni planning', a.slice(0, 260));
  await p.locator('#app .sxhero [data-a="sxw"]').first().click(); await p.waitForTimeout(150);
  t.ok(await p.evaluate(() => view === 'study' && deck.k === 'fc' && deck.items.length === 20 && deck.items.every(i => i.s < 21)), 'son bouton lance seulement les cartes encore en cours', await p.evaluate(() => view + ' ' + deck.items.length)); await d.ctx.close();
  d = await dev(50, {}, 1180, 820); p = d.page;
  t.ok(await p.evaluate(() => document.querySelectorAll('#app .sx3>.sxc').length >= 2 && !document.querySelector('#app .sxli[data-v="card"]') && document.documentElement.scrollWidth <= innerWidth), 'iPad : les listes sont directement dans la page');
  await p.setViewportSize({ width: 600, height: 820 }); await p.waitForTimeout(250); t.ok(await p.evaluate(() => !!document.querySelector('#app .sxli[data-v="card"]') && document.documentElement.scrollWidth <= innerWidth), 'fenêtre réduite : elles deviennent des lignes à toucher');
  await p.evaluate(() => { delete G('S2').xd; G('S1').h = 1; save(); render() }); a = await txt(d, '#app .sxhero'); t.ok(/Choisir la date/.test(a) && !/Examen dans/.test(a), 'sans date d\'examen : l\'écran propose d\'en choisir une', a);
  await p.evaluate(() => { S.nodes = [{ id: 'S2', p: 0, k: 'f', name: 'S2', u: 1, xd: day() + 100 }]; save(); render() }); a = await txt(d, '#app'); t.ok(/Aucune carte pour cet examen/.test(a) && /Nouveau cours/.test(a) && !/NaN|Infinity|undefined/.test(a), 'aucune carte : une phrase et un bouton', a);
  await p.evaluate(() => { cfg.srs = false; render() }); t.ok(!/Examen dans|NaN|undefined/.test(await txt(d, '#app')), 'répétition espacée coupée : pas de planning affiché');
  t.ok(!d.errs.length, 'aucune erreur JavaScript (iPad)', d.errs.join(' | ')); await d.ctx.close();

  // 8) les examens blancs se synchronisent, sans écriture au repos
  const e = await M.setup({ browser: b }), { d1, d2 } = e;
  await d1.page.evaluate(() => { cur = nid('f2'); A.exs(); A.xgo(); deck.items.forEach((it, j) => { ex.s[j] = { 0: true } }); A.xfin(); A.cd(0) }); await e.both(3);
  t.ok(await d2.page.evaluate(() => sxEb().length === 1 && sxEb()[0].n === 4), 'le score arrive sur l\'autre appareil');
  const n0 = e.srv.log.length; await d1.page.evaluate(() => A.stats()); await d2.page.evaluate(() => A.stats()); await e.both(3);
  t.ok(e.srv.log.length === n0, 'ouvrir les Statistiques n\'écrit rien', String(e.srv.log.length - n0));
  // 9) courbe des cartes acquises (26/12/2026) : relevé quotidien
  const aq = d => d.page.evaluate(() => [...aqGet(['f1'])].map(x => [x[0] - day(), x[1]]));
  t.ok(!(await aq(d1)).length && !(await d1.page.evaluate(() => S.nodes.some(n => n.aq))), 'sans date d\'examen : aucun relevé');
  await d1.page.evaluate(() => { const f = G('f1'); f.xd = day() + 60; f.u = hlc(); G('pA').items[2].s = 60; G('pA').items[2].t = hlc(); G('pA').u = hlc(); save() }); await e.both(3);
  const v0 = await d1.page.evaluate(() => sxExam(sxPacks()).ps.flatMap(p => p.items).filter(i => sxAcq(i, day())).length), a1 = await aq(d1), a2 = await aq(d2);
  t.ok(v0 >= 1 && JSON.stringify(a1) === '[[0,' + v0 + ']]' && JSON.stringify(a2) === JSON.stringify(a1), 'le jour où l\'app est ouverte, le nombre de cartes acquises est noté et arrive sur l\'autre appareil', JSON.stringify([v0, a1, a2]));
  t.ok(await d1.page.evaluate(() => S.nodes.filter(n => n.aq).length) === 1, 'un seul appareil fait le relevé du jour');
  const n1 = e.srv.log.length; for (let k = 0; k < 4; k++) await e.both(1);
  t.ok(e.srv.log.length === n1, 'ensuite, plus aucune écriture', String(e.srv.log.length - n1));
  await d2.page.evaluate(() => { A.cd(0); deck = G('pA'); const i = deck.items[2]; rec(i, false); applyP(i, opts(i)[0]); i.t = hlc(); tc(i); save() }); await e.both(3);
  t.ok(JSON.stringify(await aq(d1)) === '[[0,' + (v0 - 1) + ']]' && JSON.stringify(await aq(d2)) === '[[0,' + (v0 - 1) + ']]', 'une révision met le relevé du jour à jour, le plus récent des deux appareils fait foi', JSON.stringify([await aq(d1), await aq(d2)]));
  t.ok(!d1.errs.length && !d2.errs.length, 'aucune erreur JavaScript (synchronisation)', d1.errs.concat(d2.errs).join(' | ')); await e.close();
  return t;
}
module.exports = { run };
if (require.main === module) require('./run').main([__filename]);
