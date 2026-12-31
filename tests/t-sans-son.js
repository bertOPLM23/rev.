// Effets sonores retirés (31/12/2026, demande d'Idriss) : plus aucun son, même si les anciens réglages arrivent encore d'un autre appareil.
const H = require('./lib/h'), D = require('./lib/data');
async function run(b) {
  const t = H.suite('Sons retirés : aucun contexte audio, aucun réglage, anciens réglages sans effet');
  const srv = H.server(), d = await H.device(b, { seed: D.mk(H.dayNow()), cfg: { srs: true, nl: 5, vw: 'list', code: H.CODE, snd: true, sndv: 100, sndq: true, snb: true, sndd: true }, dev: 'dev1', srv }), p = d.page, w = n => p.waitForTimeout(n || 250);
  await p.evaluate(() => { window.__au = 0; for (const k of ['AudioContext', 'webkitAudioContext']) window[k] = function () { __au++; throw 0 }; HTMLMediaElement.prototype.play = function () { __au++ } });
  await H.sync(d);
  const f = p.locator('#app .item[data-id="f1"]');
  await p.locator('#app .dots').first().click(); await w(); await p.keyboard.press('Escape'); await w(); await f.locator('.main').click(); await w();
  await p.evaluate(() => A.set()); await w();
  const tx = await p.evaluate(() => document.querySelector('#app').textContent);
  t.ok(!/\bSons\b|sonores/.test(tx) && /Affichage/.test(tx), 'Réglages : plus de ligne « Sons »');
  t.ok(await p.evaluate(() => typeof sfx === 'undefined' && !A.snd && !A.sndv && !IC.snd), 'plus de code des sons');
  // QCM : juste puis faux, avec de vrais clics
  await p.evaluate(() => { const q = S.nodes.find(n => n.k === 'qcm' && !n.x); deck = q; A.st(0, 'both') }); await w();
  if (await p.evaluate(() => view) !== 'study') await p.evaluate(() => { deck = S.nodes.find(n => n.k === 'qcm' && !n.x); view = 'study'; order = [0, 1]; idx = 0; score = 0; wrong = []; sel = {}; val = false; render() });
  await p.locator('#app .opt').first().click(); await p.locator('#app [data-a="val"]').first().click(); await w();
  t.ok(await p.evaluate(() => val === true), 'un QCM se valide comme avant');
  await p.evaluate(() => A.cd(0)); await w();
  // glisser-déposer réel d'un dossier dans un autre
  await p.evaluate(() => { S.nodes.push({ id: 'k1', p: 0, k: 'f', name: 'Aaa', u: hlc() }); render() }); await w(400);
  const a = await p.locator('#app .item[data-id="k1"]').boundingBox(), c = await f.boundingBox();
  await p.mouse.move(a.x + 80, a.y + a.height / 2); await p.mouse.down(); await p.waitForTimeout(450); await p.mouse.move(a.x + 90, a.y + a.height / 2 + 8, { steps: 3 }); await p.mouse.move(c.x + 90, c.y + c.height / 2, { steps: 8 }); await p.mouse.up(); await w(500);
  t.ok(await p.evaluate(() => String(G('k1').p) === 'f1'), 'le glisser-déposer marche comme avant');
  t.ok(await p.evaluate(() => __au) === 0, 'aucun son demandé au navigateur, même avec les anciens réglages activés');
  await H.sync(d); const n = srv.log.length; await H.sync(d); await H.sync(d);
  t.ok(srv.log.length === n, 'au repos : aucune écriture');
  t.ok(!d.errs.length, 'aucune erreur', d.errs.join(' | ')); await d.ctx.close();
  return t;
}
module.exports = { run };
