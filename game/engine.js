// Saltlantern - rules. No drawing here: every action mutates plain JSON state
// and returns a list of things that happened, which ui.js plays back.
const COLS = 13, LANES = 5;

function rnd(run) { // seeded, stored in the save
  let t = (run.rs = (run.rs + 0x6D2B79F5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (run, a) => a[Math.floor(rnd(run) * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function shuffle(run, a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(run) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function weighted(run, rows) { let n = rnd(run) * rows.reduce((s, r) => s + r[0], 0); for (const r of rows) if ((n -= r[0]) < 0) return r; return rows[0]; }

// Everything passive adds up here: hero trait + charms.
function mod(run, key) {
  let v = HEROES[run.hero].mod[key] || 0;
  for (const c of run.charms) v += CHARMS[c].mod[key] || 0;
  return v;
}

function newRun(hero, depth = 0, seed = (Math.random() * 2 ** 31) | 0) {
  const h = HEROES[hero];
  const run = { v: 1, hero, depth, seed, rs: seed, hp: h.hp, max: h.hp, atk: h.atk, mag: h.mag, def: h.def, oilMax: h.oil,
    gold: 60, skills: Object.fromEntries(h.start.map(s => [s, 1])), charms: [], items: ['salve'], used: {}, seen: [], kills: 0, at: null, path: [] };
  run.boss = pick(run, BOSSES);
  run.map = makeMap(run);
  run.phase = { k: 'map' };
  return run;
}

function makeMap(run) {
  const nodes = {}; const id = (c, l) => c + '-' + l;
  const add = (c, l) => nodes[id(c, l)] ||= { id: id(c, l), c, l, to: [], j: [rnd(run) - .5, rnd(run) - .5] };
  const last = COLS - 1;
  const starts = shuffle(run, [0, 1, 2, 3, 4]).slice(0, 3); starts.push(pick(run, starts));
  for (let l of starts) for (let c = 0; c < last - 1; c++) {
    const a = add(c, l);
    const opts = [l - 1, l, l + 1].filter(n => n >= 0 && n < LANES &&
      !(n !== l && nodes[id(c, n)]?.to.includes(id(c + 1, l)))); // never cross an existing road
    l = pick(run, opts); add(c + 1, l);
    if (!a.to.includes(id(c + 1, l))) a.to.push(id(c + 1, l));
  }
  const all = Object.values(nodes);
  for (const n of all) if (n.c === last - 1) n.to = ['boss'];
  const parents = n => all.filter(p => p.to.includes(n.id));
  for (const n of all.sort((a, b) => a.c - b.c)) {
    if (n.c === 0) n.k = 'fight';
    else if (n.c === 6) n.k = 'treasure';
    else if (n.c === last - 1) n.k = 'rest';
    else {
      const rows = [[44, 'fight'], [24, 'event'], [11, 'shop']];
      if (n.c >= 3) rows.push([13, 'elite'], [n.c < last - 2 ? 12 : 0, 'rest']);
      const before = parents(n).map(p => p.k);
      n.k = weighted(run, rows.filter(r => r[1] === 'fight' || !before.includes(r[1])))[1];
    }
  }
  for (const [lo, hi] of [[2, 5], [7, 10]]) // always a shop in each half
    if (!all.some(n => n.k === 'shop' && n.c >= lo && n.c <= hi)) pick(run, all.filter(n => n.c >= lo && n.c <= hi)).k = 'shop';
  nodes.boss = { id: 'boss', c: last, l: 2, to: [], k: 'boss', j: [0, 0] };
  return nodes;
}
const zoneOf = c => c < 5 ? 0 : c < 9 ? 1 : 2;
const nextNodes = run => run.at ? run.map[run.at].to : Object.values(run.map).filter(n => n.c === 0).map(n => n.id);

function enterNode(run, id) {
  if (run.phase.k !== 'map' || !nextNodes(run).includes(id)) return false;
  const n = run.map[id]; run.at = id; run.path.push(id);
  const z = zoneOf(n.c);
  if (n.k === 'fight') startBattle(run, n.c < 2 ? pick(run, PACKS[0].slice(0, 4)) : pick(run, PACKS[z]), 'fight');
  else if (n.k === 'elite') startBattle(run, [Object.keys(FOES).find(f => FOES[f].elite && FOES[f].zone === z)], 'elite');
  else if (n.k === 'boss') startBattle(run, [run.boss], 'boss');
  else if (n.k === 'event') {
    let pool = Object.keys(EVENTS).filter(e => !run.seen.includes(e)); if (!pool.length) pool = Object.keys(EVENTS);
    const e = pick(run, pool); run.seen.push(e); run.phase = { k: 'event', id: e };
  }
  else if (n.k === 'treasure') run.phase = { k: 'treasure', opts: freeCharms(run, 3) };
  else if (n.k === 'shop') run.phase = { k: 'shop', stock: makeShop(run) };
  else run.phase = { k: 'rest' };
  return true;
}
const freeCharms = (run, n) => shuffle(run, Object.keys(CHARMS).filter(c => !run.charms.includes(c))).slice(0, n);
const learnable = run => Object.keys(SKILLS).filter(s => SKILLS[s].hero === run.hero && !run.skills[s]);
const honeable = run => Object.keys(run.skills).filter(s => run.skills[s] < 3);

// ---- Effects shared by boons, events, shops and rests. Returns notes for the player.
function applyFx(run, fx) {
  const notes = [];
  for (const [k, v] of Object.entries(fx || {})) {
    if (k === 'hp') { const was = run.hp; run.hp = clamp(run.hp + Math.round(run.max * v / 100), 1, run.max); notes.push(run.hp >= was ? `Healed ${run.hp - was}` : `Lost ${was - run.hp} health`); }
    if (k === 'maxhp') { run.max = Math.max(10, run.max + v); run.hp = clamp(run.hp + Math.max(0, v), 1, run.max); notes.push(`Maximum health ${v > 0 ? '+' : ''}${v}`); }
    if (k === 'atk' || k === 'mag' || k === 'def' || k === 'oilMax') { run[k] += v; notes.push(`${{ atk: 'Attack', mag: 'Magic', def: 'Defence', oilMax: 'Oil capacity' }[k]} +${v}`); }
    if (k === 'gold') { run.gold = Math.max(0, run.gold + v); notes.push(`${v > 0 ? '+' : ''}${v} coins`); }
    if (k === 'charm') { const c = freeCharms(run, 1)[0]; if (c) { run.charms.push(c); notes.push(`${CHARMS[c].n}: ${CHARMS[c].d}`); } else { run.gold += 50; notes.push('+50 coins'); } }
    if (k === 'item') for (let i = 0; i < v; i++) { const it = pick(run, Object.keys(ITEMS)); if (run.items.length < BAG) { run.items.push(it); notes.push(`Found ${ITEMS[it].n}`); } else { run.gold += 12; notes.push('Bag full, sold for 12 coins'); } }
    if (k === 'hone') { const s = pick(run, honeable(run)); if (s) { run.skills[s]++; notes.push(`${SKILLS[s].n} is now level ${run.skills[s]}`); } else { run.atk++; run.mag++; notes.push('Attack and Magic +1'); } }
    if (k === 'skill') { run.skills[v] = (run.skills[v] || 0) + 1; notes.push(`${SKILLS[v].n}, level ${run.skills[v]}`); }
  }
  return notes;
}

function chooseEvent(run, i) {
  const o = EVENTS[run.phase.id].opts[i];
  if (run.phase.done || (o.need && run.gold < o.need)) return false;
  if (o.fight) { startBattle(run, o.fight, 'fight'); return true; }
  const [fx, r] = o.roll ? weighted(run, o.roll).slice(1) : [o.fx, o.r];
  run.phase.done = { r, notes: applyFx(run, fx) };
  return true;
}
function takeCharm(run, id) { if (run.phase.opts?.includes(id)) { run.charms.push(id); toMap(run); return true; } return false; }
function toMap(run) { run.phase = { k: 'map' }; }
function rest(run, how, skill) {
  if (run.phase.k !== 'rest' || run.phase.done) return false;
  if (how === 'hone' && !honeable(run).includes(skill)) return false;
  run.phase.done = how === 'hone' ? applyFx(run, { skill }) : applyFx(run, { hp: 40 });
  return true;
}

function makeShop(run) {
  const off = 1 - mod(run, 'shopOff') / 100, out = [];
  const add = (k, id, p) => out.push({ k, id, price: Math.round(p * off) });
  for (const c of freeCharms(run, 3)) add('charm', c, 95 + Math.floor(rnd(run) * 25));
  for (const i of shuffle(run, Object.keys(ITEMS)).slice(0, 3)) add('item', i, ITEMS[i].price);
  const l = shuffle(run, learnable(run))[0]; if (l) add('skill', l, 70);
  const h = shuffle(run, honeable(run))[0]; if (h) add('skill', h, 60);
  add('heal', 'heal', 35);
  return out;
}
function buy(run, i) {
  const s = run.phase.stock?.[i];
  if (!s || s.sold || run.gold < s.price || (s.k === 'item' && run.items.length >= BAG) || (s.k === 'heal' && run.hp >= run.max)) return false;
  run.gold -= s.price; s.sold = true;
  if (s.k === 'charm') run.charms.push(s.id);
  if (s.k === 'item') run.items.push(s.id);
  if (s.k === 'skill') applyFx(run, { skill: s.id });
  if (s.k === 'heal') applyFx(run, { hp: 30 });
  return true;
}

// ---- Battle
function makeFoe(run, id, uid) {
  const f = FOES[id], col = run.map[run.at]?.c || 0, base = f.boss ? 0 : [0, 5, 9][f.zone];
  const grow = 1 + (f.boss ? 0 : Math.max(0, col - base) * .06);
  const hp = Math.round(f.hp * grow * (1 + run.depth * .05));
  return { id, uid, hp, max: hp, atk: f.atk * (f.boss ? 1 : 1 + Math.max(0, col - base) * .03) * (1 + run.depth * .035), poise: f.poise, broken: 0, ward: 0, st: {}, step: 0, last: -1 };
}
function startBattle(run, ids, kind) {
  const b = { kind, turn: 1, foes: ids.map((id, i) => makeFoe(run, id, i)), st: {}, ward: mod(run, 'startWard'),
    oil: Math.min(run.oilMax, 5 + mod(run, 'startOil')), over: null };
  if (mod(run, 'startThorns')) b.st.thorns = mod(run, 'startThorns');
  run.phase = { k: 'battle', b };
  b.foes.forEach(f => planMove(run, f));
}
function movesOf(f) { const d = FOES[f.id]; return d.late && f.hp <= f.max / 2 ? d.late : d.moves; }
function planMove(run, f) {
  const d = FOES[f.id], list = movesOf(f);
  if (d.boss) { const late = list === d.late; if (late && !f.late) { f.late = true; f.step = 0; } f.mv = f.step++ % list.length; }
  else { const w = list.map((m, i) => [i === f.last ? .35 : (m.k === 'heal' && f.hp === f.max ? .05 : 1), i]); f.mv = weighted(run, w)[1]; f.last = f.mv; }
  f.mlate = list === d.late;
}
const intentOf = f => (f.mlate ? FOES[f.id].late : FOES[f.id].moves)[f.mv];
function foeDamage(run, f, m, guard) {
  const b = run.phase.b;
  return f.atk * m.m * (1 + .2 * (f.st.rage || 0)) * (f.st.weak ? .7 : 1) * (b.st.frail ? 1.4 : 1) * (guard ? .4 : 1) * 20 / (20 + run.def);
}

function skillAt(id, lv = 1) { // a skill with its level worked in
  const s = SKILLS[id], k = 1 + .3 * (lv - 1), up = o => o && Object.fromEntries(Object.entries(o).map(([key, v]) =>
    [key, key === 'burn' ? v + lv - 1 : ['ward', 'heal', 'focus', 'thorns', 'regen'].includes(key) ? Math.round(v * k) : v]));
  return { ...s, id, lv, m: s.m && s.m * k, fx: up(s.fx), self: up(s.self) };
}
const STRIKE = run => ({ id: 'strike', n: 'Strike', el: HEROES[run.hero].strike, c: 0, m: 1, h: 1, t: 'one', stat: run.atk >= run.mag ? 'atk' : 'mag' });
const statOf = s => s.stat || (s.el === 'steel' ? 'atk' : 'mag');

// Average damage of one hit, before the critical roll. Used for both real hits and previews.
function hitPower(run, f, s) {
  const b = run.phase.b, d = FOES[f.id];
  let v = s.flat ?? run[statOf(s)] * s.m;
  if (s.sp === 'wardhit') v += b.ward;
  v *= 1 + mod(run, s.el + 'Pct') / 100;
  if (s.sp === 'surge') v *= 1 + .1 * (s.charge ?? Math.max(0, b.oil - s.c)); // charge = oil left after paying
  if (s.flat == null) v *= (1 + (b.st.focus || 0) / 100) * (b.st.weak ? .7 : 1);
  if (d.weak.includes(s.el)) v *= 1.3;
  if (f.broken) v *= 1.5 + mod(run, 'breakPct') / 100;
  if (f.st.frail) v *= 1.4;
  if (f.st.soak && s.el === 'storm') v *= 1.6;
  if (s.sp === 'soaked' && f.st.soak) v *= 2;
  if (s.sp === 'execute' && f.hp < f.max * .4) v *= 2;
  return v * 20 / (20 + d.def) + (s.sp === 'detonate' ? (f.st.burn || 0) * 4 : 0);
}

function act(run, a) { // a = {k:'strike'|'skill'|'item'|'guard', id, target}
  const b = run.phase.b, ev = [];
  if (run.phase.k !== 'battle' || b.over) return null;
  const live = () => b.foes.filter(f => f.hp > 0);
  let target = b.foes.find(f => f.uid === a.target && f.hp > 0) || live()[0];
  const snap = e => ev.push({ hp: run.hp, ward: b.ward, oil: b.oil, st: { ...b.st }, foes: b.foes.map(f => ({ hp: f.hp, ward: f.ward, poise: f.poise, broken: f.broken, st: { ...f.st } })), ...e });

  const hurtFoe = (f, v, e) => {
    const soaked = Math.min(f.ward, v); f.ward -= soaked; f.hp = Math.max(0, f.hp - (v - soaked));
    snap({ t: 'hit', uid: f.uid, v, ...e });
    if (f.hp <= 0) { run.kills++; snap({ t: 'die', uid: f.uid }); }
  };
  const hitFoe = (f, s) => {
    if (f.hp <= 0) return;
    const crit = s.flat == null && rnd(run) * 100 < HEROES[run.hero].crit + mod(run, 'crit');
    const weak = FOES[f.id].weak.includes(s.el);
    const v = Math.max(1, Math.round(hitPower(run, f, s) * (crit ? 1.6 + mod(run, 'critDmg') / 100 : 1) * (.93 + rnd(run) * .14)));
    if (s.sp === 'detonate') delete f.st.burn;
    if (!f.broken) f.poise = Math.max(0, f.poise - (weak ? 1 : 0) - (s.sp === 'shatter' ? 2 : 0));
    const broke = !f.broken && f.poise === 0; if (broke) f.broken = 2;
    hurtFoe(f, v, { crit, weak, el: s.el });
    const l = mod(run, 'leech'); if (l && s.flat == null) run.hp = Math.min(run.max, run.hp + Math.round(v * l / 100));
    if (f.hp > 0) {
      for (const [k, n] of Object.entries(s.fx || {})) f.st[k] = k === 'burn' ? (f.st.burn || 0) + n + mod(run, 'burnAdd') : Math.max(f.st[k] || 0, n);
      if (broke) snap({ t: 'break', uid: f.uid });
    }
  };
  const give = o => {
    for (const [k, v] of Object.entries(o)) {
      if (k === 'ward') b.ward += v;
      else if (k === 'heal') run.hp = Math.min(run.max, run.hp + Math.round(run.max * v / 100));
      else if (k === 'oil') b.oil = Math.min(run.oilMax, b.oil + v);
      else b.st[k] = (b.st[k] || 0) + v;
    }
    snap({ t: 'gain', o });
  };

  // Hero
  let guard = false;
  if (a.k === 'guard') { guard = true; snap({ t: 'say', who: 'hero', n: 'Guard', pose: 'guard' }); give({ oil: 2, ...(mod(run, 'guardWard') ? { ward: mod(run, 'guardWard') } : {}) }); }
  else {
    let s;
    if (a.k === 'item') {
      const i = run.items.indexOf(a.id); if (i < 0) return null;
      run.items.splice(i, 1); const it = ITEMS[a.id];
      s = { n: it.n, el: it.el, flat: it.dmg, h: 1, t: it.self ? 'self' : 'all', fx: it.fx, self: it.self, item: true };
    } else if (a.k === 'skill') {
      if (!run.skills[a.id]) return null; s = skillAt(a.id, run.skills[a.id]); if (b.oil < s.c) return null; b.oil -= s.c; s.charge = b.oil;
    } else s = STRIKE(run);
    snap({ t: 'say', who: 'hero', n: s.n, pose: s.t === 'self' || s.item ? 'cast' : statOf(s) === 'mag' ? 'cast' : 'strike', el: s.el, all: s.t === 'all', uid: target?.uid });
    if (s.t !== 'self') {
      for (let h = 0; h < s.h; h++) {
        if (s.t === 'all') live().forEach(f => hitFoe(f, s));
        else { if (target.hp <= 0) target = live()[0]; if (!target) break; hitFoe(target, s); }
      }
      if (!s.item) delete b.st.focus;
      if (s.sp === 'steal') { run.gold += 8; snap({ t: 'gain', o: { gold: 8 } }); }
      if (a.k === 'strike') { b.oil = Math.min(run.oilMax, b.oil + 1 + mod(run, 'strikeOil')); }
    }
    if (s.self) give(s.self);
  }
  if (!live().length) return win(run, ev, snap);

  // Hero's own ailments tick as the turn ends
  if (b.st.burn) { const v = b.st.burn; run.hp -= v; if (--b.st.burn <= 0) delete b.st.burn; snap({ t: 'hurt', v, el: 'flame', tick: 1 }); if (fallen(run, b, snap)) return ev; }
  for (const k of ['weak', 'frail']) if (b.st[k] && --b.st[k] <= 0) delete b.st[k];

  // Foes
  for (const f of b.foes) {
    if (f.hp <= 0) continue;
    if (f.broken === 2) { f.broken = 1; snap({ t: 'stun', uid: f.uid }); }
    else {
      if (f.broken === 1) { f.broken = 0; f.poise = FOES[f.id].poise; }
      const m = intentOf(f); f.ward = Math.floor(f.ward / 2);
      snap({ t: 'say', who: f.uid, n: m.n, el: m.el, k: m.k });
      if (m.k === 'hit') for (let h = 0; h < (m.h || 1) && f.hp > 0; h++) {
        if (rnd(run) * 100 < HEROES[run.hero].evade + mod(run, 'evade')) { snap({ t: 'miss' }); continue; }
        const v = Math.max(1, Math.round(foeDamage(run, f, m, guard) * (.92 + rnd(run) * .16)));
        const s = Math.min(b.ward, v); b.ward -= s; run.hp -= v - s;
        for (const [k, n] of Object.entries(m.fx || {})) b.st[k] = k === 'burn' ? (b.st.burn || 0) + n : Math.max(b.st[k] || 0, n);
        snap({ t: 'hurt', v: v - s, blocked: s, el: m.el || 'steel', guard });
        if (fallen(run, b, snap)) return ev;
        if (b.st.thorns) hurtFoe(f, b.st.thorns, { el: 'steel', tick: 1 });
      }
      if (m.k === 'ward') { f.ward += m.v; snap({ t: 'foegain', uid: f.uid, o: { ward: m.v } }); }
      if (m.k === 'rage') { f.st.rage = (f.st.rage || 0) + m.v; snap({ t: 'foegain', uid: f.uid, o: { rage: m.v } }); }
      if (m.k === 'heal') { f.hp = Math.min(f.max, f.hp + m.v); snap({ t: 'foegain', uid: f.uid, o: { heal: m.v } }); }
    }
    if (f.hp > 0 && f.st.burn) { const v = f.st.burn * 2; if (--f.st.burn <= 0) delete f.st.burn; hurtFoe(f, v, { el: 'flame', tick: 1 }); }
    for (const k of ['weak', 'frail', 'soak']) if (f.st[k] && --f.st[k] <= 0) delete f.st[k];
    if (f.hp > 0) planMove(run, f);
  }
  if (!live().length) return win(run, ev, snap);

  // Next turn
  b.turn++;
  if (!mod(run, 'wardKeep')) b.ward = Math.floor(b.ward / 2);
  b.oil = Math.min(run.oilMax, b.oil + 1 + mod(run, 'oilRegen'));
  if (b.st.regen) { run.hp = Math.min(run.max, run.hp + b.st.regen); if (--b.st.regen <= 0) delete b.st.regen; }
  snap({ t: 'turn' });
  return ev;
}
function fallen(run, b, snap) {
  if (run.hp > 0) return false;
  if (mod(run, 'revive') && !run.used.candle) { run.used.candle = true; run.hp = Math.round(run.max * .3); snap({ t: 'gain', o: { candle: 1 } }); return false; }
  run.hp = 0; b.over = 'lose'; snap({ t: 'lose' }); run.phase = { k: 'over', won: false, by: b.foes.find(f => f.hp > 0)?.id }; return true;
}
function win(run, ev, snap) {
  const b = run.phase.b, col = run.map[run.at].c; b.over = 'win'; snap({ t: 'win' });
  // Every win steadies you: a little healing and a little growth.
  run.max += 2; run.atk++; run.mag++;
  run.hp = Math.min(run.max, run.hp + 2 + Math.round(run.max * .08) + mod(run, 'healWin'));
  if (b.kind === 'boss') { run.phase = { k: 'over', won: true, by: run.boss }; return ev; }
  const gold = Math.round((b.kind === 'elite' ? 45 : 18 + col) * (.9 + rnd(run) * .3) * (1 + mod(run, 'goldPct') / 100));
  const got = applyFx(run, { gold, ...(b.kind === 'elite' ? { charm: 1 } : rnd(run) < .3 ? { item: 1 } : {}) });
  const opts = [];
  const l = shuffle(run, learnable(run)), h = shuffle(run, honeable(run)), s = shuffle(run, Object.keys(BOONS));
  if (l[0]) opts.push({ k: 'skill', id: l[0] });
  if (h[0]) opts.push({ k: 'skill', id: h[0] });
  while (opts.length < 3) opts.push({ k: 'boon', id: s.pop() });
  run.phase = { k: 'reward', got, opts };
  return ev;
}
function takeReward(run, i) {
  const o = run.phase.opts?.[i]; if (run.phase.k !== 'reward' || !o) return false;
  applyFx(run, o.k === 'skill' ? { skill: o.id } : BOONS[o.id].fx); toMap(run); return true;
}

// ---- Descriptions come from the numbers, so they cannot drift from the rules
function describe(id, lv = 1, run) {
  const s = skillAt(id, lv), out = [];
  if (s.m) out.push(`${run ? Math.round(run[statOf(s)] * s.m) : Math.round(s.m * 100) + '%'} ${ELEMENTS[s.el]} damage${s.h > 1 ? `, ${s.h} times` : ''}${s.t === 'all' ? ' to every foe' : ''}.`);
  if (s.sp) out.push(SPECIALS[s.sp]);
  const fx = Object.entries(s.fx || {}).map(([k, v]) => k === 'burn' ? `${v + (run ? mod(run, 'burnAdd') : 0)} Burn` : `${STATUS[k].n} (${v})`);
  if (fx.length) out.push(`Applies ${fx.join(' and ')}.`);
  const me = Object.entries(s.self || {}).map(([k, v]) => k === 'heal' ? `${v}% health` : k === 'oil' ? `${v} oil` : k === 'ward' ? `${v} Ward` : k === 'focus' ? `${v}% Focus` : `${v} ${STATUS[k].n}`);
  if (me.length) out.push(`Gain ${me.join(' and ')}.`);
  return out.join(' ');
}
