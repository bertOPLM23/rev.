// Mouvement (24/12/2026, demande d'Idriss) : feuilles et menus qui sortent du bouton et y retournent, choix qui glisse, listes, résultats, compteur du jour.
// Rien au clavier, rien en passant d'une carte à l'autre, fondus seulement avec « réduire les animations », et rien ne reste dans la page.
const H = require('./lib/h'), D = require('./lib/data');

async function run(b) {
  const t = H.suite('Mouvement : feuilles, menus, choix, listes, résultats');
  const T = H.dayNow(), seed = D.mk(T), rev = { st: 2, s: 10, df: 5, l: T - 10, d: T, n: 3, m: 0, t: 1e12 };
  seed.nodes.push({ id: 'mf', p: 'f1', k: 'fc', name: 'Cartes M', u: 5000, items: [1, 2, 3, 4].map(i => ({ q: 'q' + i, a: 'r' + i, ...rev })) },
    { id: 'mq', p: 'f1', k: 'qcm', name: 'QCM M', u: 5001, items: [0].map(i => ({ q: 'Z' + i, o: [0, 1, 2, 3, 4].map(j => ({ t: 'p' + j, k: j < 2 })), e: 'x', ...rev })) });
  const d = await H.device(b, { seed, cfg: { srs: true, nl: 5 }, dev: 'dev1' }), p = d.page;
  await p.setViewportSize({ width: 1194, height: 834 });
  const ev = (f, a) => p.evaluate(f, a), wait = n => p.waitForTimeout(n);
  await ev(() => { window.__m = []; const o = Element.prototype.animate; Element.prototype.animate = function (k, q) { window.__m.push({ c: String(this.className.baseVal === undefined ? this.className : this.className.baseVal), d: q.duration, p: q.pseudoElement || '' }); return o.apply(this, arguments) } });
  const log = () => ev(() => window.__m.splice(0));
  const left = () => ev(() => document.querySelectorAll('.asdx,.shdx,.pvmx,.bbdx,.ghostx,.moG,.moH,.moT').length);
  const norm = s => ev(s => { const e = document.querySelector(s), c = getComputedStyle(e); return ['none', '1'].includes(c.scale) && c.opacity === '1' }, s);

  // 1) feuille
  await ev(() => A.cd(0)); await wait(350); await log();
  await p.locator('#app .nxrv').click(); await wait(30); let a = await log();
  t.ok(a.filter(x => /(^| )sh( |$)/.test(x.c)).length === 1, 'toucher « Réviser » : la feuille grandit, une seule fois', JSON.stringify(a));
  await wait(450); t.ok(await norm('#asd .sh'), 'feuille ouverte : taille et opacité normales');
  await p.locator('#asd .shx').click();
  t.ok(await ev(() => !document.getElementById('asd') && AS === null), 'fermer : la feuille est fermée tout de suite pour l\'app');
  t.ok(await ev(() => { const e = document.querySelector('.asdx'); return !e || (e.hasAttribute('inert') && !e.querySelector('[data-a]')) }), 'pendant qu\'elle s\'efface : inerte, sans action');
  await p.locator('#app .nxrv').click(); await wait(500);
  t.ok(await ev(() => !!document.querySelector('#asd .sh')) && await left() === 0 && await norm('#asd .sh'), 'rouverte aussitôt : une seule feuille, rien d\'autre ne reste', String(await left()));
  await log(); await p.keyboard.press('Escape'); await wait(20); a = await log();
  t.ok(!a.length && await left() === 0 && await ev(() => !document.getElementById('asd')), 'Échap : fermeture immédiate, sans animation', JSON.stringify(a));

  // 2) menu ⋯
  await p.locator('#app .nxhd [data-v="more"]').click(); await wait(30); a = await log();
  t.ok(a.some(x => /pvm/.test(x.c)), 'menu ⋯ : grandit depuis le bouton', JSON.stringify(a));
  for (let i = 0; i < 5; i++) { await ev(() => A.pv('more')); await wait(25) }
  await wait(300); t.ok(await ev(() => document.querySelectorAll('.pvm,.pvmx').length) <= 1, 'menu ouvert et fermé très vite : jamais en double');
  await ev(() => { if (PV) A.pv(PV) }); await wait(250); await log();

  // relecture du 24/12/2026 : menu redessiné par une synchronisation, titre pendant la fermeture, action dans une feuille
  await ev(() => A.cd(0)); await wait(200); await p.locator('#app .nxhd [data-v="more"]').click(); await wait(260); await ev(() => render()); await log();
  await p.locator('#app .nxhd [data-v="more"]').click({ force: true }); await wait(20); a = await log();
  t.ok(a.some(x => /pvm/.test(x.c)), 'menu redessiné pendant qu\'il est ouvert : il retourne quand même au bouton', JSON.stringify(a)); await wait(250);
  await p.locator('#app .nxrv').click(); await wait(450); const tx = s => ev(s => { const m = document.querySelector(s).querySelector('.sh'), h = m.querySelector('.shh b'); return Math.round(h.offsetLeft) }, s), x0 = await tx('#asd');
  await ev(() => document.querySelector('#asd .shx').click()); t.ok(await ev(() => !!document.querySelector('.asdx')) && Math.abs(await tx('.asdx') - x0) <= 1, 'pendant la fermeture, le titre ne saute pas', String(x0)); await wait(300);
  await ev(() => { AS = { k: 'nxp', w: 'bk' }; asRender() }); await wait(400);
  t.ok(await ev(() => { const e = document.getElementById('asd'), b = e.querySelector('[data-a="recs"],[data-a="nxh"],[data-a="bkx"],.shc button[data-a]'); if (!b) return false; const k = b.dataset.a, o = A[k]; A[k] = () => render(); b.click(); A[k] = o; return document.getElementById('asd') === e && !document.querySelector('.asdx') }), 'une action dans une feuille ne la ferme pas pour la rouvrir');
  await ev(() => { AS = null; asRender() }); await wait(250); await log();

  // 3) choix qui glisse
  await p.locator('#app .sb button[data-v="f1"]').click(); await wait(60); a = await log();
  t.ok(a.length === 1 && a[0].p === '::after', 'colonne de gauche : seule la pastille glisse, la liste ouverte ne bouge pas', JSON.stringify(a));
  await ev(() => A.cd(0)); await wait(200); await ev(() => { cfg.snd = true; A.nxv('snd') }); await wait(500); await log(); await p.locator('#asd .seg button:not([disabled]):not(.on)').first().click(); await wait(60); a = await log();
  t.ok(a.some(x => x.p === '::after'), 'volume des sons : la pastille glisse', JSON.stringify(a));

  // 4) listes
  await ev(() => { cfg.snd = false; AS = null; asRender(); A.cd(0) }); await wait(400); await log();
  await ev(() => { S.nodes.push({ id: 'zz1', p: 0, k: 'f', name: 'Zoologie', u: hlc() }); render() }); a = await log();
  t.ok(a.length >= 1, 'dossier ajouté : la liste s\'agrandit en glissant', JSON.stringify(a)); await wait(400);
  await ev(() => { killIds(['zz1']); render() }); a = await log(); const gh = await ev(() => document.querySelectorAll('.moG').length);
  t.ok(a.length >= 2 && gh === 1, 'dossier supprimé : la ligne s\'efface, les autres remontent', JSON.stringify(a)); await wait(400);
  t.ok(await left() === 0 && await ev(() => ![...document.querySelectorAll('#lst [data-id]')].some(e => e.dataset.id === 'zz1')), 'puis plus rien ne reste de la ligne');
  await ev(() => render()); a = await log(); t.ok(!a.length, 'un simple rafraîchissement n\'anime rien', JSON.stringify(a));

  // 5) révision : rien d'une carte à l'autre, correction brève, écran de fin
  await ev(() => A.go('mf')); await wait(100); await log();
  for (let i = 0; i < 2; i++) { await ev(() => { A.flip(); A.rate(2) }); await wait(40) }
  a = await log(); t.ok(!a.length, 'carte suivante : aucune nouvelle animation', JSON.stringify(a));
  for (let i = 0; i < 2; i++) { await ev(() => { A.flip(); A.rate(2) }); await wait(40) }
  await wait(50); a = await log();
  t.ok(await ev(() => !!document.querySelector('#app .done .rqres .k')) && a.some(x => x.c === 'v'), 'fin de séance : anneau et coche', JSON.stringify(a));
  await ev(() => A.go('mq')); await wait(100); await log(); await ev(() => { A.opt(0); A.val() }); a = await log();
  t.ok(a.length >= 2 && a.every(x => x.d <= 340), 'correction d\'un QCM : brève (0,34 s au plus)', JSON.stringify(a));
  t.ok(await ev(() => { idx = 1; render(); const e = document.querySelector('#app .done .vh'); return !!e && /^\d+ % de questions justes$/.test(e.textContent) && !e.closest('[aria-hidden]') }), 'score : le pourcentage est lu par VoiceOver');
  await wait(100); await ev(() => A.go('mq')); await wait(100); await p.keyboard.press('a'); await log(); await p.keyboard.press('Enter'); await wait(20); a = await log();
  t.ok(await ev(() => !!val) && !a.length, 'correction au clavier : immédiate', JSON.stringify(a));

  // 6) « réduire les animations » : aucun déplacement
  await p.emulateMedia({ reducedMotion: 'reduce' }); await ev(() => A.cd(0)); await wait(200); await log();
  await p.locator('#app .nxrv').click(); await wait(250); await p.locator('#asd .shx').click(); await ev(() => { S.nodes.push({ id: 'zz2', p: 0, k: 'f', name: 'Zut', u: hlc() }); render() }); a = await log();
  t.ok(!a.length && await left() === 0, '« réduire les animations » : aucun déplacement', JSON.stringify(a));
  t.ok(!d.errs.length, 'aucune erreur JavaScript', d.errs.join(' | '));
  return t;
}
module.exports = { run };
