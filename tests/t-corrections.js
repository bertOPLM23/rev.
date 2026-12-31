// 31/12/2026 : correction sous chaque proposition d'un QCM, QCS, consigne « depuis un sujet » (questions inventées, aucune donnée réelle).
const H = require('./lib/h'), M = require('./lib/md'), D = require('./lib/data'), fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const OLD = path.join(os.tmpdir(), 'rev-old-2026-12-30-2.html');
if (!fs.existsSync(OLD)) fs.writeFileSync(OLD, cp.execSync('git show e993df0:index.html', { cwd: H.ROOT, maxBuffer: 1 << 26 }));
const TXT = ['Q: Parmi ces propositions, laquelle (ou lesquelles) est exacte ?', 'Le cœur a quatre cavités*', 'J: VRAI. Deux atriums ; deux ventricules.', 'Le cœur a trois valves', 'J: FAUX. Il en a **quatre**.', 'Le cœur est un muscle*', 'Le cœur est dans l\'abdomen', 'J: Faux, il est dans le thorax.', 'Le cœur bat 10 fois par minute',
  'Q: Parmi ces propositions, laquelle (ou lesquelles) est exacte ?', 'Le foie est à droite*', 'La rate est à droite', 'J: Elle est à gauche.', 'Le rein est impair', 'L\'estomac est pair', 'Le cœur a trois valves',
  'QCS: Os de la cuisse : quelle proposition est exacte ?', 'Le tibia', 'J: Il est dans la jambe.', 'Le fémur*', 'J: C\'est l\'os le plus long.', 'L\'ulna', 'Le radius',
  'QCS: Deux vraies par erreur ?', 'a*', 'b*', 'c',
  'Q: Coupe histologique, repère 1 (schéma à ajouter)', 'épithélium*', 'cartilage', 'os', 'NOTE: n° 9 : question à relier.'].join('\n');

async function run(b) {
  const t = H.suite('QCM : correction sous chaque proposition, QCS, consigne « depuis un sujet »');
  const T = H.dayNow(), seed = D.mk(T), ops = [0, 1, 2, 3, 4].map(j => ({ t: 'prop ' + j, k: j < 2, c: j === 3 ? undefined : 'corr ' + j }));
  ops.forEach(o => { if (!o.c) delete o.c });
  seed.nodes.push({ id: 'n1', p: 0, k: 'qcm', name: 'Nouveau', u: 5000, items: [{ q: 'N0', o: ops }, { q: 'N1', o: ops.map(o => ({ ...o })), one: undefined }] },
    { id: 'o1', p: 0, k: 'qcm', name: 'Ancien', u: 5000, items: [{ q: 'A0', o: ops.map(({ t, k }) => ({ t, k })), e: 'explication globale' }] },
    { id: 's1', p: 0, k: 'qcm', name: 'Simple', u: 5000, items: [{ q: 'S0', one: 1, o: ops.slice(1).map(o => ({ ...o })) }] });
  seed.nodes.find(n => n.id === 'n1').items.forEach(i => delete i.one);
  const d = await H.device(b, { seed, cfg: { srs: true, nl: 0, hc: 9 }, dev: 'dev1' }), p = d.page;
  await p.setViewportSize({ width: 390, height: 844 });
  const ev = (f, a) => p.evaluate(f, a), w = ms => p.waitForTimeout(ms), click = async s => { await p.locator(s).first().click(); await w(350) };
  const open = async (id, n) => { await ev(() => A.cd(0)); await w(200); await ev(([id, n]) => { deck = G(id); view = 'study'; startQ([n]) }, [id, n]); await w(200) };
  const at = x => p.evaluate(x => po(deck.items[order[idx]]).findIndex(o => o.t === x), x);
  const row = x => p.evaluate(x => { const e = [...document.querySelectorAll('#app .opt')].find(e => e.querySelector('.ot').textContent.startsWith(x)), c = e.querySelector('.oc'); return { cls: e.className, c: c && c.textContent, tag: !!e.querySelector('.tg2') } }, x);

  // 1) révision
  await open('n1', 0);
  t.ok(await ev(() => !document.querySelector('#app .oc') && !/corr/.test(document.getElementById('app').textContent)), 'avant de valider : aucune correction visible');
  for (const x of ['prop 0', 'prop 2']) await click(`#app .opt[data-v="${await at(x)}"]`);
  await click('#app [data-a="val"]');
  const R = []; for (let i = 0; i < 5; i++) R.push(await row('prop ' + i));
  t.ok(R[0].c === 'Vraie. corr 0' && R[1].c === 'Vraie, oubliée. corr 1' && R[2].c === 'Fausse, cochée à tort. corr 2' && R[3].c === 'Fausse.' && R[4].c === 'Fausse. corr 4', 'chaque correction est sous sa proposition, malgré l\'ordre mélangé', JSON.stringify(R.map(r => r.c)));
  t.ok(R.every(r => !r.tag) && /hit/.test(R[0].cls) && /miss/.test(R[1].cls) && /ko/.test(R[2].cls) && await ev(() => !document.querySelector('#app .ex')), 'pas d\'étiquette à droite ni de bloc en bas');
  t.ok(await ev(() => [...document.querySelectorAll('#app .opt')].every(e => { const o = e.querySelector('.oc').getBoundingClientRect(), r = e.getBoundingClientRect(); return o.width > 200 && o.bottom <= r.bottom && getComputedStyle(e).opacity === '1' }) && document.documentElement.scrollWidth <= innerWidth), 'texte sur toute la largeur, rien de coupé ni de pâli');
  await open('o1', 0); await click(`#app .opt[data-v="${await at('prop 0')}"]`); await click('#app [data-a="val"]');
  t.ok(await ev(() => !document.querySelector('#app .oc') && /explication globale/.test(document.querySelector('#app .qb .ex').textContent) && document.querySelectorAll('#app .tg2').length === 2), 'ancien QCM : explication gardée en bas, étiquettes inchangées');

  // 2) QCS
  await open('s1', 0);
  t.ok(/Une seule proposition est vraie/.test(await ev(() => document.querySelector('#app .hint').textContent)), 'QCS annoncé');
  await click(`#app .opt[data-v="${await at('prop 2')}"]`); await click(`#app .opt[data-v="${await at('prop 1')}"]`);
  t.ok(await ev(() => document.querySelectorAll('#app .opt.s').length === 1 && /prop 1/.test(document.querySelector('#app .opt.s').textContent)), 'QCS : le second choix remplace le premier');
  await click('#app .opt.s'); t.ok(await ev(() => !document.querySelector('#app .opt.s')), 'QCS : retoucher décoche');
  await click(`#app .opt[data-v="${await at('prop 1')}"]`); await click('#app [data-a="val"]'); t.ok(await ev(() => score === 1), 'QCS juste');

  // 3) examen
  await ev(() => A.cd(0)); await w(250);
  await ev(() => { deck = { k: 'qcm', virt: true, name: 'x', items: [G('n1').items[0], G('s1').items[0]], own: new Map([[G('n1').items[0], G('n1')], [G('s1').items[0], G('s1')]]) }; ex = { s: [{}, {}], i: 1, t0: Date.now(), end: Date.now() + 6e5 }; qSeed(); view = 'exam'; render(); A.xo(0); A.xo(1) }); await w(150);
  t.ok(await ev(() => document.querySelectorAll('#app .opt.s').length === 1 && !document.querySelector('#app .oc')), 'examen : QCS à choix unique, aucune correction pendant l\'épreuve');
  await ev(() => A.xfin()); await w(300);
  t.ok(await ev(() => ex.bad.length >= 1 && [...document.querySelectorAll('#app .qb')].every(q => q.querySelectorAll('.oc').length === q.querySelectorAll('.opt').length) && !!document.querySelector('#app .oc')), 'examen terminé : corrections sous chaque proposition');

  // 4) fiche, recherche, éditeur
  await ev(() => A.back()); await w(300); await ev(() => A.cd(0)); await w(200);
  t.ok(await ev(() => { AS = { k: 'cpv', pid: 'n1', i: 0 }; const h = cardHTML(); AS = null; return /corr 4/.test(h) && /corr 0/.test(h) }), 'fiche d\'une question : corrections visibles');
  t.ok(await ev(() => { sq = 'corr 4'; const h = searchResultsHTML(); sq = ''; return /Correction : /.test(h) }), 'la recherche trouve le texte d\'une correction');
  await ev(() => A.edit('n1')); await w(200); await ev(() => A.ced(0)); await w(400);
  t.ok(await ev(() => document.querySelectorAll('.shd .oic').length === 5 && document.querySelectorAll('.shd .oic')[0].value === 'corr 0' && !document.getElementById('ed-e')), 'éditeur : un champ de correction par proposition');
  await p.locator('.shd .oic').nth(3).fill('corr 3'); await p.locator('.shd .oic').nth(4).fill(''); await click('.shd [data-a="cxs"]');
  t.ok(await ev(() => { const o = G('n1').items[0].o; return o[3].c === 'corr 3' && !('c' in o[4]) && o[0].c === 'corr 0' && o[0].k === true }), 'éditeur : ajoutée, retirée, les autres gardées');
  await ev(() => A.cd(0)); await w(150); await ev(() => A.edit('o1')); await w(150); await ev(() => A.ced(0)); await w(300);
  t.ok(await ev(() => document.getElementById('ed-e').value === 'explication globale'), 'éditeur d\'un ancien QCM : explication générale toujours modifiable'); await click('.shd [data-a="cxc"]');
  await ev(() => A.cd(0)); await w(150); await ev(() => A.edit('s1')); await w(150); await ev(() => A.ced(0)); await w(300); await click('.shd .otk >> nth=1'); await click('.shd [data-a="cxs"]');
  t.ok(await ev(() => !G('s1').items[0].one), 'QCS avec deux vraies après modification : redevient un QCM');

  // 5) lecture
  const r = await ev(x => parseAll(x), TXT), q = r.qcm;
  t.ok(q.length === 5 && r.fc.length === 0 && r.skip === 0 && r.notes.length === 1, 'sujet lu en entier, sans ligne perdue', JSON.stringify([q.length, r.fc.length, r.skip]));
  t.ok(q[0].o.length === 5 && q[0].o[0].c === 'Deux atriums ; deux ventricules.' && q[0].o[1].c === 'Il en a **quatre**.' && !q[0].o[2].c && q[0].o[3].c === 'Il est dans le thorax.' && q[0].o[2].k, 'corrections rattachées, « VRAI. » et « FAUX. » retirés', JSON.stringify(q[0].o));
  t.ok(/exacte \? \(2\)$/.test(q[1].q) && !/\(2\)/.test(q[0].q), 'énoncés identiques, propositions différentes : « (2) » ajouté', q[1].q);
  t.ok(q[2].one === 1 && !q[3].one && !q[0].one, 'QCS reconnu, seulement avec une seule réponse vraie');
  t.ok(q[4].fx === 1, 'schéma manquant : la question arrive dans « À corriger »');
  t.ok(await ev(() => { const r = parseAll('J: perdue\nQ: x\nJ: avant\na*\nb\nE: globale\nquestion ; réponse'); return r.qcm.length === 1 && r.qcm[0].e === 'globale' && r.fc.length === 1 && r.skip === 2 }), 'ligne J: mal placée ignorée, ancien format E: toujours lu');

  // 6) consignes
  const P = await ev(() => { const x = PI.split('<exemple>')[1].split('</exemple>')[0].trim().split('\n').slice(2).join('\n'); return { r: parseAll(x), tick: /`|\$\{/.test(PI + PR), e: /^E:/m.test(PR + PI) } });
  t.ok(P.r.qcm.length === 2 && P.r.skip === 0 && P.r.fc.length === 0 && P.r.qcm[1].one === 1 && P.r.notes.length === 1 && !P.tick && !P.e, 'l\'exemple de la consigne « depuis un sujet » est lu sans perte', JSON.stringify([P.r.qcm.length, P.r.skip]));
  t.ok(await ev(() => /en gras et les textes en rouge : ils ont exactement la même importance/.test(PR)), 'consigne « depuis un cours » : le rouge compte autant que le gras');
  await ev(() => A.cd(0)); await w(150); await ev(() => { window.__c = []; Object.defineProperty(navigator, 'clipboard', { value: { writeText: x => { window.__c.push(x); return Promise.resolve() } }, configurable: true }); A.imp() }); await w(250);
  await click('#imd [data-a="cp"]'); await click('#app [data-a="ims"][data-v="qc"]');
  t.ok(/Copier la consigne/.test(await ev(() => document.getElementById('imd').textContent)), 'changer de consigne : il faut la copier à nouveau');
  await click('#imd [data-a="cp"]'); t.ok(await ev(() => __c.length === 2 && __c[0] === PR && __c[1] === PI), 'chaque choix copie sa consigne');
  await p.fill('#tx', TXT); await w(200); t.ok(/5 QCM/.test(await ev(() => document.getElementById('msg').textContent)) && /dans le sujet/.test(await ev(() => document.getElementById('msg').textContent)), 'aperçu : 5 QCM et la note');
  await p.fill('#nm', 'Sujet 1'); await click('#imd .b.ok');
  t.ok(await ev(() => S.nodes.find(n => n.name === 'Sujet 1').items.length === 5), 'paquet créé');
  const add = async x => { await ev(() => A.cd(0)); await w(150); await ev(() => A.imp()); await w(300); await ev(() => { imp2.target = S.nodes.find(n => n.name === 'Sujet 1').id; A.cim('add') }); await p.fill('#tx', x); await w(150); await ev(() => A.add()); await w(250); return ev(() => S.nodes.find(n => n.name === 'Sujet 1').items.length) };
  t.ok(await add(TXT) === 5, 'même sujet importé deux fois dans le paquet : aucun doublon');
  t.ok(await add('Q: Parmi ces propositions, laquelle (ou lesquelles) est exacte ?\nw*\nx\ny\nz') === 6 && await ev(() => S.nodes.find(n => n.name === 'Sujet 1').items[5].q.endsWith('(3)')), 'autre question au même énoncé : ajoutée, pas prise pour un doublon');
  t.ok(d.errs.length === 0, 'aucune erreur', d.errs.join(' | '));
  if (d.ctx) await d.ctx.close();

  // 7) synchronisation
  const e = await M.setup({ browser: b, cfg: { srs: true, nl: 0 } }), { d1, d2 } = e;
  await d1.page.evaluate(L => { L.forEach(n => S.nodes.push({ ...n, u: hlc() })); save(); render() }, seed.nodes.filter(n => n.id === 'n1')); await e.both(3);
  const g = (x, f) => x.page.evaluate(f);
  t.ok(await g(d2, () => G('n1').items[0].o[0].c === 'corr 0'), 'les corrections arrivent sur l\'autre appareil');
  await g(d1, () => { G('n1').items[0].o[0].c = 'corr 0 bis'; G('n1').u = hlc(); save() }); await g(d2, () => { deck = G('n1'); const it = deck.items[1]; rec(it, true); recR(it, true); applyP(it, opts(it)[2]); save() }); await e.both(3);
  t.ok(await g(d2, () => G('n1').items[0].o[0].c === 'corr 0 bis') && await g(d1, () => G('n1').items[1].n === 1), 'correction modifiée d\'un côté, révision de l\'autre : tout est gardé');
  const n0 = e.srv.log.length; for (let k = 0; k < 4; k++) await e.both(1);
  t.ok(e.srv.log.length === n0, 'aucune écriture au repos');
  const d3 = await e.mk('dev3', { html: OLD }); e.all.push(d3); await e.both(3);
  await d3.page.evaluate(() => { deck = G('n1'); const it = deck.items[0]; rec(it, true); save() }); await e.both(3);
  t.ok(await g(d3, () => G('n1').items[0].o[0].c === 'corr 0 bis') && await g(d1, () => G('n1').items[0].o[0].c === 'corr 0 bis' && G('n1').items[0].n === 1), 'un appareil resté sur l\'ancienne version révise sans perdre les corrections');
  t.ok(e.all.every(x => x.errs.length === 0), 'aucune erreur (synchronisation)', e.all.map(x => x.errs.join()).join());
  await e.close(); return t;
}
module.exports = { run };
if (require.main === module) require('./run').main([__filename]);
