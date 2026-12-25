// Second audit (23/12/2026, cohérence visuelle) : nommer, couleur et déplacer en feuille, croix à gauche, confirmations à deux boutons,
// texte tapé conservé pendant une synchronisation, « Nouveau cours » sur grand écran, apparence unique des boutons, contours, sélection et police.
const H = require('./lib/h'), D = require('./lib/data');

async function run(b) {
  const t = H.suite('Cohérence : feuilles, boutons, contours, sélection, police');
  const T = H.dayNow(), seed = D.mk(T), rev = { st: 2, s: 10, df: 5, l: T - 10, d: T, n: 3, m: 0, t: 1e12 };
  seed.nodes.push({ id: 'z1', p: 'f1', k: 'fc', name: 'Cours 1 · Flashcards', u: 5000, items: [{ q: 'a', a: 'b', ...rev }] },
    { id: 'z2', p: 'f1', k: 'qcm', name: 'Cours 1 · QCM', u: 5001, items: [0, 1].map(i => ({ q: 'Z' + i, o: [0, 1, 2, 3, 4].map(j => ({ t: 'p' + j, k: j < 2 })), e: 'x', ...rev })) });
  for (let i = 0; i < 24; i++) seed.nodes.push({ id: 'g' + i, p: 'f3', k: 'f', name: 'Sous-dossier ' + String(i).padStart(2, '0'), u: 10 + i });
  const d = await H.device(b, { seed, cfg: { srs: true, nl: 5 }, dev: 'dev1' }), p = d.page;
  await p.setViewportSize({ width: 390, height: 844 });
  const click = async s => { await p.locator(s).first().click(); await p.waitForTimeout(420) };
  const ev = (f, a) => p.evaluate(f, a), sheet = () => ev(() => { const e = document.querySelector('#asd .shh b'); return e ? e.textContent : null });

  // 1) nouveau dossier
  await ev(() => A.cd(0)); await click('#app .nxad'); await click('#asd [data-a="nf"]');
  t.ok(await sheet() === 'Nouveau dossier' && await ev(() => view === 'browse' && document.activeElement.id === 'nmn'), 'nouveau dossier : une feuille, curseur dans le champ, la liste reste derrière');
  t.ok(await ev(() => { const s = document.querySelector('#asd .sh').getBoundingClientRect(), x = document.querySelector('#asd .shx').getBoundingClientRect(); return x.left - s.left < 24 && x.width >= 44 && x.height >= 44 && document.querySelector('#asd .shx').getAttribute('aria-label') === 'Fermer' }), 'croix à gauche, 44 px, lue « Fermer »');
  await p.keyboard.type('Biophys'); await ev(() => { render(); render() }); await p.keyboard.type('ique');
  t.ok(await ev(() => document.getElementById('nmn').value === 'Biophysique' && document.activeElement.id === 'nmn'), 'un rafraîchissement pendant la saisie ne perd ni le texte ni le curseur', await ev(() => (document.getElementById('nmn') || {}).value));
  await click('#asd [data-a="ok"]');
  t.ok(await ev(() => !document.getElementById('asd') && kids(0).filter(n => n.name === 'Biophysique' && n.k === 'f').length === 1), '« Créer » : dossier créé, feuille fermée');
  await ev(() => A.nf()); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
  t.ok(/Donne un nom/.test(await ev(() => document.querySelector('#asd').textContent)), 'nom vide : message dans la feuille');
  await p.fill('#nmn', 'biophysique'); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  t.ok(await sheet() === 'Ce nom existe déjà' && await ev(() => document.querySelectorAll('#asd button').length === 2 && !document.querySelector('#asd .shx')), 'nom déjà pris : confirmation à deux boutons, sans « Fermer » en double', await sheet());
  await click('#asd .cfb [data-a="asc"]');
  t.ok(await sheet() === 'Nouveau dossier' && await ev(() => document.getElementById('nmn').value === 'biophysique'), '« Changer le nom » revient au nom tapé');
  await click('#asd [data-a="ok"]'); await click('#asd [data-a="ascf"]');
  t.ok(await ev(() => !document.getElementById('asd') && kids(0).filter(n => /^biophysique$/i.test(n.name)).length === 2), '« Créer quand même » crée et ferme tout');

  // 2) renommer un cours (deux paquets)
  await ev(() => { A.cd('f1'); A.ren('z2') }); await p.waitForTimeout(150);
  t.ok(await ev(() => document.getElementById('nmn').value === 'Cours 1'), 'renommer un cours : le nom sans « · QCM »', await ev(() => document.getElementById('nmn').value));
  await p.fill('#nmn', 'Glucides'); await click('#asd [data-a="ok"]');
  t.ok(await ev(() => G('z1').name === 'Glucides · Flashcards' && G('z2').name === 'Glucides · QCM' && !document.getElementById('asd')), 'les deux paquets sont renommés ensemble');

  // 3) couleur
  await ev(() => { A.cd(0); A.col('f1') }); await p.waitForTimeout(150);
  t.ok(await sheet() === 'Couleur du dossier' && await ev(() => document.querySelectorAll('#asd .pc').length === PAL.length + 1), 'couleur : palette et « Autre… » dans une feuille');
  await click('#asd .pc[data-v="#4a86e0"]');
  t.ok(await ev(() => G('f1').c === '#4a86e0' && !document.getElementById('asd')), 'une couleur touchée est appliquée');
  await ev(() => A.col('f1')); await p.focus('#colx');
  t.ok(await ev(() => { const a = document.getElementById('colx'); render(); return a === document.getElementById('colx') }), 'sélecteur libre ouvert : un rafraîchissement ne détruit pas le champ');
  await ev(() => { const c = document.getElementById('colx'); c.value = '#123456'; c.dispatchEvent(new Event('change', { bubbles: true })) }); await p.waitForTimeout(150);
  t.ok(await ev(() => G('f1').c === '#123456' && !document.getElementById('asd')), 'couleur libre appliquée');

  // 4) déplacer
  await ev(() => A.mv('z1')); await p.waitForTimeout(150);
  t.ok(/Déplacer « Glucides »/.test(await sheet()) && await ev(() => document.querySelector('#asd .shf .b.ok').disabled), 'déplacer : titre du cours, bouton inactif sans destination', await sheet());
  await ev(() => { document.querySelector('#asd .shc').scrollTop = 500 }); await p.waitForTimeout(60);
  const y0 = await ev(() => document.querySelector('#asd .shc').scrollTop); await ev(() => document.querySelector('#asd .nxmvr[data-v="g12"]').click()); await p.waitForTimeout(100);
  t.ok(y0 > 200 && await ev(y => Math.abs(document.querySelector('#asd .shc').scrollTop - y) < 3, y0), 'choisir une destination garde la position dans la liste');
  await click('#asd [data-a="nfd"]'); await p.fill('#nfn', 'Rangement'); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  t.ok(/Déplacer/.test(await sheet()) && await ev(() => G(ed.to).name === 'Rangement' && G(ed.to).p === 'g12' && !document.querySelector('#asd .shf .b.ok').disabled), '« Nouveau dossier » revient à Déplacer, dossier déjà choisi', await sheet());
  await click('#asd [data-a="nfd"]'); await click('#asd .shx');
  t.ok(/Déplacer/.test(await sheet()), 'fermer « Nouveau dossier » revient à Déplacer', await sheet());
  await click('#asd .shf .b.ok');
  t.ok(await ev(() => { const r = S.nodes.find(n => n.name === 'Rangement'); return G('z1').p === r.id && G('z2').p === r.id && !document.getElementById('asd') }), 'le cours entier est déplacé');
  await ev(() => { A.cd(0); A.col('f1') }); await p.keyboard.press('Escape'); await p.waitForTimeout(80);
  t.ok(await ev(() => !document.getElementById('asd') && view === 'browse'), 'Échap ferme la feuille');

  // 5) apparence : un contour, un bouton secondaire, une police, une couleur de sélection
  const cs = (s, k) => ev(([s, k]) => { const e = [...document.querySelectorAll(s)].find(x => x.getBoundingClientRect().width > 0); if (!e) return null; const c = getComputedStyle(e); return k.map(x => c[x]).join('|') }, [s, k]);
  const line = ['borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor', 'borderTopWidth'], one = v => { const a = (v || '').split('|'); return a.length === 5 && a[4] === '1px' && new Set(a.slice(0, 4)).size === 1 ? a[0] : null };
  const borders = [];
  for (const [f, s] of [[() => A.cd(0), '#app .nxg'], [() => A.set(), '#app .nxsg'], [() => A.stats(), '#app .sxc'], [() => A.go('z2'), '#app .nxqq'], [() => 0, '#app .nxog']]) { await ev(f); await p.waitForTimeout(150); borders.push(one(await cs(s, line))) }
  t.ok(borders.every(x => x && x === borders[0]), 'le même contour complet sur l\'accueil, les Réglages, les Statistiques et les QCM', borders.join(' '));
  const fq = await cs('#app .qb .q', ['fontFamily', 'fontWeight']); await ev(() => { A.cd(0); A.go('z1') }); await p.waitForTimeout(150);
  t.ok(fq === await cs('#app .card .q', ['fontFamily', 'fontWeight']) && !/Georgia/.test(fq), 'même police pour la question d\'un QCM et d\'une flashcard', fq + ' / ' + await cs('#app .card .q', ['fontFamily', 'fontWeight']));
  const bt = []; const B = async (f, s) => { await p.mouse.move(2, 2); await ev(f); await p.waitForTimeout(600); bt.push(await cs(s, ['borderTopColor', 'borderBottomColor', 'borderTopLeftRadius', 'backgroundColor', 'boxShadow', 'fontWeight'])); await ev(() => { AS = null; asRender() }) };
  await B(() => { A.cd(0); A.mv('f1') }, '#asd .shf .b:not(.ok)'); await B(() => { AS = { k: 'nxp', w: 'sync' }; asRender() }, '#asd .nxpb .b:not(.ok)'); await B(() => { AS = { k: 'nxp', w: 'bk' }; asRender() }, '#asd .menu button'); await B(() => { A.go('z1'); q = []; render() }, '#app .done .b:not(.ok)');
  t.ok(bt.every(x => x && x === bt[0]), 'un seul dessin de bouton secondaire (déplacer, synchronisation, sauvegarde, fin de séance)', bt.join('\n'));

  // 6) grand écran : Nouveau cours, sélection, largeur des boutons, Statistiques
  await p.setViewportSize({ width: 1220, height: 760 }); await ev(() => { cfg.ipad = true; document.documentElement.dataset.ipad = '1'; A.cd('f1'); A.imp() }); await p.waitForTimeout(200);
  t.ok(await ev(() => document.querySelectorAll('#app .b.ok').length === 1 && !!document.querySelector('#app .imp1 .b.ok[data-a="cp"]') && !document.querySelector('#imd').children.length), 'nouveau cours sur grand écran : « Copier la consigne » dans le cadre de l\'étape 1');
  await ev(() => { impCp = true; render() });
  t.ok(await ev(() => document.querySelectorAll('#app .b.ok').length === 1 && !!document.querySelector('#im2 .b.ok[data-a="pst"]')), 'consigne copiée : « Coller la réponse » devient le bouton principal, sous son champ');
  await p.fill('#tx', 'Quel organe pompe le sang ? ; Le cœur'); await p.waitForTimeout(100);
  t.ok(await ev(() => document.getElementById('im2').hidden && document.querySelector('#imd .b.ok').textContent === 'Créer le cours' && !document.querySelector('#imd .b.ok').disabled), 'réponse collée : « Créer le cours » en bas');
  await ev(() => A.imw('mn')); t.ok(await ev(() => document.querySelector('#app h1').textContent === 'Nouveau cours'), 'le titre ne change pas en passant sur « À la main »');
  await p.setViewportSize({ width: 390, height: 844 }); await ev(() => { A.imw('ia'); imp2.tx = ''; render() }); await p.waitForTimeout(150);
  t.ok(await ev(() => !document.getElementById('im2') && document.querySelectorAll('#imd .b.ok').length === 1), 'sur téléphone, un seul bouton en bas');
  await p.setViewportSize({ width: 1220, height: 760 }); await ev(() => { cfg.vw = 'cols'; A.cd('f1') }); await p.waitForTimeout(200);
  /* 24/12/2026 : la pastille de la colonne est un ::after, pour pouvoir glisser d'un dossier à l'autre */ const s1 = await ev(() => getComputedStyle(document.querySelector('#app .sb .sd.on'), '::after').backgroundColor), s2 = await cs('#cols .cw.on', ['backgroundColor']); await ev(() => { cfg.vw = 'list'; A.cd(0); A.sel(); A.pick('f1') }); await p.waitForTimeout(200);
  const s3 = await cs('#app .item.sel', ['backgroundColor']);
  t.ok(s1 && s1 === s2 && s1 === s3, 'même couleur de sélection : colonne de gauche, colonnes, liste', [s1, s2, s3].join(' '));
  await ev(() => { A.cd(0); A.go('z1'); q = []; render() }); await p.waitForTimeout(150);
  t.ok(await ev(() => [...document.querySelectorAll('#app .done .b')].every(e => e.getBoundingClientRect().width <= 560)), 'fin de séance : boutons de 560 px au plus');
  await ev(() => { const L = LG(); L.r = { [day() - 1]: [40, 32] }; L.h[day() - 1] = 40; A.stats() }); await p.waitForTimeout(200);
  t.ok(await ev(() => { const a = [...document.querySelectorAll('#app .sx7,#app .sx5')].map(e => Math.round(e.getBoundingClientRect().bottom)); return a.length === 2 && a[0] === a[1] && document.querySelector('#app .tg[data-a="stats"]').classList.contains('on') }), 'Statistiques : deux panneaux de même hauteur, icône marquée');
  t.ok(!d.errs.length, 'aucune erreur JavaScript', d.errs.join(' | '));
  return t;
}
module.exports = { run };
