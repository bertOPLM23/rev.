// Survol à la souris (31/12/2026) : chaque élément cliquable réagit, le choix en cours reste distinct, rien ne reste allumé au doigt,
// trois points pâles au repos (3:1 au moins), jour du calendrier affiché sans clic, aucun mouvement si « Réduire les animations » est actif.
const H = require('./lib/h'), D = require('./lib/data');

async function run(b) {
  const t = H.suite('Survol : souris, trackpad de l’iPad, doigt, calendrier');
  const T = H.dayNow(), seed = D.mk(T), rev = { st: 2, s: 10, df: 5, l: T - 10, d: T, n: 3, m: 0, t: 1e12 };
  seed.nodes.push({ id: 'z1', p: 'f1', k: 'fc', name: 'Cours 1 · Flashcards', u: 5000, items: [{ q: 'a', a: 'b', ...rev }] }, { id: 'z2', p: 'f1', k: 'qcm', name: 'Cours 1 · QCM', u: 5001, items: [{ q: 'Z', o: [0, 1, 2, 3, 4].map(j => ({ t: 'p' + j, k: j < 2 })), e: 'x', ...rev }] },
    { id: 'log-dev1', p: '-', k: 'log', u: 9, h: { [T]: 7, [T - 1]: 12, [T - 8]: 3 } });
  const mk = async (w, h) => { const d = await H.device(b, { seed, cfg: { srs: true, nl: 5, vw: 'list' }, dev: 'dev1' }); await d.page.setViewportSize({ width: w, height: h }); d.page.setDefaultTimeout(5000); return d };
  const d = await mk(1280, 900), p = d.page, ev = (f, a) => p.evaluate(f, a);
  const st = s => ev(s => { const c = getComputedStyle(document.querySelector(s)); return { bg: c.backgroundColor, tr: c.translate, sh: c.boxShadow, op: +c.opacity } }, s);
  const away = async () => { await p.mouse.move(1279, 899); await p.waitForTimeout(260) };
  // repos, puis survol réel
  const hov = async (s, target) => { await away(); const a = await st(target || s), r = await p.locator(s).first().boundingBox(); await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await p.waitForTimeout(300); return [a, await st(target || s)] };
  const go = async f => { await ev(f); await p.waitForTimeout(320) };

  await go(() => A.cd('f1'));
  t.ok(await ev(() => !document.documentElement.classList.contains('ms')), 'avant tout mouvement de souris : aucune réaction active');
  let [a, z] = await hov('#app .item[data-id="f3"]>.main', '#app .item[data-id="f3"]');
  t.ok(await ev(() => document.documentElement.classList.contains('ms')), 'la souris est reconnue');
  t.ok(a.bg !== z.bg && z.tr === 'none', 'dossier : la ligne se teinte, sans bouger', JSON.stringify([a, z]));
  const f2 = await st('#app .item[data-id="f2"]'); t.ok(f2.bg === a.bg, 'les autres lignes ne changent pas');
  const dots = (await st('#app .item[data-id="f2"] .dots')).op, dh = (await st('#app .item[data-id="f3"] .dots')).op;
  t.ok(dots < .7 && dh === 1, 'trois points : pâles au repos, nets sur la ligne survolée', dots + ' / ' + dh);
  t.ok(await ev(o => { const L = c => { const f = v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]) }, R = (x, y) => { x = L(x); y = L(y); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05) }, m = (x, y) => x.map((v, i) => v * o + y[i] * (1 - o)); return R(m([79, 93, 86], [255, 253, 248]), [255, 253, 248]) >= 3 && R(m([163, 176, 168], [21, 36, 30]), [21, 36, 30]) >= 3 }, dots), 'trois points au repos : contraste d’au moins 3 pour 1, clair et sombre');
  [a, z] = await hov('#app .item[data-id="f3"] .dots'); t.ok(a.bg !== z.bg, 'trois points : fond sous la souris');
  t.ok((await st('#app .item[data-id="f3"]')).bg === f2.bg, 'souris sur les trois points : la ligne ne se teinte pas (ce n’est pas elle qu’on ouvre)');
  [a, z] = await hov('#app .sb .sd:not(.on)'); t.ok(a.bg !== z.bg, 'colonne de gauche');
  const on = (await st('#app .sb .sd.on')).bg; t.ok(on !== z.bg, 'le dossier ouvert reste plus marqué que le dossier survolé');
  [a, z] = await hov('#app .sb .sd.on'); t.ok(a.bg === z.bg, 'le dossier ouvert ne change pas');
  [a, z] = await hov('#app .tb .bk'); t.ok(z.tr === '0px -1px', 'Retour : se soulève', z.tr);
  t.ok(await ev(() => getComputedStyle(document.querySelector('#app .tb .bk>svg')).translate) === '-2px', 'Retour : la flèche glisse vers la gauche');
  [a, z] = await hov('#app .nxvb'); t.ok(a.bg !== z.bg, 'bouton d’affichage');
  // aucun clignotement : dès la première image où la souris est reconnue sur la ligne neuve, la couleur est là
  await hov('#app .item[data-id="f3"]>.main'); await p.waitForTimeout(200);
  t.ok(await ev(async () => { const c = () => getComputedStyle(document.querySelector('#app .item[data-id="f3"]')).backgroundColor, w = c(); render(); let k = 0; for (let i = 0; i < 14; i++) { await new Promise(r => requestAnimationFrame(r)); if (c() !== w) k++ } return k <= 1 }), 'un écran redessiné ne fait pas clignoter la ligne sous la souris');
  // un clic qui reconstruit l'écran : la ligne sous la souris est de nouveau teintée
  await hov('#app .item[data-id="f3"]>.main'); await ev(() => render()); await p.waitForTimeout(350);
  t.ok((await st('#app .item[data-id="f3"]')).bg !== f2.bg, 'après un rafraîchissement, la ligne sous la souris reste teintée');
  // sélection
  await go(() => { selm = true; render() }); await p.locator('#app .item[data-id="f3"]>.main').click(); await away();
  [a, z] = await hov('#app .item[data-id="f3"]>.main', '#app .item[data-id="f3"]'); t.ok(await ev(() => document.querySelector('#app .item[data-id="f3"]').classList.contains('sel')) && a.bg === z.bg, 'mode sélection : une ligne cochée garde sa couleur', JSON.stringify([a.bg, z.bg]));
  await go(() => A.cd('f1')); await go(() => { if (selm) { selm = false; render() } });

  // icônes, colonnes
  await go(() => { cfg.vw = 'grid'; render() }); [a, z] = await hov('#app .item.tile>.main', '#app .item.tile'); t.ok(z.tr === '0px -2px' && a.sh !== z.sh, 'vignette : se soulève', z.tr);
  await go(() => { cfg.vw = 'cols'; render() }); [a, z] = await hov('#app .cw:not(.on)'); t.ok(a.bg !== z.bg && await ev(() => getComputedStyle(document.querySelector('#app .cw:not(.on) .chv svg')).translate) === '3px', 'colonnes : fond et flèche');
  await go(() => { cfg.vw = 'list'; render() });

  // réglages
  await go(() => A.set()); [a, z] = await hov('#app button.nxsv'); t.ok(a.bg !== z.bg && await ev(() => getComputedStyle(document.querySelector('#app button.nxsv .nxsc svg')).translate) === '3px', 'ligne de réglage : fond et flèche');
  await away(); await p.locator('#app button.nxsw').first().hover(); await p.waitForTimeout(260); t.ok(await ev(() => getComputedStyle(document.querySelector('#app button.nxsw .swt')).outlineWidth) === '5px', 'interrupteur : halo');

  // feuilles
  await go(() => { A.set(); }); await go(() => A.cd('f1')); await go(() => A.nxr());
  [a, z] = await hov('#asd .seg button:not(.on)'); t.ok(a.bg !== z.bg, 'onglet non choisi'); [a, z] = await hov('#asd .seg button.on'); t.ok(a.bg === z.bg, 'onglet choisi : inchangé');
  await go(() => { AS = null; asRender(); A.nxa() }); [a, z] = await hov('#asd .asr'); t.ok(a.bg !== z.bg, 'menu « + »');
  await go(() => { AS = null; asRender(); A.col('f2') }); [a, z] = await hov('#asd .pc:not(.cur)'); t.ok(a.bg !== z.bg, 'couleur');
  await go(() => { AS = null; asRender() });

  // flashcard : ombre seule ; QCM : la proposition réagit, la question non ; après correction, plus rien
  await go(() => { deck = G('pA'); view = 'study'; q = [0, 1, 2]; tot = 3; known = 0; back = false; order = []; render() });
  [a, z] = await hov('#app .card'); t.ok(a.sh !== z.sh && z.tr === 'none' && a.bg === z.bg, 'flashcard : l’ombre change, le texte ne bouge pas');
  await go(() => { deck = G('z2'); view = 'study'; q = []; order = [0]; idx = 0; score = 0; wrong = []; sel = {}; val = false; render() });
  [a, z] = await hov('#app .nxog>.opt'); t.ok(a.bg !== z.bg && (await st('#app .qb')).tr === 'none', 'QCM : la proposition se teinte, la question ne bouge plus');
  await ev(() => { sel = { 0: true }; A.val() }); await p.waitForTimeout(700); [a, z] = await hov('#app .nxog>.opt:nth-child(4)'); t.ok(a.bg === z.bg, 'QCM corrigé : les propositions ne réagissent plus', JSON.stringify([a, z]));
  await go(() => { try { A.anx && A.anx() } catch (e) {} view = 'browse'; deck = null; order = []; A.cd('f1') });

  // calendrier « Régularité »
  await go(() => A.stats()); await go(() => { AS = { k: 'sx', w: 'reg' }; asRender() });
  const cal = () => ev(() => ({ t: document.querySelector('#asd .hmd').textContent, on: [...document.querySelectorAll('#asd .hm i.on')].map(e => e.dataset.v).join() }));
  const c0 = await cal(); await p.locator('#asd .hm i[data-v="' + (T - 1) + '"]').hover(); await p.waitForTimeout(80); const c1 = await cal();
  t.ok(/12/.test(c1.t) && c1.on === String(T - 1), 'calendrier : le jour survolé s’affiche sans cliquer', JSON.stringify([c0, c1]));
  await p.mouse.move(5, 5); await p.waitForTimeout(80); const c2 = await cal(); t.ok(c2.t === c0.t && c2.on === c0.on, 'calendrier : en sortant, le jour choisi revient', JSON.stringify([c0, c2]));
  await p.locator('#asd .hm i[data-v="' + (T - 8) + '"]').click(); await p.mouse.move(5, 5); await p.waitForTimeout(120); const c3 = await cal();
  t.ok(c3.on === String(T - 8) && /3/.test(c3.t), 'calendrier : un clic garde le jour', JSON.stringify(c3));
  await go(() => { AS = null; asRender(); A.stats() });
  t.ok(await ev(() => document.documentElement.scrollWidth <= innerWidth) && !d.errs.length, 'aucun débordement, aucune erreur', d.errs.join());

  // glisser-déposer : pas de survol pendant le geste
  await go(() => A.cd('f1')); await away(); const s3 = await p.locator('#app .item[data-id="z1"]>.main,#app .item[data-id="z2"]>.main').first().boundingBox(), r2 = await p.locator('#app .item[data-id="f2"]>.main').boundingBox();
  await p.mouse.move(s3.x + 60, s3.y + 15); await p.mouse.down(); await p.waitForTimeout(500); await p.mouse.move(r2.x + 200, r2.y + r2.height / 2, { steps: 8 }); await p.waitForTimeout(250);
  const dr = await ev(() => ({ g: !!document.querySelector('.ghost'), over: [...document.querySelectorAll('#app .item.over')].map(e => e.dataset.id).join(), mark: getComputedStyle(document.querySelector('#app .item[data-id="f2"]')).outlineWidth }));
  t.ok(dr.g && dr.over === 'f2' && dr.mark === '2px', 'glisser à la souris : le dossier visé garde sa marque habituelle', JSON.stringify(dr));
  await p.mouse.move(1270, 20, { steps: 4 }); await p.keyboard.press('Escape'); await p.mouse.up(); await p.waitForTimeout(500); await go(() => A.cd('f1'));

  // animations réduites : la couleur, sans mouvement
  await p.emulateMedia({ reducedMotion: 'reduce' }); [a, z] = await hov('#app .tb .bk'); t.ok(z.tr === 'none', 'animations réduites : Retour ne bouge pas');
  [a, z] = await hov('#app .item[data-id="f3"]>.main', '#app .item[data-id="f3"]'); t.ok(a.bg !== z.bg, 'animations réduites : la ligne se teinte quand même');
  await d.ctx.close();

  // iPad : trackpad puis doigt (data-desk = 0)
  const e = await mk(1180, 820), g = e.page; await g.evaluate(() => { document.documentElement.dataset.desk = '0'; A.cd('f1') }); await g.waitForTimeout(300);
  const op = () => g.evaluate(() => +getComputedStyle(document.querySelector('#app .item[data-id="f2"] .dots')).opacity), bg = () => g.evaluate(() => getComputedStyle(document.querySelector('#app .item[data-id="f3"]')).backgroundColor);
  const o0 = await op(), b0 = await bg(); await g.mouse.move(600, 700); await g.locator('#app .item[data-id="f3"]>.main').hover(); await g.waitForTimeout(300);
  t.ok(o0 >= .8 && await bg() !== b0 && await op() < .7, 'iPad au trackpad : même survol que sur Mac');
  await g.evaluate(() => document.querySelector('#app .nxs,#app h1').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', pointerId: 9 }))); await g.waitForTimeout(300);
  t.ok(await bg() === b0 && await op() >= .8, 'iPad : un toucher du doigt éteint tout, les trois points redeviennent nets');
  t.ok(!e.errs.length, 'iPad : aucune erreur', e.errs.join()); await e.ctx.close();
  return t;
}
module.exports = { run };
