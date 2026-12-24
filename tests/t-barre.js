// 24/12/2026 : recherche en icône dans la barre du haut ; affichage, tri et sélection en face du premier titre de la liste.
const H = require('./lib/h'), D = require('./lib/data');

async function run(b) {
  const t = H.suite('Barre du haut : recherche en icône ; affichage en face du titre'), T = H.dayNow(), seed = D.mk(T), r = q => ({ q, a: 'r', st: 2, s: 9, df: 5, l: T - 9, d: T - 1, n: 4, m: 0, t: 1e12 });
  seed.nodes.push({ id: 'Y', p: 0, k: 'f', name: 'Semestre 2', u: 5 }, { id: 'Y2', p: 'Y', k: 'f', name: 'Biologie', u: 5 }, { id: 'y1', p: 'Y', k: 'fc', name: 'Bio', u: 5, items: [r('B1'), r('B2')] }, { id: 'P', p: 0, k: 'f', name: 'Que des paquets', u: 5 }, { id: 'p1', p: 'P', k: 'fc', name: 'Chimie', u: 5, items: [r('C1')] }, { id: 'V', p: 0, k: 'f', name: 'Vide', u: 5 });
  const d = await H.device(b, { seed, cfg: { srs: true, nl: 20, vw: 'list', ipad: true, sb: false }, dev: 'd' }), p = d.page, ev = f => p.evaluate(f), wait = ms => p.waitForTimeout(ms);
  await p.setViewportSize({ width: 390, height: 844 }); await ev(() => A.cd(0)); await wait(200);
  const box = s => ev(new Function(`const e=document.querySelector(${JSON.stringify(s)});if(!e)return null;const r=e.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}`));

  t.ok(await ev(() => !document.querySelector('#app .nxq,#app #sq')), 'accueil : plus de champ de recherche');
  t.ok(await ev(() => [...document.querySelectorAll('#app .tb .nxtg>button')].map(e => e.dataset.a).filter(a => a != 'syd').join() === 'nxq,stats,set'), 'barre du haut : recherche, statistiques, réglages ; plus d\'affichage');
  t.ok(await ev(() => document.querySelector('#app .nxvb').closest('.nxhd').querySelector('h2').textContent) === 'Dossiers', 'affichage en face du mot « Dossiers »');
  let v = await box('#app .nxvb'), h = await box('#app .nxhd h2'), dt = await box('#app #lst .item .dots');
  t.ok(Math.abs(v.y - h.y) <= 1 && v.x > 330, 'même hauteur que le titre, à droite', JSON.stringify([v, h]));
  t.ok(Math.abs(v.x - dt.x) <= 1.5, 'aligné sur les « ⋯ » des lignes', JSON.stringify([v.x, dt.x]));
  t.ok(v.w >= 44 && v.h >= 44, 'zone tactile de 44 px');

  await p.locator('#app .nxvb').click(); await wait(350);
  t.ok(await ev(() => { const m = document.querySelector('.pvm'), r = m.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && [...m.querySelectorAll('.pvr')].every(x => { const q = x.getBoundingClientRect(); return m.contains(document.elementFromPoint(q.left + 40, q.top + q.height / 2)) }) }), 'menu entier à l\'écran, devant la liste');
  await p.locator('.pvm [data-a="vw"][data-v="grid"]').click(); await wait(300);
  t.ok(await ev(() => vmode() === 'grid' && !!document.querySelector('#app .tiles') && document.querySelectorAll('#app .nxvb').length === 1), 'passer en icônes');
  await ev(() => { if (PV) A.pv(PV); A.vw('list'); if (PV) A.pv(PV) }); await wait(250);

  await ev(() => A.ft('qcm')); await wait(200); await ev(() => { if (PV) A.pv(PV); A.cd('Y'); A.ft('qcm'); if (PV) A.pv(PV) }); await wait(200);
  t.ok(await ev(() => !document.querySelector('#app .item') && !!document.querySelector('#app .nxhd .nxvb .dot')), 'filtre sans résultat : le bouton reste, avec son point');
  await ev(() => { A.ft('all'); if (PV) A.pv(PV); A.cd('Y') }); await wait(200);
  t.ok(await ev(() => document.querySelectorAll('#app .nxvb').length === 1 && document.querySelectorAll('#app #lst .nxs').length === 2), 'dossier avec sous-dossiers et paquets : un seul bouton');
  await ev(() => A.cd('P')); await wait(200);
  t.ok(await ev(() => /Paquets|Cours/.test(document.querySelector('#app .nxhd h2').textContent) && !!document.querySelector('#app .nxvb')), 'dossier sans sous-dossier : en face de « Paquets »');
  await ev(() => A.cd('V')); await wait(200);
  t.ok(await ev(() => !document.querySelector('#app .nxvb') && !!document.querySelector('#app .empty')), 'dossier vide : pas de bouton inutile');

  await ev(() => A.cd(0)); await wait(200); await p.locator('#app .nxvb').click(); await wait(250); await p.locator('.pvm [data-v="sel"]').click(); await wait(250);
  t.ok(await ev(() => selm && !document.querySelector('#app .nxvb') && !document.querySelector('.pvm')), 'Sélectionner : le bouton s\'efface');
  await ev(() => { A.sel(); A.cd('Y') }); await wait(200);
  await p.locator('#app [data-a="nxq"]').click(); await wait(200);
  t.ok(await ev(() => view === 'search' && document.activeElement.id === 'sq'), 'recherche depuis un dossier : champ prêt à écrire');
  await p.keyboard.type('Chimie'); await wait(250); t.ok(await ev(() => /Chimie/.test(document.getElementById('sres').textContent)), 'la recherche porte sur tous les dossiers');
  await p.locator('#app .nxsqa').click(); await wait(250); t.ok(await ev(() => view === 'browse' && cur === 'Y'), '« Annuler » revient au dossier');

  await p.setViewportSize({ width: 1180, height: 820 }); await ev(() => { A.vw('cols'); if (PV) A.pv(PV); A.cd(0) }); await wait(300);
  t.ok(await ev(() => !!document.querySelector('#app .cols') && document.querySelectorAll('#app .nxvb').length === 1), 'Colonnes : le bouton reste, pour pouvoir en sortir');
  await ev(() => A.vw('list')); await ev(() => { if (PV) A.pv(PV) });
  await p.setViewportSize({ width: 1180, height: 420 }); await ev(() => { const e = document.createElement('style'); e.textContent = '#app .nxhd{margin-top:150px!important}'; document.head.append(e); render() }); await wait(200);
  await p.locator('#app .nxvb').click(); await wait(350);
  t.ok(await ev(() => { const m = document.querySelector('.pvm').getBoundingClientRect(), b = document.querySelector('.nxvb').getBoundingClientRect(); return m.bottom <= b.top + 1 && m.top >= 0 }), 'bouton bas dans l\'écran : le menu s\'ouvre au-dessus');
  // 24/12/2026 (vidéo d'Idriss) : colonne de gauche ouverte = au bord de l'écran, pas au bord d'une page centrée
  for (const [w, h, k, nom] of [[1180, 820, '0', 'iPad 1180'], [1366, 1024, '0', 'iPad 1366'], [1440, 900, '1', 'Mac 1440'], [1920, 1080, '1', 'Mac 1920']]) {
    await p.setViewportSize({ width: w, height: h });
    const m = await p.evaluate(k => { document.documentElement.dataset.desk = k; const x = s => { const r = document.querySelector(s).getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(r.width)] }; if (cfg.sb) A.sbt(); const sb = x('#app .sb'), ct = x('#ct'); A.sbt(); const f = x('#ct'); return { sb, ct, f, ov: document.documentElement.scrollWidth - innerWidth } }, k);
    t.ok(m.sb[0] <= 28 && m.ct[0] - m.sb[1] <= 28 && m.ct[2] <= m.f[2] && m.ov <= 0, nom + ' : colonne de gauche contre le bord, contenu pas plus large que colonne fermée', JSON.stringify(m));
    t.ok(Math.abs(m.f[0] - (w - m.f[1])) <= 1, nom + ' : colonne fermée, page centrée comme avant', JSON.stringify(m.f));
  }
  t.ok(!d.errs.length, 'aucune erreur', String(d.errs)); await d.ctx.close();
  return t;
}
module.exports = { run };
if (require.main === module) require('./run').main([__filename]);
