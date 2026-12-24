// 24/12/2026 : deux appareils qui envoient le même paquet en même temps (revis_n_push2). Chaque croisement est provoqué exactement :
// l'envoi de l'appareil 2 est retenu, l'appareil 1 agit et synchronise, puis l'envoi arrive au serveur.
// Avant cette correction, une carte ajoutée disparaissait des deux appareils (rejouer avec REV_HTML=<ancienne version>).
const H = require('./lib/h'), M = require('./lib/md');
const add = (d, pid, q, a = 'x') => d.page.evaluate(([pid, q, a]) => { const p = G(pid); p.items.push({ q, a }); p.u = hlc(); persist() }, [pid, q, a]);
const edit = (d, pid, q, f) => d.page.evaluate(([pid, q, f]) => { const p = G(pid); Object.assign(p.items.find(x => x.q == q), f); p.u = hlc(); persist() }, [pid, q, f]);
const del = (d, pid, q) => d.page.evaluate(([pid, q]) => { const p = G(pid); p.items = p.items.filter(x => x.q != q); p.u = hlc(); persist() }, [pid, q]);
const PUSH = /^revis_n_push2?$/;
// pendant l'envoi d'un paquet contenant « mark » : exécute act() une fois par envoi, n fois au plus
const during = (srv, pid, mark, act, n = 1) => { let k = 0, inside = false; srv.before = async (f, b) => { if (inside || k >= n || !PUSH.test(f)) return; const nd = b.p_nodes.find(x => x.id == pid); if (!nd || !mark(nd)) return; k++; inside = true; try { await act(k) } finally { inside = false } }; return () => { srv.before = null; return k } };
const has = q => nd => (nd.items || []).some(i => i.q == q);
const qs = p => p.items.map(i => i.q), dup = a => a.length !== new Set(a).size;
const all = async (e, pid) => [['appareil 1', await H.pack(e.d1, pid)], ['appareil 2', await H.pack(e.d2, pid)], ['serveur', e.srv.T.get(pid).data]];
const each = async (t, e, pid, lab, f) => { const bad = []; for (const [nm, p] of await all(e, pid)) if (!f(p) || dup(qs(p))) bad.push(nm + ' ' + p.items.length + ' cartes'); t.ok(!bad.length, lab, bad.join(' | ')) };
const same = async (t, e, lab) => t.ok(await M.packsJSON(e.d1) === await M.packsJSON(e.d2) && await M.packsJSON(e.d1) === M.serverPacks(e.srv), lab + ' : appareils et serveur identiques');
const calm = async (t, e, lab) => { const n = e.srv.log.length; for (let i = 0; i < 3; i++) await e.both(1); t.ok(e.srv.log.length === n, lab + ' : au repos, aucune écriture', (e.srv.log.length - n) + ' écritures'); t.ok(!e.d1.errs.length && !e.d2.errs.length, lab + ' : aucune erreur', e.d1.errs.concat(e.d2.errs).join(' | ')) };

async function run(b) {
  const t = H.suite('Recouvrement : deux appareils envoient en même temps');
  const cas = async (lab, f, o = {}) => { const e = await M.setup({ browser: b, ...o }); try { await f(e, e.d1, e.d2) } catch (x) { t.ok(false, lab + ' : exception ' + String(x && x.stack || x).slice(0, 300)) } await e.close() };
  await Promise.all([
  (async () => {
    await cas('ajouts', async (e, d1, d2) => {
      // a) l'envoi retenu est le plus ancien (avant : refusé sans prévenir)
      await add(d2, 'pD', 'C2'); let stop = during(e.srv, 'pD', has('C2'), async () => { await add(d1, 'pD', 'C3'); await H.sync1(d1) });
      await H.sync1(d2); t.ok(stop() === 1, 'croisement provoqué'); await e.both(2);
      await each(t, e, 'pD', 'envoi plus ancien : les deux cartes ajoutées sont partout', p => has('C2')(p) && has('C3')(p));
      // b) l'envoi retenu est le plus récent (avant : il écrasait l'autre)
      await add(d1, 'pD', 'C4'); await add(d2, 'pD', 'C5'); stop = during(e.srv, 'pD', has('C5'), async () => { await H.sync1(d1) });
      await H.sync1(d2); t.ok(stop() === 1, 'croisement provoqué (2)'); await e.both(2);
      await each(t, e, 'pD', 'envoi plus récent : les deux cartes ajoutées sont partout', p => ['C2', 'C3', 'C4', 'C5'].every(q => has(q)(p)));
      await same(t, e, 'ajouts'); await calm(t, e, 'ajouts');
    });
    await cas('correction, suppression, note', async (e, d1, d2) => {
      await H.rate(d2, 'pD', 'Q21', 3); await H.leave(d2); const n0 = await d2.page.evaluate(() => G('pD').items.find(i => i.q == 'Q21').n);
      const stop = during(e.srv, 'pD', () => true, async () => { await edit(d1, 'pD', 'Q3', { a: 'corrigée' }); await del(d1, 'pD', 'Q20'); await H.sync1(d1) });
      await H.sync1(d2); const k = stop(); await e.both(2);
      await each(t, e, 'pD', 'correction et suppression faites pendant l\'envoi d\'une note : tout est gardé' + (k ? '' : ' (non croisé)'), p => k === 1 && !has('Q20')(p) && p.items.find(i => i.q == 'Q3').a == 'corrigée' && p.items.find(i => i.q == 'Q21').n === n0);
      await same(t, e, 'correction'); await calm(t, e, 'correction');
    });
  })(),
  (async () => {
    await cas('ajout reçu puis supprimé', async (e, d1, d2) => {
      await add(d1, 'pD', 'X1'); await H.sync1(d1); await add(d2, 'pD', 'C2');
      const stop = during(e.srv, 'pD', has('C2'), async () => { await del(d1, 'pD', 'X1'); await H.sync1(d1) });
      await H.sync1(d2); t.ok(stop() === 1, 'croisement provoqué (3)'); await e.both(2);
      await each(t, e, 'pD', 'carte reçue puis supprimée ailleurs pendant l\'envoi : elle ne revient pas, l\'ajout reste', p => !has('X1')(p) && has('C2')(p));
      await same(t, e, 'suppression'); await calm(t, e, 'suppression');
    });
    await cas('même carte', async (e, d1, d2) => {
      await edit(d2, 'pD', 'Q5', { a: 'version 2' }); const stop = during(e.srv, 'pD', () => true, async () => { await edit(d1, 'pD', 'Q5', { a: 'version 1' }); await H.sync1(d1) });
      await H.sync1(d2); stop(); await e.both(2);
      await each(t, e, 'pD', 'même carte corrigée des deux côtés : une seule version, la plus récente', p => p.items.find(i => i.q == 'Q5').a == 'version 1');
      const rec = await d2.page.evaluate(() => JSON.stringify(REC)); t.ok(/version 2/.test(rec), 'la version écartée est dans la copie de récupération');
      await same(t, e, 'même carte'); await calm(t, e, 'même carte');
    });
    await cas('remise à zéro', async (e, d1, d2) => {
      await H.rate(d1, 'pD', 'Q21', 3); await H.leave(d1); await e.both(1); await add(d2, 'pD', 'C2');
      const stop = during(e.srv, 'pD', has('C2'), async () => { await d1.page.evaluate(() => { askReset(['pD']); const f = CF; CF = null; AS = null; return f ? f() : null }); await H.sync1(d1) });
      await H.sync1(d2); stop(); await e.both(2);
      await each(t, e, 'pD', 'remise à zéro pendant un ajout : la carte reste, la progression est effacée', p => has('C2')(p) && !p.items.some(i => i.st));
      await same(t, e, 'remise à zéro'); await calm(t, e, 'remise à zéro');
    });
  })(),
  (async () => {
    await cas('autre paquet', async (e, d1, d2) => {
      const other = await d1.page.evaluate(() => S.nodes.find(n => n.k == 'fc' && n.id != 'pD' && !n.x && n.items).id);
      await add(d2, 'pD', 'C2'); const stop = during(e.srv, 'pD', has('C2'), async () => { await add(d1, other, 'Ailleurs'); await H.sync1(d1) });
      await H.sync1(d2); stop();
      t.ok(has('Ailleurs')(await H.pack(d2, other)), 'autre paquet modifié pendant l\'envoi : reçu dans la même synchronisation');
      // dossier renommé d'un côté, couleur de l'autre : même résultat partout
      await d2.page.evaluate(() => { const f = G('f1'); f.c = '#123456'; f.u = hlc(); persist() }); const s2 = during(e.srv, 'f1', () => true, async () => { await d1.page.evaluate(() => { const f = G('f1'); f.name = 'Renommé'; f.u = hlc(); persist() }); await H.sync1(d1) });
      await H.sync1(d2); s2(); await e.both(2); const nm = d => d.page.evaluate(() => G('f1').name + G('f1').c);
      t.ok(await nm(d1) === await nm(d2) && /^Renommé/.test(await nm(d1)), 'dossier modifié des deux côtés : même résultat partout', await nm(d1) + ' / ' + await nm(d2));
      await calm(t, e, 'autre paquet');
    });
    await cas('insistance', async (e, d1, d2) => {
      await add(d2, 'pD', 'C2'); const stop = during(e.srv, 'pD', has('C2'), async k => { await add(d1, 'pD', 'I' + k); await H.sync1(d1) }, 4);
      await H.sync1(d2); const k = stop(); await e.both(2);
      await each(t, e, 'pD', 'quatre croisements de suite : tout est gardé (' + k + ')', p => k === 4 && ['C2', 'I1', 'I2', 'I3', 'I4'].every(q => has(q)(p)));
      await same(t, e, 'insistance'); await calm(t, e, 'insistance');
    });
    await cas('serveur sans la fonction', async (e, d1, d2) => {
      let c = 0, old = 0; e.srv.before = async f => { if (f == 'revis_n_push2') c++; if (f == 'revis_n_push') old++ };
      await add(d1, 'pD', 'C1'); await H.sync(d1); await e.both(2); await add(d2, 'pD', 'C2'); await H.sync(d2); await e.both(2);
      await each(t, e, 'pD', 'serveur sans la nouvelle fonction : l\'ancien envoi marche', p => has('C1')(p) && has('C2')(p));
      t.ok(c <= 1 && old >= 2, 'la nouvelle fonction n\'est essayée qu\'une fois par appareil et par ouverture', c + ' ' + old); await same(t, e, 'ancien serveur'); await calm(t, e, 'ancien serveur');
    }, { cas: false });
  })(),
  (async () => {
    await cas('séance', async (e, d1, d2) => {
      await d2.page.evaluate(() => A.go('pD')); await d2.page.waitForTimeout(100);
      const note = () => d2.page.evaluate(() => { const c = deck.items[q[0]]; A.flip(); A.rate(2); return c.q });
      const q1 = await note(); const stop = during(e.srv, 'pD', () => true, async () => { await add(d1, 'pD', 'C3'); await H.sync1(d1) });
      await H.sync1(d2); const k = stop(); const q2 = await note(); await H.leave(d2); await e.both(3);
      await each(t, e, 'pD', 'ajout ailleurs pendant une séance : l\'ajout et les notes sont gardés (' + k + ')', p => k === 1 && has('C3')(p) && [q1, q2].every(x => p.items.find(i => i.q == x).n > 0));
      await same(t, e, 'séance'); await calm(t, e, 'séance');
    });
    // vraiment en même temps : trois appareils, délais aléatoires côté serveur
    await cas('tirages', async (e, d1, d2) => {
      const d3 = await e.mk('dev3'); e.all.push(d3); await e.both(2); let sd = 4242; const R = n => (sd = (sd * 1103515245 + 12345) % 2147483648) % n;
      e.srv.before = () => new Promise(r => setTimeout(r, R(90))); const want = new Set(), gone = new Set(), txt = {};
      await Promise.all([d1, d2, d3].map(async (d, i) => { for (let k = 0; k < 9; k++) { const q = 'T' + i + '-' + k; want.add(q); await add(d, 'pD', q);
        if (k % 3 == 1) { const z = 'Q' + (5 + i * 4 + (k / 3 | 0)); gone.add(z); await del(d, 'pD', z) } if (k % 3 == 2) { const z = 'Q' + (18 + i * 3 + (k / 3 | 0)); txt[z] = 'par ' + i + ' ' + k; await edit(d, 'pD', z, { a: txt[z] }) }
        await H.sync1(d); if (R(2)) await d.page.waitForTimeout(R(60)) } }));
      e.srv.before = null; await e.both(3); const bad = [];
      for (const [nm, p] of [...await all(e, 'pD'), ['appareil 3', await H.pack(d3, 'pD')]]) { const k = qs(p); [...want].filter(x => !k.includes(x)).forEach(x => bad.push(nm + ' manque ' + x)); [...gone].filter(x => k.includes(x)).forEach(x => bad.push(nm + ' revenue ' + x)); Object.keys(txt).forEach(x => { if ((p.items.find(i => i.q == x) || {}).a !== txt[x]) bad.push(nm + ' correction ' + x) }); if (dup(k)) bad.push(nm + ' doublon') }
      t.ok(!bad.length, 'trois appareils en même temps, 27 ajouts, 9 suppressions, 9 corrections : rien de perdu, rien ne revient', bad.slice(0, 8).join(' | '));
      t.ok(e.srv.log.some(x => x[0] == 'relire'), 'de vrais croisements ont eu lieu', String(e.srv.log.filter(x => x[0] == 'relire').length)); await same(t, e, 'tirages'); await calm(t, e, 'tirages');
    });
  })()]);
  return t;
}
module.exports = { run };
