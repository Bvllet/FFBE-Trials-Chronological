// node game/test.mjs [runs]  - plays full runs with a simple bot: checks rules hold and prints win rates.
import fs from 'node:fs'; import vm from 'node:vm'; import assert from 'node:assert';
const dir = new URL('.', import.meta.url);
const G = vm.runInNewContext(['data.js', 'engine.js'].map(f => fs.readFileSync(new URL(f, dir), 'utf8')).join('\n') +
  ';({HEROES,SKILLS,FOES,ITEMS,CHARMS,newRun,act,nextNodes,enterNode,takeReward,takeCharm,toMap,rest,buy,chooseEvent,EVENTS,hitPower,skillAt,STRIKE,intentOf,foeDamage,honeable,describe,mod})', { Math, Object, console });
const N = +process.argv[2] || 300;

function botAct(run) {
  const b = run.phase.b, live = b.foes.filter(f => f.hp > 0);
  const incoming = live.reduce((s, f) => { const m = G.intentOf(f); return s + (f.broken !== 2 && m.k === 'hit' ? G.foeDamage(run, f, m) * (m.h || 1) : 0); }, 0);
  if (run.hp < run.max * .4 && run.items.includes('salve')) return { k: 'item', id: 'salve' };
  if (b.kind !== 'fight') { const i = run.items.find(i => i !== 'salve' && !(i === 'flask' && b.oil > 4)); if (i) return { k: 'item', id: i }; }
  let best = { v: -1 };
  const opts = [G.STRIKE(run), ...Object.keys(run.skills).map(s => G.skillAt(s, run.skills[s])).filter(s => s.c <= b.oil)];
  for (const s of opts) for (const f of s.t === 'one' ? live : [live[0]]) {
    let v = 0;
    if (s.m) for (const t of s.t === 'all' ? live : [f]) {
      const p = G.hitPower(run, t, s) * s.h; v += Math.min(p, t.hp) + (p >= t.hp ? 14 : 0) + (G.FOES[t.id].weak.includes(s.el) && !t.broken ? 4 * s.h : 0);
      if (s.fx) v += (s.fx.burn || 0) * 4 + (s.fx.weak && !t.st.weak ? 6 : 0) + (s.fx.frail && !t.st.frail ? 6 : 0) + (s.fx.soak && !t.st.soak ? 4 : 0);
    }
    if (s.self) v += Math.min(s.self.ward || 0, Math.max(0, incoming - b.ward)) * 1.2 + (s.self.heal ? Math.min(run.max - run.hp, run.max * s.self.heal / 100) : 0) + (b.st.focus ? 0 : (s.self.focus || 0) * .15) + (s.self.regen || 0) * 1.5;
    v -= s.c * 1.5;
    if (v > best.v) best = { v, a: s.id === 'strike' ? { k: 'strike', target: f.uid } : { k: 'skill', id: s.id, target: f.uid } };
  }
  if (b.turn % 4 && incoming - b.ward > run.max * .22 && best.v < incoming * .6 + 6) return { k: 'guard' };
  return best.a;
}
function play(hero, seed, depth = 0) {
  let run = G.newRun(hero, depth, seed), guard = 0, turns = 0;
  while (run.phase.k !== 'over') {
    assert(++guard < 5000, 'run never ended');
    const p = run.phase;
    if (p.k === 'map') { const o = G.nextNodes(run); assert(o.length, 'dead end'); const w = { rest: run.hp < run.max * .6 ? 9 : 2, elite: run.hp > run.max * .75 ? 4 : -5, shop: run.gold > 90 ? 6 : 1, event: 3, fight: 3, treasure: 5, boss: 1 };
      assert(G.enterNode(run, o.slice().sort((a, b) => w[run.map[b].k] - w[run.map[a].k])[0])); }
    else if (p.k === 'battle') { turns++; const ev = G.act(run, botAct(run)); assert(ev?.length); assert(Number.isFinite(run.hp) && run.hp <= run.max && run.hp >= 0); for (const f of p.b.foes) assert(f.hp >= 0 && Number.isInteger(f.hp)); }
    else if (p.k === 'reward') G.takeReward(run, p.opts.length > 1 ? seed % 2 && p.opts[1].k === 'skill' ? 1 : guard % 3 : 0);
    else if (p.k === 'treasure') p.opts.length ? G.takeCharm(run, p.opts[0]) : G.toMap(run);
    else if (p.k === 'shop') { p.stock.forEach((s, i) => G.buy(run, i)); assert(run.gold >= 0); G.toMap(run); }
    else if (p.k === 'rest') { const h = G.honeable(run)[0]; run.hp < run.max * .65 || !h ? G.rest(run, 'heal') : G.rest(run, 'hone', h); G.toMap(run); }
    else if (p.k === 'event') { const os = G.EVENTS[p.id].opts; for (let i = 0; !p.done && run.phase === p; i++) G.chooseEvent(run, (seed + i) % os.length); if (run.phase === p) G.toMap(run); }
    run = JSON.parse(JSON.stringify(run)); // the save must survive a round trip at any moment
  }
  return { won: run.phase.won, col: run.map[run.at].c, by: run.phase.by, turns };
}
for (const s in G.SKILLS) assert(G.describe(s, 3).length > 5 && !/undefined|NaN/.test(G.describe(s, 3)), s);
for (const depth of [0, 5]) for (const h in G.HEROES) {
  const r = Array.from({ length: N }, (_, i) => play(h, i * 7919 + 1, depth)), by = {};
  r.filter(x => !x.won).forEach(x => by[x.by] = (by[x.by] || 0) + 1);
  console.log(`depth ${depth} ${h.padEnd(5)} wins ${(r.filter(x => x.won).length / N * 100).toFixed(0)}%  reach boss ${(r.filter(x => x.col === 12).length / N * 100).toFixed(0)}%  turns ${(r.reduce((s, x) => s + x.turns, 0) / N).toFixed(0)}  `, Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 6).map(x => x.join(' ')).join(', '));
}
console.log('ok');
