// Refonte de l'interface (23/12/2026, 48 constats de l'audit et 4 demandes d'Idriss) : compteurs qui s'additionnent, cours sur une ligne, feuille Réviser,
// arrêt du passage automatique au toucher, import en un écran (consigne, NOTE, destination, à la main), Déplacer en deux temps, thème seulement dans les Réglages.
const H = require('./lib/h'), D = require('./lib/data');

async function run(b) {
  const t = H.suite('Interface : compteurs, cours regroupés, Réviser, passage automatique, import, Déplacer');
  const seed = D.mk(H.dayNow());
  const T = H.dayNow(), rev = { st: 2, s: 10, df: 5, l: T - 10, d: T, n: 3, m: 0, t: 1e12 };
  seed.nodes.push({ id: 'z1', p: 'f1', k: 'fc', name: 'Cours 1 · Flashcards', u: 5000, items: [{ q: 'a', a: 'b', ...rev }, { q: 'c', a: 'd', ...rev }] },
    { id: 'z2', p: 'f1', k: 'qcm', name: 'Cours 1 · QCM', u: 5001, items: [0, 1, 2].map(i => ({ q: 'Z' + i, o: [0, 1, 2, 3, 4].map(j => ({ t: 'p' + j, k: j < 2 })), e: 'x', ...rev })) });
  const d = await H.device(b, { seed, cfg: { srs: true, nl: 5, an: true }, dev: 'dev1' }), p = d.page;
  await p.setViewportSize({ width: 390, height: 844 });
  const click = async s => { await p.locator(s).first().click(); await p.waitForTimeout(450) };
  const txt = s => p.evaluate(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null }, s);
  const cnt = s => p.evaluate(s => document.querySelectorAll(s).length, s);

  // 1) compteurs
  const sums = () => p.evaluate(() => ({ s: [...document.querySelectorAll('#app #lst .nxp')].reduce((a, e) => a + (parseInt(e.lastChild.textContent, 10) || 0), 0), r: +(/Réviser (\d+)/.exec(document.querySelector('#app .nxrv').textContent) || [])[1] }));
  for (const id of [0, 'f1', 'f2']) { await p.evaluate(id => A.cd(id), id); await p.waitForTimeout(150); const x = await sums(); t.ok(x.r > 0 && x.s === x.r, 'dossier ' + id + ' : la somme des pastilles est le nombre de « Réviser »', JSON.stringify(x)) }

  // 2) cours sur une ligne, sans toucher aux données
  await p.evaluate(() => A.cd('f1')); await p.waitForTimeout(150);
  t.ok(await cnt('#lst .nxcq') === 1 && await cnt('#lst .nxcq .cqb') === 2 && /^Cours 1/.test(await txt('#lst .nxcq .main')), 'flashcards et QCM du même cours sur une seule ligne, deux boutons');
  t.ok(await p.evaluate(() => G('z1').name === 'Cours 1 · Flashcards' && G('z2').name === 'Cours 1 · QCM' && G('z1').u === 5000), 'données inchangées (affichage seulement)');
  await p.evaluate(() => { G('z2').name = 'Autre · QCM'; render() }); t.ok(await cnt('#lst .nxcq') === 0, 'noms différents : deux lignes'); await p.evaluate(() => { G('z2').name = 'Cours 1 · QCM'; render() });

  // 3) feuille Réviser : un départ pour tout, flashcards puis QCM
  await click('#lst .nxcq .main');
  t.ok(await cnt('#asd .rvk .cb.on') === 2 && /Commencer, 5/.test(await txt('#asd .rvgo')), 'toucher le cours : les deux types cochés, 5 à faire', await txt('#asd .rvgo'));
  await click('#asd .rvgo');
  t.ok(await p.evaluate(() => view === 'study' && deck.k === 'fc' && q.length === 2), '« Commencer » : les flashcards d\'abord');
  await p.keyboard.press('Space');
  t.ok(await p.evaluate(() => back === true && !document.querySelector('#app .card.flip')), 'Espace retourne la carte sans animation');
  await p.keyboard.press('3'); await p.waitForTimeout(100); await p.keyboard.press('Space'); await p.keyboard.press('3'); await p.waitForTimeout(300);
  t.ok(/Séance terminée/.test(await txt('#app .done h1')) && /2 cartes vues/.test(await txt('#app .done')), 'fin : « Séance terminée », « 2 cartes vues »', await txt('#app .done'));
  await click('#app .done .b.ok');
  t.ok(await p.evaluate(() => view === 'study' && deck.k === 'qcm' && order.length === 3), 'puis les QCM du même cours');

  // 4) passage automatique : un toucher l'arrête pour cette question seulement
  const good = async () => { await p.evaluate(() => { const it = deck.items[order[idx]]; po(it).forEach((o, i) => { if (o.k) A.opt(i) }) }); await p.waitForTimeout(60); await p.evaluate(() => A.val()); await p.waitForTimeout(200) };
  await good();
  t.ok(await p.evaluate(() => anp === true), 'sans-faute : passage automatique lancé');
  await p.mouse.click(195, 300); await p.waitForTimeout(100);
  t.ok(await p.evaluate(() => anp === false) && /arrêté/.test(await txt('#app .dock') || ''), 'un toucher l\'arrête, et l\'écran le dit');
  await p.waitForTimeout(1900);
  t.ok(await p.evaluate(() => idx === 0 && val), 'la question reste affichée après 1,5 s');
  await click('#app .dock [data-a="next"]'); await p.waitForTimeout(400); await good(); await p.waitForTimeout(1900);
  t.ok(await p.evaluate(() => idx === 2 && !val), 'question suivante : le passage automatique fonctionne de nouveau', String(await p.evaluate(() => idx)));

  // 5) import en un écran
  await p.evaluate(() => { A.cd('f1') }); await click('#app .nxad'); await click('#asd [data-a="imp"][data-v="ia"]');
  t.ok(/Copier la consigne/.test(await txt('#imd')) && await cnt('#imd .b.ok') === 1, 'un seul bouton principal : « Copier la consigne »');
  const ex = await p.evaluate(() => PR.split('<exemple>')[1].split('</exemple>')[0].trim().split('\n').slice(2).join('\n'));
  const pr = await p.evaluate(x => parseAll(x), ex);
  t.ok(pr.fc.length === 1 && pr.qcm.length === 1 && pr.qcm[0].o.length === 5 && pr.qcm[0].o.filter(o => o.k).length === 2 && pr.qcm[0].o.every(o => o.c) && !pr.qcm[0].e && pr.skip === 0, 'l\'exemple de la consigne est lu sans perte par l\'app', JSON.stringify([pr.fc.length, pr.qcm.length, pr.skip]));
  t.ok(await p.evaluate(() => /60 flashcards et 40 QCM au maximum/.test(PR) && !/`/.test(PR)), 'plafonds 60 et 40 gardés');
  const bold = await p.evaluate(() => parseAll('Q: x\nfausse avec **gras**\nvraie **gras***\nvraie*\nfausse\nfausse\nE: y').qcm[0].o.map(o => [o.t, o.k]));
  t.ok(JSON.stringify(bold) === JSON.stringify([['fausse avec **gras**', false], ['vraie **gras**', true], ['vraie', true], ['fausse', false], ['fausse', false]]), 'une proposition fausse finissant par du gras n\'est plus lue comme vraie', JSON.stringify(bold));
  await p.fill('#tx', ex + '\nNOTE: page 3, tableau illisible'); await p.waitForTimeout(200);
  t.ok(/1 carte et 1 QCM/.test(await txt('#msg')) && /page 3, tableau illisible/.test(await txt('#msg')), 'aperçu et ligne NOTE affichés', await txt('#msg'));
  t.ok(/Créer le cours/.test(await txt('#imd .b.ok')) && !(await p.evaluate(() => document.querySelector('#imd .b.ok').disabled)), 'le bouton devient « Créer le cours »');
  await p.fill('#nm', 'Glycolyse'); await click('#im-dst'); await click('#asd .nxmvr[data-v="f2"]');
  t.ok(/Anat/.test(await txt('#im-dst')) && await p.evaluate(() => document.getElementById('nm').value === 'Glycolyse' && document.getElementById('tx').value.length > 100), '« Ranger dans » change la destination sans perdre le texte', await txt('#im-dst'));
  await click('#imd .b.ok');
  t.ok(await p.evaluate(() => cur === 'f2' && kids('f2').some(n => n.name === 'Glycolyse · Flashcards' && n.items.length === 1) && kids('f2').some(n => n.name === 'Glycolyse · QCM')), 'les deux paquets sont créés dans le dossier choisi');
  await click('#app .nxad'); await click('#asd [data-a="imp"][data-v="mn"]'); await p.fill('#nm', 'Mes notes'); await click('#imd .b.ok');
  t.ok(await p.evaluate(() => view === 'edit' && !!document.querySelector('.shd textarea') && kids('f2').some(n => n.name === 'Mes notes' && n.k === 'fc')), 'à la main : paquet vide créé et première carte ouverte');
  await click('.shd button:has-text("Annuler")'); await p.waitForTimeout(500); await p.evaluate(() => A.cd('f1'));

  // 6) Déplacer en deux temps
  await p.evaluate(() => A.mv('z1')); await p.waitForTimeout(200); await click('#asd .nxmvr[data-v="f3"]');
  t.ok(await p.evaluate(() => G('z1').p === 'f1'), 'choisir une destination ne déplace rien');
  await click('#asd .shf .b.ok');
  t.ok(await p.evaluate(() => G('z1').p === 'f3' && G('z2').p === 'f3'), '« Déplacer ici » déplace le cours entier (les deux paquets)');

  // 7) thème : seulement dans les Réglages
  await p.evaluate(() => A.cd(0)); await p.waitForTimeout(150);
  t.ok(await cnt('#app .nxths') === 0, 'plus d\'interrupteur de thème dans la barre');
  await p.evaluate(() => A.set()); await p.waitForTimeout(150);
  t.ok(await cnt('#app .nxths') === 0 && /Thème/.test(await txt('#app')) && !/Transparence du verre|Lumière sous le doigt|Mise en page grand écran/.test(await txt('#app')), 'Réglages : Thème présent, réglages de verre et options sans effet sur iPhone absents');
  t.ok(!d.errs.length, 'aucune erreur JavaScript', d.errs.join(' | '));

  // 8) Réglages sur grand écran (capture d'Idriss du 23/12/2026) : chaque colonne s'empile seule, sans trou, avec le même espace entre les groupes
  await p.evaluate(() => { cfg.ipad = true; cfg.snd = 1; document.documentElement.dataset.ipad = '1' });
  for (const [w, cols] of [[1220, 2], [1440, 2], [1180, 2], [1700, 3], [820, 1]]) {
    await p.setViewportSize({ width: w, height: 760 }); await p.evaluate(() => { cfg.ipad = true; document.documentElement.dataset.ipad = '1'; render() }); await p.waitForTimeout(120);
    const r = await p.evaluate(() => {
      const g = [...document.querySelectorAll('.nxset .nxsgt')].map(h => { const a = h.getBoundingClientRect(), b = h.nextElementSibling.getBoundingClientRect(); return { n: h.textContent, x: Math.round(a.left), t: a.top + scrollY, b: b.bottom + scrollY } });
      const e = [], xs = [...new Set(g.map(z => z.x))]; for (const x of xs) { const c = g.filter(z => z.x === x).sort((a, b) => a.t - b.t); for (let i = 1; i < c.length; i++) e.push(Math.round(c[i].t - c[i - 1].b)) }
      return { cols: xs.length, e, ordre: g.map(z => z.n).join() } });
    t.ok(r.cols === cols && r.e.every(v => v >= 20 && v <= 40 && v === r.e[0]) && r.ordre === 'Révision,Affichage et sons,Données', 'Réglages en ' + w + ' px : ' + cols + ' colonne(s), aucun trou entre les groupes', JSON.stringify(r));
  }
  return t;
}
module.exports = { run };
