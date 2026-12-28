// 28/12/2026 : historique des réponses, délai réseau, contrôle des données, copies automatiques
const H = require('./lib/h'), M = require('./lib/md'), D = require('./lib/data');
async function run(b) {
  const t = H.suite('Historique des réponses et solidité'), wait = ms => new Promise(r => setTimeout(r, ms));
  const e = await M.setup({ browser: b }), { d1, d2 } = e, ev = (d, f, a) => d.page.evaluate(f, a), all = d => ev(d, () => yAll());
  t.ok((await all(d1)).length === 0, 'rien au départ');
  await H.rate(d1, 'pA', 'Q1', 3); await H.rateQ(d1, 'pB', 'QQ1', false); await H.rate(d2, 'pA', 'Q2', 1); await e.both(3);
  let a = await all(d1), a2 = await all(d2);
  t.ok(a.length === 3 && JSON.stringify(a) === JSON.stringify(a2), 'trois réponses faites sur deux appareils : les deux ont les trois', JSON.stringify([a, a2]));
  t.ok(a.some(r => r.g === 3 && r.k === 'fc' && r.el === 10 && r.s === 10 && r.df === 5) && a.some(r => r.g === 1 && r.k === 'qcm'), 'note, type, délai, stabilité et difficulté d\'avant la note', JSON.stringify(a));
  const n0 = e.srv.log.length; for (let k = 0; k < 4; k++) await e.both(1); t.ok(e.srv.log.length === n0, 'aucune écriture au repos');
  t.ok(await ev(d1, () => !S.nodes.some(n => n.items && n.items.some(i => 'y' in i))), 'aucun champ ajouté aux cartes');
  // vraie séance : temps, annulation, hésitation, révision libre
  await ev(d1, () => A.go('pD')); await wait(1300); await ev(d1, () => A.rate(3)); a = await all(d1);
  t.ok(a.length === 4 && a[3].dt >= 1 && a[3].dt <= 3 && a[3].el === null && a[3].s === null, 'temps de réponse mesuré, carte jamais vue reconnue', JSON.stringify(a[3]));
  await ev(d1, () => A.rundo()); t.ok((await all(d1)).length === 3, 'annuler la note retire la ligne');
  await ev(d1, () => A.cd(0)); await wait(300); await H.rateQ(d1, 'pB', 'QQ4', true); await ev(d1, () => A.hes()); a = await all(d1); t.ok(a.length === 4 && a[3].g === 2, '« J\'ai hésité » : la note devient 2', JSON.stringify(a[3]));
  await ev(d1, () => { view = 'browse'; deck = null; render() }); await wait(300); await ev(d1, () => { deck = { ...G('pA'), free: 1 }; view = 'study'; q = [0]; A.yes(); view = 'browse'; deck = null; render() }); t.ok((await all(d1)).length === 4, 'réviser sans modifier le planning n\'écrit rien');
  t.ok(await ev(d1, () => { const L = G('log-' + DEV + '-y0'); L.y = Array(500).fill(L.y[0]); deck = G('pA'); yAdd(deck.items[0], 3); deck = null; return S.nodes.filter(isHist).filter(n => n.id.includes(DEV)).map(n => n.y.length).join() }) === '500,1', 'un nouveau bloc tous les 500');
  // ancienne version : garde et renvoie l'historique
  await e.both(3); t.ok((await all(d2)).length === (await all(d1)).length, 'les blocs arrivent aussi');
  // délai réseau
  await ev(d1, () => { RTO = 60; syF = 0 }); let hold = true; e.srv.before = async f => { if (hold && /push/.test(f)) await wait(700) };
  await ev(d1, async () => { while (busy) await new Promise(r => setTimeout(r, 30)); G('pA').u = hlc(); await sync() }); let r = await ev(d1, () => [busy, syF, sm]); t.ok(!r[0] && r[1] === 1 && /trop de temps/.test(r[2]), 'serveur muet : la synchronisation abandonne et le dit', JSON.stringify(r));
  hold = false; await ev(d1, () => { RTO = 15e3; dispatchEvent(new Event('online')) }); await wait(400); t.ok(await ev(d1, () => syF === 0 && !busy), 'nouvel essai seul au retour du réseau'); e.srv.before = null;
  // dossier supprimé ici, cours ajouté là-bas
  await e.both(2); await ev(d1, () => { killIds(['f3']); save() }); await ev(d2, () => { S.nodes.push({ id: 'neuf', p: 'f3', k: 'fc', name: 'Cours neuf', u: hlc(), items: [{ q: 'x', a: 'y' }] }); save() }); await e.both(4);
  t.ok(await ev(d1, () => G('neuf').p === 0) && await ev(d2, () => G('neuf').p === 0 && !G('neuf').x), 'un cours ajouté dans un dossier supprimé ailleurs revient à l\'accueil');
  await ev(d1, () => { G('f1').p = 'f2'; G('f1').u = hlc(); render = (o => () => { try { o() } catch (x) {} })(render); treeFix() }); await e.both(3);
  t.ok(await ev(d2, () => desc(0).some(n => n.id == 'pA')) && await ev(d1, () => desc(0).some(n => n.id == 'pA')), 'deux dossiers l\'un dans l\'autre : la boucle est ouverte, rien d\'invisible');
  t.ok(!d1.errs.length && !d2.errs.length, 'aucune erreur JavaScript', d1.errs.concat(d2.errs).join(' | ')); await e.close();

  // sans synchronisation : contrôle, copies, restauration
  const s = D.mk(H.dayNow()); s.nodes.push(null, { ...s.nodes[0], u: 0, name: 'vieux double' }); s.nodes.find(n => n && n.id == 'pC').items.push(null); s.t = Date.now();
  let d = await H.device(b, { seed: s, cfg: { srs: true }, dev: 'z' }), p = d.page;
  t.ok(await p.evaluate(() => S.nodes.every(Boolean) && S.nodes.filter(n => n.id == 'f1').length === 1 && G('f1').name === 'Cours' && G('pC').items.length === 4), 'données abîmées : réparées à l\'ouverture, sans perdre une carte');
  await wait(3300); t.ok(await p.evaluate(() => CPL.length === 1 && CPL[0].nc > 20), 'une copie automatique du jour');
  await p.evaluate(async () => { G('pA').items = []; G('pA').u = hlc(); save(); S.nodes = S.nodes.filter(n => n.id != 'pD'); save() });
  await p.evaluate(() => { A.set(); A.nxsp('bk') }); await p.waitForTimeout(400); await p.locator('#asd [data-a="cpr"]').click(); await p.waitForTimeout(300); await p.locator('#asd [data-a="rsok"]').click(); await p.waitForTimeout(500);
  t.ok(await p.evaluate(() => G('pA').items.length === 10 && G('pD').items.length === 30), 'restaurer la copie du jour rend les cartes');
  await p.evaluate(async () => { for (let k = 1; k < 8; k++) { __off = k * 864e5; await cpDay() } }); t.ok(await p.evaluate(async () => CPL.length === 5 && !(await idbGet('C:' + (day() - 7)))), 'cinq copies au plus');
  // copie de secours allégée
  const lt = await p.evaluate(async () => { S.nodes.push({ id: 'log-z-y0', p: '-', k: 'log', u: 1, y: Array(60000).fill('abcdefg tabcde 3 10 12 20.5 5.1 f') }); persist(); await new Promise(r => setTimeout(r, 300)); const o = JSON.parse(localStorage.getItem('revis-v2')); return [o.lt, o.nodes.some(n => n.id == 'log-z-y0')] });
  t.ok(lt[0] === 1 && !lt[1], 'historique trop gros : la copie de secours est gardée sans lui', JSON.stringify(lt));
  await d.reload(); t.ok(await p.evaluate(() => G('log-z-y0').y.length === 60000 && !S.lt), 'à la réouverture, l\'historique est complet');
  t.ok(!d.errs.length, 'aucune erreur JavaScript (hors ligne)', d.errs.join(' | ')); await d.ctx.close();
  return t;
}
module.exports = { run };
if (require.main === module) require('./run').main([__filename]);
