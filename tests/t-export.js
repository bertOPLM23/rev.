// Export de flashcards et de QCM (31/12/2026) : fichier pour rev., impression, Anki, Quizlet, texte ; ouverture d'un cours reçu.
// Points sensibles : jamais de progression dans le fichier, rien d'écrit par un export, un fichier reçu n'exécute rien et ne remplace rien.
const H = require('./lib/h'), D = require('./lib/data'), fs = require('fs');
const PX = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mNk+M9Qz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC';

async function run(b) {
  const t = H.suite('Export : rev., PDF, Anki, Quizlet, texte, cours reçu');
  const T = H.dayNow(), seed = D.mk(T), rv = { st: 2, s: 10, df: 5, l: T - 10, d: T, n: 3, m: 1, t: 1e12, w: 'dev1', ev: { dev1: [4, 1] }, rw: 1, fx: 1 };
  const O = a => a.map(([t, k]) => ({ t, k: !!k }));
  seed.nodes.push(
    { id: 'z1', p: 'f1', k: 'fc', name: 'La méiose · Flashcards', u: 5000, items: [
      { c: 'Cycle', q: 'Définition de la **méiose** ?', a: 'Deux divisions ; quatre cellules **haploïdes**', ...rv },
      { q: 'Avant ; après ?', a: 'ligne 1\nligne 2\tfin' }, { q: 'Q: piège', a: '<img src=x onerror=1> "a" & b' }] },
    { id: 'z2', p: 'f1', k: 'qcm', name: 'La méiose · QCM', u: 5001, items: [
      { q: 'Prophase I :', o: O([['Cinq stades', 1], ['Au stade **pachytène**', 1], ['Finit par une étoile*', 0], ['Sœurs séparées **ici**', 0], ['E: piège', 1]]), e: 'Anaphase II.', ...rv },
      { q: 'Sans explication', o: O([['E. coli', 1], ['non', 0]]) }] },
    { id: 'z3', p: 'f1', k: 'fc', name: 'Corbeille', u: 5002, x: 1, xt: Date.now(), items: [{ q: 'supprimée', a: 'non' }] },
    { id: 'z4', p: 0, k: 'f', name: 'Dossier vide', u: 5003 });
  const mk = async (sd, dev, w = 1280, touch) => { const d = await H.device(b, { seed: sd, cfg: { srs: true, nl: 5, vw: 'list' }, dev, ...(touch ? { hasTouch: true } : {}) }); await d.page.setViewportSize({ width: w, height: 844 }); d.page.setDefaultTimeout(5000); return d };
  const d = await mk(seed, 'dev1'), p = d.page, ev = (f, a) => p.evaluate(f, a);
  await ev(px => { window.__cp = []; /* nom lu sur le lien : sans langue système UTF-8, Chromium rend « download » pour un nom accentué */ document.addEventListener('click', e => { if (e.target.download) window.__dl = e.target.download }, true); Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: x => (window.__cp.push(x), Promise.resolve()) } }); const id = newImg(px); G('z1').items[0].qi = id; G('z1').items[1].ai = id; A.cd('f1') }, PX);
  const before = await ev(() => JSON.stringify(S.nodes));
  const wait = () => p.waitForTimeout(350), item = id => p.locator(`#app [data-a="mn"][data-v="${id}"]`).first();
  const open = async () => { await item('z1').click(); await wait(); await p.locator('#asd [data-a="xpo"]').click(); await wait() };

  // feuille
  await open();
  t.ok(await ev(() => /Exporter « La méiose »/.test(document.querySelector('#asd').textContent)), 'menu ⋯ d’un cours : « Exporter » ouvre la feuille, avec le nom du cours');
  t.ok(await ev(() => document.querySelectorAll('#asd [data-a="xpk"]').length === 2 && document.querySelectorAll('#asd [data-a="xpf"]').length === 4 && document.querySelectorAll('#asd .b.ok').length === 1), 'deux types, quatre formats, un seul bouton principal');
  await p.locator('#asd [data-a="xpk"][data-v="fc"]').click(); await wait(); await p.locator('#asd [data-a="xpk"][data-v="qcm"]').click(); await wait();
  t.ok(await ev(() => document.querySelector('#asd [data-a="xpgo"]').disabled), 'rien de coché : bouton désactivé');
  await p.locator('#asd [data-a="xpk"][data-v="fc"]').click(); await p.locator('#asd [data-a="xpk"][data-v="qcm"]').click(); await wait();

  // fichier pour rev.
  const dl = async () => { const [x] = await Promise.all([p.waitForEvent('download'), p.locator('#asd [data-a="xpgo"]').click()]); await wait(); return [await ev(() => __dl), fs.readFileSync(await x.path(), 'utf8')] };
  const [fn, js] = await dl(), o = JSON.parse(js);
  t.ok(fn === 'rev - La méiose.json' && await ev(() => !document.querySelector('#asd')), 'fichier enregistré, feuille fermée', fn);
  t.ok(o.app === 'rev' && o.type === 'cours' && !('nodes' in o), 'le fichier n’a pas de champ « nodes » (une ancienne version ne peut pas s’en servir pour tout remplacer)');
  const keys = [...new Set(o.contenu.flatMap(n => n.cartes.flatMap(Object.keys)))].sort().join();
  t.ok(keys === 'a,ai,c,e,o,q,qi', 'seulement le contenu : ni progression, ni examens, ni drapeau', keys);
  t.ok(Object.keys(o.images).length === 1 && o.images.i1 === PX, 'une image utilisée deux fois n’est écrite qu’une fois');
  t.ok(!/supprimée|dev1|z1/.test(js), 'ni corbeille, ni identifiant d’appareil ou de paquet');

  // texte : aller et retour par l'import
  await open(); await p.locator('#asd [data-a="xpf"][data-v="txt"]').click(); await wait(); await p.locator('#asd [data-a="xpgo"]').click(); await wait();
  const txt = await ev(() => __cp.pop()), back = await ev(x => { const r = parseAll(x); return { fc: r.fc.map(i => [i.q, i.a]), q: r.qcm.map(i => [i.q, i.o.map(y => [y.t, !!y.k]), i.e || '']), skip: r.skip } }, txt);
  t.ok(JSON.stringify(back.fc) === JSON.stringify([['Définition de la **méiose** ?', 'Deux divisions ; quatre cellules **haploïdes**'], ['Avant, après ?', 'ligne 1 ligne 2 fin'], ['Q – piège', '<img src=x onerror=1> "a" & b']]), 'texte : l’import relit les flashcards', JSON.stringify(back.fc));
  t.ok(back.q.length === 2 && JSON.stringify(back.q[0]) === JSON.stringify(['Prophase I :', [['Cinq stades', true], ['Au stade **pachytène**', true], ['Finit par une étoile', false], ['Sœurs séparées **ici**', false], ['E: piège', true]], 'Anaphase II.']), 'texte : propositions, bonnes réponses, gras et explication gardés', JSON.stringify(back.q));
  t.ok(back.q[1][1].length === 2 && back.q[1][1][0][0] === 'E. coli' && back.q[1][2] === '', 'texte : QCM sans explication ; « E. coli » garde son « E. »');
  const all = await ev(() => { XO = { ids: ['f1'], fc: true, qcm: true }; const L = xoPk(), x = parseAll(xoText(L)), s = xoSum(L); return [x.fc.length, s.fc, x.qcm.length, s.qcm] });
  t.ok(all[0] === all[1] && all[2] === all[3], 'texte d’un dossier entier : rien de perdu ni ajouté malgré les titres', all.join());

  // Anki et Quizlet
  await open(); await p.locator('#asd [data-a="xpf"][data-v="anki"]').click(); await wait();
  t.ok(/image/.test(await p.locator('#asd .nxh').last().textContent()), 'Anki : l’absence des images est annoncée');
  const [fa, an] = await dl(), L = an.trim().split('\n');
  t.ok(/\(Anki\)\.txt$/.test(fa) && L.slice(0, 3).join() === '#separator:tab,#html:true,#deck column:3' && L.length === 8 && L.slice(3).every(x => x.split('\t').length === 3 && x.endsWith('La méiose')), 'Anki : une ligne par carte, trois colonnes', L.length);
  t.ok(/<b>méiose<\/b>/.test(an) && /ligne 1<br>ligne 2 fin/.test(an) && /&lt;img/.test(an) && !/<img/.test(an) && /<b>A, B, E<\/b>/.test(an), 'Anki : gras, retours à la ligne, code neutralisé, lettres des bonnes réponses');
  t.ok(await ev(() => { XO = { ids: ['f1'], fc: true, qcm: true }; return /\tCours::Anat::Os$/m.test(xoAnki(xoPk(0, 1))) }), 'Anki : les dossiers deviennent des sous-paquets');
  await open(); await p.locator('#asd [data-a="xpz"][data-v="quiz"]').click(); await wait(); await p.locator('#asd [data-a="xpgo"]').click(); await wait();
  const qz = (await ev(() => __cp.pop())).trim().split('\n');
  t.ok(qz.length === 5 && qz.every(x => x.split('\t').length === 2) && !/\*\*/.test(qz.join('')), 'Quizlet : deux colonnes, sans marques de gras', qz.length);

  // impression
  await ev(() => { window.__pr = []; window.print = () => __pr.push(document.title); });
  const pr = async r => { await open(); await p.locator('#asd [data-a="xpf"][data-v="pdf"]').click(); await wait(); await p.locator(`#asd [data-a="xpr"][data-v="${r}"]`).click(); await wait(); await p.locator('#asd [data-a="xpgo"]').click(); await p.waitForTimeout(600) };
  await pr('cote');
  t.ok(await ev(() => __pr.length === 1 && __pr[0] === 'La méiose' && document.querySelectorAll('#prt ul>li').length === 5 && document.querySelectorAll('#prt img').length === 2 && document.querySelectorAll('#prt li.prv').length === 4 && !document.querySelector('#prt .prc')), 'impression : titre, toutes les cartes, images, réponses à côté');
  t.ok(await ev(() => getComputedStyle(document.querySelector('#prt')).display === 'none' && !document.querySelector('#prt [onerror]')), 'à l’écran, la page à imprimer reste cachée ; aucun code dans les cartes');
  await ev(() => { document.documentElement.dataset.theme = 'dark' }); await p.emulateMedia({ media: 'print' });
  t.ok(await ev(() => getComputedStyle(document.querySelector('#prt')).display === 'block' && !document.querySelector('#app').getClientRects().length && getComputedStyle(document.body).backgroundColor === 'rgb(255, 255, 255)' && getComputedStyle(document.querySelector('#prt li')).color === 'rgb(0, 0, 0)'), 'papier : seulement le cours, noir sur blanc même en mode sombre');
  const sty = await ev(() => [...document.querySelectorAll('#prt *')].filter(e => { const c = getComputedStyle(e); return !e.getClientRects().length || c.backgroundColor !== 'rgba(0, 0, 0, 0)' || c.backgroundImage !== 'none' || c.boxShadow !== 'none' || c.position !== 'static' || !/^rgb\((0, 0, 0|68, 68, 68)\)$/.test(c.color) || c.opacity !== '1' }).map(e => e.outerHTML.slice(0, 60)));
  t.ok(!sty.length, 'papier : tout est visible, aucun style de l’app ne déteint', JSON.stringify(sty));
  t.ok(await ev(() => [...document.querySelectorAll('#prt h2,#prt h3')].every(h => { const k = h.closest('.prk'); return k && k.querySelector('ul>li') && getComputedStyle(k).breakInside === 'avoid' })), 'papier : un titre reste avec sa première carte');
  await p.emulateMedia({ media: null }); await p.mouse.click(700, 700); await wait();
  t.ok(await ev(() => !document.querySelector('#prt') && !document.documentElement.classList.contains('prt') && document.title === 'rev.'), 'ensuite : tout est remis comme avant');
  await ev(() => A.cd('f1')); await wait(); await pr('fin');
  t.ok(await ev(() => { const x = document.querySelector('#prt'), c = x.querySelector('.prc'); return c && !x.querySelector('li.prv') && x.querySelectorAll('.pra>li').length === 5 && !/Anaphase/.test(x.innerHTML.split('class="prc"')[0]) }), 'réponses à la fin : aucune réponse avant le corrigé');
  await p.mouse.click(700, 700); await wait();
  t.ok(await ev(() => JSON.stringify(S.nodes)) === before, 'aucun export ne modifie les données');

  // dossier, sélection, dossier vide
  await ev(() => A.cd(0)); await wait(); await item('z4').click(); await wait();
  t.ok(await ev(() => !document.querySelector('#asd [data-a="xpo"]')), 'dossier vide : pas de commande « Exporter »');
  await ev(() => { AS = null; asRender(); A.cd('f1'); selm = true; ['z1', 'z2', 'f2'].forEach(x => selset.add(x)); render(); AS = { k: 'sel' }; asRender() }); await wait(); await p.locator('#asd [data-a="sxpo"]').click(); await wait();
  t.ok(await ev(() => /Exporter « 2 éléments »/.test(document.querySelector('#asd').textContent) && xoRev().contenu.map(n => n.t).join() === 'f,fc,qcm'), 'sélection multiple : un cours et un dossier', await ev(() => xoRev().contenu.map(n => n.t).join()));
  await ev(() => { AS = null; asRender(); selm = false; selset.clear(); render() });

  // cours reçu sur un autre appareil
  const e = await mk({ v: 2, nodes: [{ id: 'm1', p: 0, k: 'fc', name: 'La méiose · Flashcards', u: 1, items: [{ q: 'à moi', a: 'oui', st: 2, s: 5, df: 5, l: T, d: T + 5, t: 9 }] }] }, 'dev2', 390, 1), q = e.page;
  const give = async (x, id = 'fr') => { await q.locator('#' + id).setInputFiles({ name: 'c.json', mimeType: 'application/json', buffer: Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)) }); await q.waitForTimeout(400) };
  const names = () => q.evaluate(() => S.nodes.filter(n => !n.x && (n.k === 'f' || isPack(n))).map(n => n.name).sort().join('|'));
  const toast = () => q.evaluate(() => [...document.querySelectorAll('.ts')].map(x => x.textContent).join(' '));
  await q.evaluate(() => A.nxa()); await q.waitForTimeout(350);
  const [ch] = await Promise.all([q.waitForEvent('filechooser'), q.locator('#asd [data-a="rcu"]').click()]); t.ok(!!ch, 'bouton + › « Cours reçu » ouvre le choix du fichier');
  await give(js);
  t.ok(await q.evaluate(() => /Cours reçu/.test(document.querySelector('#asd').textContent) && /3 flashcards/.test(document.querySelector('#asd').textContent) && /2 QCM/.test(document.querySelector('#asd').textContent)), 'aperçu avant d’ajouter');
  t.ok(await names() === 'La méiose · Flashcards', 'rien n’est ajouté avant la confirmation');
  await q.locator('#asd [data-a="rcgo"]').click(); await q.waitForTimeout(500);
  t.ok(await names() === 'La méiose (2) · Flashcards|La méiose (2) · QCM|La méiose · Flashcards' && await q.evaluate(() => !document.querySelector('#asd')), 'ajouté à côté du cours du même nom, les deux moitiés restent ensemble', await names());
  const rc = await q.evaluate(() => { const a = S.nodes.find(n => n.name === 'La méiose (2) · Flashcards'), m = G('m1'); return { k: [...new Set(a.items.flatMap(Object.keys))].sort().join(), im: a.items[0].qi === a.items[1].ai && IMG.get(a.items[0].qi), q: a.items.map(i => i.q), mine: m.items.length === 1 && m.items[0].s === 5, id: a.id } });
  t.ok(rc.k === 'a,ai,c,q,qi' && rc.im === PX && rc.q[0] === 'Définition de la **méiose** ?' && rc.mine && rc.id !== 'z1', 'cartes neuves, image reçue, ses propres cartes intactes', JSON.stringify(rc.k));
  await q.locator('.ts button').first().click(); await q.waitForTimeout(400);
  t.ok(await names() === 'La méiose · Flashcards' && await q.evaluate(() => S.nodes.filter(n => n.k === 'img' && !n.x).length === 0), '« Annuler » retire le cours et ses images');
  const fold = await ev(() => { XO = { ids: ['f1'], fc: true, qcm: false }; return JSON.stringify(xoRev()) });
  await give(fold); await q.locator('#asd [data-a="rcgo"]').click(); await q.waitForTimeout(400);
  t.ok(await q.evaluate(() => { const f = S.nodes.find(n => n.name === 'Cours' && n.k === 'f'), a = S.nodes.find(n => n.name === 'Anat'); return a && a.p === f.id && desc(f.id).some(n => n.name === 'Os') && !desc(f.id).some(n => n.k === 'qcm') }), 'un dossier arrive avec ses sous-dossiers, sans les QCM décochés');

  await q.evaluate(() => A.cd(S.nodes.find(n => n.name === 'Cours').id)); await q.waitForTimeout(300); await q.evaluate(() => A.undo()); await q.waitForTimeout(300);
  t.ok(await q.evaluate(() => view === 'browse' && !cur) && await names() === 'La méiose · Flashcards', '« Annuler » depuis le dossier reçu : retour à l’accueil');
  await give(js); await q.locator('#asd [data-a="rcgo"]').click(); await q.waitForTimeout(400); await q.evaluate(() => A.go(S.nodes.find(n => n.name === 'La méiose (2) · Flashcards' && !n.x).id)); await q.waitForTimeout(300);
  const inS = await q.evaluate(() => view); await q.evaluate(() => A.undo()); await q.waitForTimeout(300);
  t.ok(inS === 'study' && await q.evaluate(() => view === 'browse'), '« Annuler » pendant la séance du cours reçu : la séance se ferme sans erreur', inS);
  await give(fold); await q.locator('#asd [data-a="rcgo"]').click(); await q.waitForTimeout(400);

  // fichiers piégés ou étrangers
  const im0 = await q.evaluate(() => S.nodes.filter(n => n.k === 'img' && !n.x).length), evil = { app: 'rev', type: 'cours', v: 1, nom: '<img src=x onerror=window.__x=1>', images: { i1: 'data:image/png;base64,AA" onerror="window.__x=1', i2: 'javascript:1', i3: 'data:image/svg+xml;base64,AAAA' },
    contenu: [{ t: 'fc', nom: '<b onclick=1>x', id: 'm1', gn: 9e15, x: 1, cartes: [{ q: '<script>window.__x=1</script>', a: 'r', qi: 'i1', ai: '__proto__', st: 2, d: 1, t: 9e15, ev: { a: [1, 1] } }, null, 5, { q: 7 }] }, { t: 'f', nom: 'd', couleur: 'red;background:url(x)', contenu: [{ t: 'fc', nom: 'p', cartes: [{ q: 'a', a: 'b', qi: 'i3' }] }] }, { t: 'log', cartes: [] }] };
  await give(evil); await q.locator('#asd [data-a="rcgo"]').click(); await q.waitForTimeout(500);
  const ez = await q.evaluate(() => { const a = S.nodes.find(n => /onclick/.test(n.name || '')), f = S.nodes.find(n => n.name === 'd'); A.cd(0); return { k: Object.keys(a).sort().join(), i: a.items, c: f.c, x: window.__x, im: S.nodes.filter(n => n.k === 'img' && !n.x).length, m: G('m1').items.length } });
  t.ok(ez.k === 'id,items,k,name,p,u' && JSON.stringify(ez.i) === JSON.stringify([{ q: '<script>window.__x=1</script>', a: 'r' }]) && !ez.c && ez.x === undefined && ez.im === im0 && ez.m === 1, 'fichier piégé : ni code, ni image douteuse, ni progression, ni paquet remplacé', JSON.stringify(ez));
  const n1 = await names();
  for (const [x, re, l] of [['pas du json', /pas un cours/, 'fichier quelconque'], [{ app: 'mes-revisions', version: 3, nodes: [] }, /sauvegarde complète/, 'sauvegarde complète'], [{ app: 'rev', type: 'cours', v: 2, contenu: [] }, /plus récente/, 'version plus récente'], [{ app: 'rev', type: 'cours', v: 1, contenu: [] }, /aucune carte/, 'cours vide']]) { await give(x); t.ok(re.test(await toast()) && await names() === n1 && await q.evaluate(() => !document.querySelector('#asd')), l + ' : refusé, message clair', await toast()) }
  await give(js, 'fb');
  t.ok(await q.evaluate(() => rs == null && /Cours reçu/.test(document.querySelector('#asd').textContent)), 'cours choisi dans « Restaurer » : proposé en ajout, jamais en remplacement');
  t.ok(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'aucun débordement');
  t.ok(!d.errs.length && !e.errs.length, 'aucune erreur JavaScript', [...d.errs, ...e.errs].join(' | '));
  await d.ctx.close(); await e.ctx.close();
  return t;
}
module.exports = { run };
