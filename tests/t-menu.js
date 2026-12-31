// Menu ⋯ d'un élément (29/12/2026, maquette B) : ancré au bouton sur tous les appareils, trois raccourcis, toutes les commandes dans un seul menu,
// hauteur limitée avec défilement, sous-menu « Supprimer une partie » (toucher, souris, clavier), jamais hors de l'écran.
const H = require('./lib/h'), D = require('./lib/data');

async function run(b) {
  const t = H.suite('Menu ⋯ : un seul menu, raccourcis, défilement, sous-menu');
  const T = H.dayNow(), seed = D.mk(T), rev = { st: 2, s: 10, df: 5, l: T - 10, d: T, n: 3, m: 0, t: 1e12 };
  const fc = (id, name, u) => ({ id, p: 'f1', k: 'fc', name, u, items: [{ q: 'q' + id, a: 'b', ...rev }] }), qc = (id, name, u) => ({ id, p: 'f1', k: 'qcm', name, u, items: [{ q: 'Z' + id, o: [0, 1, 2, 3, 4].map(j => ({ t: 'p' + j, k: j < 2 })), e: 'x', ...rev }] });
  for (let i = 1; i < 10; i++) seed.nodes.push(fc('a' + i, 'Cours ' + i + ' · Flashcards', 5000 + i), qc('b' + i, 'Cours ' + i + ' · QCM', 5100 + i));
  seed.nodes.push(fc('solo', 'Paquet seul', 5300), { id: 'vide', p: 'f1', k: 'f', name: 'Dossier vide', u: 5301 });
  const mk = async (w, h, desk) => { const d = await H.device(b, { seed, cfg: { srs: true, nl: 5, vw: 'list' }, dev: 'dev1' }); d.page.setDefaultTimeout(5000); await d.page.setViewportSize({ width: w, height: h }); await d.page.evaluate(k => { document.documentElement.dataset.desk = k ? '1' : '0'; A.cd('f1') }, desk); await d.page.waitForTimeout(150); return d };
  const cmds = p => p.evaluate(() => [...document.querySelectorAll('#asd .mnp button')].map(e => e.dataset.a).join());
  const box = p => p.evaluate(() => { const g = s => { const e = document.querySelector('#asd ' + s); if (!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, h: r.height } }; return { m: g('.sh'), s: g('.mns'), w: innerWidth, h: innerHeight } });
  const inside = (r, o) => r && r.l >= 0 && r.t >= 0 && r.r <= o.w && r.b <= o.h;
  const tap = async (p, s) => { await p.locator(s).first().evaluate(e => { e.scrollIntoView({ block: e.closest('#asd') ? 'nearest' : 'center' }); const r = e.getBoundingClientRect(), o = { bubbles: true, cancelable: true, pointerType: 'touch', clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, detail: 1 }; const x = document.elementFromPoint(o.clientX, o.clientY); x.dispatchEvent(new PointerEvent('pointerdown', o)); x.dispatchEvent(new PointerEvent('pointerup', o)); x.dispatchEvent(new MouseEvent('click', o)) }); await p.waitForTimeout(330) };
  const op = async (p, id) => { await p.evaluate(() => document.querySelectorAll('.ts').forEach(e => e.remove())); /* le message « Annuler » peut recouvrir le dernier élément */ await tap(p, '#app [data-a="mn"][data-v="' + id + '"]') }, up = p => p.evaluate(() => !!document.getElementById('asd'));

  // 1) iPhone : cours (deux paquets), dossier, paquet seul, dossier vide
  const d = await mk(390, 844), p = d.page, ev = (f, a) => p.evaluate(f, a);
  const id = await ev(() => document.querySelector('#app [data-a="mn"][data-v="a1"]') ? 'a1' : 'b1'), n = id.slice(1);
  await op(p, id);
  t.ok(await cmds(p) === 'rvs,ren,mv,edit,edit,info,xpo,pin,dup,hide,kn,rz,mno,del', 'cours : toutes les commandes dans un seul menu', await cmds(p));
  t.ok(await ev(() => !/Plus d.options|Retour/.test(document.getElementById('asd').textContent) && !document.querySelector('#asd .shh,#asd .shg')), 'ni « Plus d’options », ni « Retour », ni titre');
  t.ok(await ev(() => document.querySelector('#asd .sh').getAttribute('aria-label') === 'Options de Cours 1' && /rgba\(0, 0, 0, 0\)/.test(getComputedStyle(document.querySelector('#asd .shb')).backgroundColor)), 'nom lu par VoiceOver, pas de voile');
  let o = await box(p);
  t.ok(o.m.h <= 410 && o.m.h > 340 && inside(o.m, o), 'hauteur limitée, dans l’écran', JSON.stringify(o.m));
  t.ok(await ev(() => { const m = document.querySelector('#asd .sh').getBoundingClientRect(); return [...document.querySelectorAll('#asd .asr')].some(e => { const r = e.getBoundingClientRect(); return r.top < m.bottom - 12 && r.bottom > m.bottom + 12 }) }), 'le menu s’arrête au milieu d’une ligne : on voit qu’il défile');
  t.ok(await ev(() => [...document.querySelectorAll('#asd .mnp button')].every(e => { const r = e.getBoundingClientRect(); return r.height >= 44 && r.width >= 44 })), 'toutes les cibles font au moins 44 px');
  await tap(p, '#asd .shb'); t.ok(!await up(p), 'toucher à côté ferme');
  // sous-menu
  await op(p, id); await tap(p, '#asd .mno'); o = await box(p);
  t.ok(o.s && inside(o.s, o) && await ev(() => document.querySelector('#asd .mno').getAttribute('aria-expanded') === 'true' && document.querySelector('#asd .shc').scrollTop > 50), 'sous-menu ouvert, dans l’écran, le défilement est gardé', JSON.stringify(o.s));
  await ev(() => { render(); render() }); t.ok(await ev(() => !!document.querySelector('#asd .mns')), 'un rafraîchissement ne le ferme pas');
  await tap(p, '#asd [data-a="rz"]'); t.ok(await ev(() => !!document.querySelector('#asd .mnp') && !document.querySelector('#asd .mns')), 'toucher le menu grisé ferme seulement le sous-menu, sans rien lancer');
  await tap(p, '#asd .mno'); await tap(p, '#asd .mns [data-a="del1"]');
  t.ok(await ev(n => !!G('a' + n).x && !G('b' + n).x && !document.getElementById('asd'), n), 'supprimer les flashcards seules : les QCM restent, tout est fermé');
  // commandes
  await op(p, 'solo'); t.ok(await cmds(p) === 'rvs,ren,mv,edit,info,xpo,pin,dup,hide,kn,rz,del', 'paquet seul : pas de sous-menu', await cmds(p));
  await tap(p, '#asd [data-a="ren"]'); t.ok(await ev(() => document.querySelector('#asd .shh b') && document.getElementById('nmn').value === 'Paquet seul' && !document.getElementById('asd').classList.contains('pop')), 'Renommer : la feuille normale prend la suite'); await ev(() => { AS = null; asRender() });
  await op(p, 'vide'); t.ok(await cmds(p) === 'ren,mv,col,xd,info,pin,hide,del', 'dossier vide : ni « Réviser » ni remise à zéro', await cmds(p)); await ev(() => { AS = null; asRender() });
  await op(p, 'a5'); if (!await up(p)) await op(p, 'b5'); await tap(p, '#asd [data-a="pin"]'); t.ok(await ev(() => !!(G('a5').pn || G('b5').pn)), 'Épingler, au milieu du menu');
  await ev(() => { cfg.so = 'manual'; saveCfg(); render() }); await op(p, 'solo'); t.ok(/mvu|mvd/.test(await cmds(p)), 'tri manuel : Monter ou Descendre', await cmds(p));
  t.ok(await ev(() => document.documentElement.scrollWidth <= innerWidth), 'aucun débordement');

  // 2) petits écrans et dernier élément de la liste
  for (const [w, h] of [[320, 568], [844, 390]]) { const e = await mk(w, h), q = e.page, v = await q.evaluate(() => [...document.querySelectorAll('#app [data-a="mn"]')].slice(-1)[0].dataset.v);
    await op(q, v); const a = await box(q); await q.evaluate(() => { AS = null; asRender() }); await op(q, id); await tap(q, '#asd .mno'); const c = await box(q);
    t.ok(inside(a.m, a) && inside(c.m, c) && inside(c.s, c), w + ' × ' + h + ' : menu et sous-menu dans l’écran', JSON.stringify([a, c])); t.ok(!e.errs.length, w + ' × ' + h + ' : aucune erreur', e.errs.join()); await e.ctx.close() }

  // 3) Mac : souris et clavier
  const m = await mk(1440, 900, 1), k = m.page, at = async s => { const r = await k.locator(s).first().boundingBox(); await k.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await k.waitForTimeout(260) };
  await k.locator('#app [data-a="mn"][data-v="' + id + '"]').click(); await k.waitForTimeout(300); await k.evaluate(() => { document.querySelector('#asd .shc').scrollTop = 999 });
  await at('#asd .mno'); const g = await box(k); t.ok(g.s && g.s.r <= g.m.l + 12 && inside(g.s, g), 'souris : le survol ouvre le sous-menu à gauche', JSON.stringify(g));
  await k.mouse.down(); await k.mouse.up(); await k.waitForTimeout(80); t.ok(await k.evaluate(() => !!document.querySelector('#asd .mns')), 'souris : cliquer sur la ligne ne le referme pas');
  await at('#asd [data-a="rz"]'); t.ok(await k.evaluate(() => !!document.querySelector('#asd .mnp') && !document.querySelector('#asd .mns')), 'souris : passer sur une autre ligne le ferme');
  await k.evaluate(() => { AS = null; asRender() }); await k.mouse.move(5, 5);
  await k.locator('#app [data-a="mn"][data-v="' + id + '"]').focus(); await k.keyboard.press('Enter'); await k.waitForTimeout(150);
  t.ok(await k.evaluate(() => document.activeElement.dataset.a === 'rvs'), 'clavier : le focus entre dans le menu', await k.evaluate(() => document.activeElement.outerHTML.slice(0, 80)));
  await k.locator('#asd .mno').focus(); await k.keyboard.press('Enter'); await k.waitForTimeout(150);
  t.ok(await k.evaluate(() => !!document.activeElement.closest('.mns')), 'clavier : Entrée ouvre le sous-menu et y place le focus'); await k.keyboard.press('Tab'); await k.keyboard.press('Tab');
  t.ok(await k.evaluate(() => !!document.activeElement.closest('.mns')), 'clavier : Tab reste dans le sous-menu');
  await k.keyboard.press('Escape'); await k.waitForTimeout(80); t.ok(await k.evaluate(() => document.activeElement.dataset.a === 'mno' && !document.querySelector('#asd .mns')), 'clavier : Échap ferme le sous-menu et revient à sa ligne');
  await k.keyboard.press('Escape'); await k.waitForTimeout(150); t.ok(await k.evaluate(i => !document.getElementById('asd') && document.activeElement.dataset.v === i, id), 'clavier : Échap ferme le menu et revient aux trois points');
  t.ok(!d.errs.length && !m.errs.length, 'aucune erreur', d.errs.concat(m.errs).join()); await d.ctx.close(); await m.ctx.close();
  return t;
}
module.exports = { run };
if (require.main === module) require('./run').main([__filename]);
