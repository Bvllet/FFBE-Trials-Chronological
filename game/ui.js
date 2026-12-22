// Saltlantern - drawing, input and playback. The rules live in engine.js.
{
const $ = s => document.querySelector(s), bar = $('#bar'), stage = $('#stage'), over = $('#over'), panel = $('#panel'), ctx = $('#view').getContext('2d');
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('saltlantern.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { v == null ? localStorage.removeItem('saltlantern.' + k) : localStorage.setItem('saltlantern.' + k, JSON.stringify(v)); } catch {} } };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const meta = { depth: 0, wins: 0, runs: 0, mute: false, fast: false, ...store.get('meta', {}) };
Sound.on = !meta.mute;
let run = store.get('run', null); if (run?.v !== 1) run = null;
let screen = 'title', chosen = 'wren', depth = Math.min(meta.depth, 5), busy = false, target = 0, view = null, honing = false, asking = false;
const save = () => store.set('run', run && run.phase.k !== 'over' ? run : null), saveMeta = () => store.set('meta', meta);
const img = k => `<img src="${icon(k)}" alt="">`;
const wait = ms => new Promise(r => setTimeout(r, ms * (meta.fast ? .45 : 1)));
const say = t => { $('#live').textContent = t; };
const act_ = {}; // named button handlers, called with the button's data-v

function card({ do: d, v = '', ic, n, d: text, em = '', off, on, key }) {
  return `<button class="card" data-do="${d}" data-v="${v}" ${key ? `data-key="${key}"` : ''} ${off ? 'disabled' : ''} ${on != null ? `aria-pressed="${on}"` : ''}>${img(ic)}<b>${n}</b><em>${em}</em><small>${text}</small></button>`;
}
const skillIcon = s => SKILLS[s].el || 'self';

// ---- Top bar
function drawBar() {
  if (screen === 'title') { bar.innerHTML = `<h2></h2>${soundBtns()}`; return; }
  const z = ZONES[zoneNow()], hp = view ? view.hp : run.hp;
  bar.innerHTML = `<h2>${z}</h2><span>${img('heal')}${hp}/${run.max}</span><span>${img('coin')}${run.gold}</span><span>${img('bag')}${run.items.length}/${BAG}</span>${soundBtns()}` +
    (asking ? `<button data-do="quit" data-v="yes">Yes, end this run</button><button data-do="quit" data-v="no">Keep going</button>` : run.phase.k !== 'over' ? `<button data-do="quit" data-v="ask">End run</button>` : '');
}
const soundBtns = () => `<button data-do="fast" aria-pressed="${meta.fast}">Speed ${meta.fast ? '2x' : '1x'}</button><button data-do="mute" aria-pressed="${!meta.mute}">Sound ${meta.mute ? 'off' : 'on'}</button>`;
const zoneNow = () => run?.at ? (run.phase.k === 'over' && run.phase.won ? 0 : zoneOf(run.map[run.at].c)) : 0;

// ---- Screens
function draw() {
  const key = document.activeElement?.dataset?.key || document.activeElement?.dataset?.do;
  if (screen !== 'title') screen = run.phase.k;
  Sound.zone(screen === 'title' ? 0 : zoneNow());
  stage.classList.toggle('off', screen === 'map');
  if (!busy) view = screen === 'battle' ? viewOf() : null;
  drawBar(); over.innerHTML = ''; SCREENS[screen]();
  if (key) (panel.querySelector(`[data-key="${key}"]`) || panel.querySelector(`[data-do="${key}"]`))?.focus({ preventScroll: true });
}
const HEROX = { wren: 36, osk: 98, ilse: 160, nell: 222, mott: 284 };
const SCREENS = {
  title() {
    const h = HEROES[chosen];
    over.innerHTML = `<div class="title"><h1>Saltlantern</h1><p>One traveller. One road across the drained sea.</p></div>` +
      Object.keys(HEROES).map(id => `<button class="pickhero" style="left:${HEROX[id] / 3.2}%" data-do="hero" data-v="${id}" aria-pressed="${id === chosen}" aria-label="${HEROES[id].n}, ${HEROES[id].job}"><span>${HEROES[id].n.split(' ')[0]}</span></button>`).join('');
    panel.innerHTML = (run ? `<div class="row"><button class="go" data-do="resume">Continue with ${HEROES[run.hero].n.split(' ')[0]}</button><span>Setting out with someone new ends that run.</span></div>` : '') +
      `<div class="pair"><div><h2>${h.n}, ${h.job}</h2><p class="lede">${h.bio} ${h.trait}</p>
      <div class="row"><button class="go ${run ? 'alt' : ''}" data-do="start">Set out</button>${meta.depth ? `<div class="row stepper"><button data-do="depth" data-v="-1" ${depth ? '' : 'disabled'} aria-label="Lower depth">-</button><b class="px">Depth ${depth}</b><button data-do="depth" data-v="1" ${depth < Math.min(5, meta.depth) ? '' : 'disabled'} aria-label="Raise depth">+</button><span>${depth ? `Foes have ${depth * 5}% more health and hit harder.` : 'The usual sea.'}</span></div>` : '<span>Reach the end to unlock deeper, harder seas.</span>'}</div></div><div><div class="tags"><span>${img('heal')}${h.hp} health</span><span>${img('steel')}${h.atk} attack</span><span>${img('boon')}${h.mag} magic</span><span>${img('ward')}${h.def} defence</span><span>${img('oil')}${h.oil} oil</span></div>
      <div class="grid">${h.start.map(s => `<div class="card">${img(skillIcon(s))}<b>${SKILLS[s].n}</b><em>${SKILLS[s].c}${img('oil')}</em><small>${describe(s)}</small></div>`).join('')}</div></div></div>`;
  },
  map() {
    const W = Math.max(900, panel.clientWidth), gap = (W - 180) / 12, next = nextNodes(run), here = run.at ? run.map[run.at].c : -1;
    const X = n => n.k === 'boss' ? W - 58 : 44 + n.c * gap + n.j[0] * 18, Y = n => n.k === 'boss' ? 196 : 74 + n.l * 62 + n.j[1] * 13;
    const names = { fight: 'Fight', elite: 'Strong foe', event: 'Unknown', shop: 'Shop', rest: 'Camp', treasure: 'Treasure', boss: FOES[run.boss].n };
    const all = Object.values(run.map), was = $('#chart')?.scrollLeft;
    panel.innerHTML = `<div id="chart" tabindex="-1"><div class="sheet" style="width:${W}px"><canvas width="590" height="186"></canvas><svg viewBox="0 0 ${W} 372" aria-hidden="true">${all.flatMap(n => n.to.map(t => { const m = run.map[t], i = run.path.indexOf(n.id), walked = i >= 0 && run.path[i + 1] === t, open = n.id === run.at; return `<path d="M${X(n)} ${Y(n)}Q${(X(n) + X(m)) / 2} ${(Y(n) + Y(m)) / 2 + n.j[0] * 16} ${X(m)} ${Y(m)}" fill="none" stroke="${walked || open ? '#b83a2e' : '#8a6a42'}" stroke-width="${walked || open ? 4 : 3}" ${walked ? '' : 'stroke-dasharray="7 7"'} opacity="${!walked && n.c < here ? .3 : 1}"/>`; })).join('')}</svg>
      ${ZONES.map((z, i) => `<h3 style="left:${[2.5, 38, 66][i]}%">${z}</h3>`).join('')}${all.map(n => { const on = next.includes(n.id), at = n.id === run.at; return `<button class="node ${n.k} ${on ? 'next' : at ? 'here' : n.c <= here ? 'past' : ''}" style="left:${X(n)}px;top:${Y(n)}px" data-do="go" data-v="${n.id}" ${on ? '' : 'disabled'} title="${names[n.k]}" aria-label="${names[n.k]}${on ? ', open' : at ? ', you are here' : ''}">${img(n.k)}</button>`; }).join('')}</div></div>
      <div class="tags">${['fight', 'elite', 'event', 'shop', 'rest', 'treasure'].map(k => `<span>${img(k)}${names[k]}</span>`).join('')}</div>
      <p class="lede">${run.at ? 'Choose where the road goes next.' : 'Choose where to step onto the causeway.'} At the far end waits <b>${FOES[run.boss].n}</b>, weak to ${FOES[run.boss].weak.map(w => ELEMENTS[w]).join(' and ')}.</p>${kit(true)}`;
    paintChart(panel.querySelector('canvas'));
    const c = $('#chart'); c.scrollLeft = was ?? 0; const nx = Math.max(...next.map(i => X(run.map[i]))); if (nx > c.scrollLeft + c.clientWidth - 90 || nx < c.scrollLeft + 90) c.scrollLeft = nx - c.clientWidth * .55;
  },
  battle() { hud(); battlePanel(); },
  reward() {
    const p = run.phase;
    panel.innerHTML = `<h2>The road is clear</h2><ul class="notes"><li>You steady yourself: health, Attack and Magic rise a little</li>${p.got.map(n => `<li>${n}</li>`).join('')}</ul><h3>Choose one lesson to keep</h3><div class="grid">${p.opts.map((o, i) => o.k === 'skill' ? skillCard(o.id, 'reward', i) : card({ do: 'reward', v: i, ic: 'boon', n: BOONS[o.id].n, d: BOONS[o.id].d })).join('')}</div>`;
  },
  treasure() {
    const o = run.phase.opts;
    panel.innerHTML = `<h2>A chest, still dry</h2><p class="lede">There is only room in your coat for one.</p><div class="grid">${o.map(c => card({ do: 'charm', v: c, ic: 'charm', n: CHARMS[c].n, d: CHARMS[c].d })).join('')}</div>${o.length ? '' : '<button class="go" data-do="leave">Move on</button>'}`;
  },
  shop() {
    panel.innerHTML = `<h2>Sluggard & Daughter, sundries</h2><p class="lede">"Take your time," says the snail. "I certainly do."</p><div class="grid">${run.phase.stock.map((s, i) => {
      const off = s.sold || run.gold < s.price || (s.k === 'item' && run.items.length >= BAG) || (s.k === 'heal' && run.hp >= run.max), em = s.sold ? 'Sold' : s.price + img('coin');
      const why = s.k === 'item' && !s.sold && run.items.length >= BAG ? ' Your bag is full.' : '';
      return s.k === 'skill' ? skillCard(s.id, 'buy', i, em, off, s.sold) : card({ do: 'buy', v: i, off, em, ...(s.k === 'charm' ? { ic: 'charm', ...CHARMS[s.id] } : s.k === 'item' ? { ic: 'bag', n: ITEMS[s.id].n, d: ITEMS[s.id].d + why } : { ic: 'heal', n: 'Hot Broth', d: 'Heal 30% of your health, right now.' }) }); }).join('')}</div><button class="go" data-do="leave">Back to the road</button>`;
  },
  rest() {
    const d = run.phase.done, hs = honeable(run);
    panel.innerHTML = d ? `<h2>The fire burns down</h2><ul class="notes">${d.map(n => `<li>${n}</li>`).join('')}</ul><button class="go" data-do="leave">Pack up</button>`
      : honing ? `<h2>Which skill will you practise?</h2><div class="grid">${hs.map(s => skillCard(s, 'hone', s)).join('')}</div><button class="go alt" data-do="honing">Back</button>`
      : `<h2>A dry place to camp</h2><p class="lede">There is time for one thing before the lamp needs filling.</p><div class="grid">${card({ do: 'sleep', ic: 'heal', n: 'Sleep', d: `Heal 40% of your health (${Math.min(run.max - run.hp, Math.round(run.max * .4))}).` })}${card({ do: 'honing', ic: 'steel', n: 'Practise', d: hs.length ? 'Raise one skill by a level.' : 'Every skill is already at its best.', off: !hs.length })}</div>`;
  },
  event() {
    const p = run.phase, e = EVENTS[p.id];
    panel.innerHTML = `<h2>${e.n}</h2>` + (p.done ? `<p class="lede">${p.done.r}</p><ul class="notes">${p.done.notes.map(n => `<li>${n}</li>`).join('')}</ul><button class="go" data-do="leave">Move on</button>`
      : `<p class="lede">${e.t}</p><div class="grid">${e.opts.map((o, i) => card({ do: 'choose', v: i, ic: o.fight ? 'fight' : 'event', n: o.t, d: hint(o), off: o.need && run.gold < o.need })).join('')}</div>`);
  },
  over() {
    const p = run.phase, n = FOES[p.by]?.n;
    panel.innerHTML = `<h2>${p.won ? 'The lamps are lit' : 'Your lantern goes out'}</h2><p class="lede">${p.won ? `${n} is quiet at last. Behind ${HEROES[run.hero].n.split(' ')[0]}, one by one, lights come on along the whole causeway.` : `${n} had the last word in the ${ZONES[zoneNow()]}. Somebody will find the lantern, and somebody will light it.`}</p>
      <div class="tags"><span>${img('fight')}${run.kills} ${run.kills === 1 ? 'foe' : 'foes'} beaten</span><span>${img('charm')}${run.charms.length} charms</span><span>${img('coin')}${run.gold} coins left</span><span>${img('boss')}Depth ${run.depth}</span></div>${p.won && p.unlocked ? `<p class="lede"><b>Depth ${p.unlocked} is now open.</b> The sea gets meaner, and so do you.</p>` : ''}
      <div class="row"><button class="go" data-do="again">Set out again</button><button class="go alt" data-do="title">Choose a traveller</button></div>${kit()}`;
  },
};
const ops = fx => Object.entries(fx || {}).map(([k, v]) => ({ hp: v > 0 ? `heal ${v}%` : `lose ${-v}% health`, gold: v > 0 ? `gain ${v} coins` : `pay ${-v} coins`, charm: 'gain a random charm', item: `find ${v} items`, hone: 'raise a random skill', maxhp: `${v > 0 ? '+' : ''}${v} maximum health` }[k] || `+${v} ${{ atk: 'Attack', mag: 'Magic', def: 'Defence', oilMax: 'oil capacity' }[k]}`)).join(', ');
const cap = s => s && s[0].toUpperCase() + s.slice(1) + '.';
function hint(o) {
  if (o.fight) return 'Start a fight.'; if (!o.roll) return cap(ops(o.fx)) || 'Nothing happens.';
  const n = o.roll.reduce((s, r) => s + r[0], 0); return o.roll.map(r => `${Math.round(r[0] / n * 100)}%: ${ops(r[1])}`).join('. ') + '.';
}
function skillCard(id, d, v, em, off, sold) {
  const have = run.skills[id] || 0, lv = Math.min(3, sold ? have : have + 1);
  return card({ do: d, v, off, ic: skillIcon(id), n: SKILLS[id].n, em: em ?? `${SKILLS[id].c}${img('oil')}`, d: `${have && !sold ? `Level ${have} to ${lv}` : have ? `Level ${have}` : 'New skill'}. ${describe(id, lv, run)}${em ? ` Costs ${SKILLS[id].c} oil.` : ''}` });
}
function kit(open) {
  const li = (ic, n, d) => `<li>${img(ic)}<span><b>${n}.</b> ${d}</span></li>`;
  return `<details ${open ? 'open' : ''}><summary>${HEROES[run.hero].n}'s kit</summary><div class="kit"><div><h3>Skills</h3><ul>${Object.entries(run.skills).map(([s, l]) => li(skillIcon(s), `${SKILLS[s].n}, level ${l}`, `${describe(s, l, run)} ${SKILLS[s].c} oil.`)).join('')}</ul></div>
    <div><h3>Charms</h3><ul>${run.charms.map(c => li('charm', CHARMS[c].n, CHARMS[c].d)).join('') || '<li><span></span><span>None yet. Strong foes and chests carry them.</span></li>'}</ul></div>
    <div><h3>Traveller</h3><ul>${li('self', HEROES[run.hero].job, HEROES[run.hero].trait)}<li>${img('steel')}<span>Attack ${run.atk}, Magic ${run.mag}, Defence ${run.def}, Oil ${run.oilMax}</span></li>${run.items.map(i => li('bag', ITEMS[i].n, ITEMS[i].d)).join('')}</ul></div></div></details>`;
}

function paintChart(cv) { // an inked sea chart: contour lines over paper, tinted by region
  const g = cv.getContext('2d'), W = cv.width, H = cv.height, im = g.createImageData(W, H), k = run.seed % 97;
  const f = (x, y) => Math.sin(x * .021 + k) + Math.sin(y * .043 - x * .012 + k * 2) + Math.sin((x + y) * .031 + k) * .7 + Math.sin(x * .07 + y * .05) * .25;
  const land = [['#dccf95', '#e6dba6'], ['#cfcaa4', '#dbd6b2'], ['#dfbf97', '#e8cda6']], sea = [['#b4cba6', '#bfd3ae'], ['#a3bfb8', '#b0cac0'], ['#cfa083', '#d8ac8d']];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = f(x, y), z = x + Math.sin(y * .08) * 7 < 214 ? 0 : x + Math.sin(y * .06 + 2) * 8 < 382 ? 1 : 2, d = BAYER[(y & 3) * 4 + (x & 3)] > .1 ? 1 : 0;
    let c = (v > .35 ? land : sea)[z][d];
    const edge = t => (v > t) !== (f(x + 1, y) > t) || (v > t) !== (f(x, y + 1) > t);
    if (edge(.35)) c = '#8a6a42'; else if ((x + y) % 3 && (edge(-.4) || edge(-1.1))) c = z === 2 ? '#b98467' : '#8fae9c'; else if (edge(1.2)) c = '#c0ab74';
    const [r, a, b] = hex(c); im.data.set([r, a, b, 255], (y * W + x) * 4);
  }
  g.putImageData(im, 0, 0);
}

// ---- Battle: "view" is what the player currently sees, advanced one event at a time
const viewOf = () => { const b = run.phase.b; return { b, hp: run.hp, ward: b.ward, oil: b.oil, st: { ...b.st }, foes: b.foes.map(f => ({ hp: f.hp, ward: f.ward, poise: f.poise, broken: f.broken, st: { ...f.st }, x: 0, flash: 0, gone: f.hp <= 0 ? 1 : 0, shake: 0 })), pose: '', x: 0, flash: 0, shake: 0, sparks: [], tint: null }; };
const SPOT = [[], [[96, 150]], [[56, 146], [134, 153]], [[34, 145], [92, 153], [150, 146]]];
const spot = i => { const n = view.b.foes.length, s = SPOT[n][i]; return FOES[view.b.foes[i].id].boss ? [92, 152] : s; };
const HX = 254, HY = 153;
function aim() { const l = view.b.foes.filter((f, i) => view.foes[i].hp > 0); if (!l.some(f => f.uid === target)) target = l[0]?.uid ?? 0; }

function hud() {
  aim();
  const guess = f => { const m = intentOf(f); if (f.broken === 2) return ['stun', 'Stunned']; return m.k === 'hit' ? [m.el || 'steel', Math.max(1, Math.round(foeDmgView(f, m))) + (m.h > 1 ? 'x' + m.h : '')] : [m.k, { ward: 'Ward', rage: 'Rage', heal: 'Mend' }[m.k]]; };
  over.querySelectorAll('.foe').forEach(e => e.remove());
  view.b.foes.forEach((f, i) => {
    const v = view.foes[i]; if (v.hp <= 0) return; const d = FOES[f.id], [x, y] = spot(i), h = FOE_ART[f.id][1], [ic, tx] = guess(f), w = Math.max(20, FOE_ART[f.id][0] / 3.2);
    over.insertAdjacentHTML('beforeend', `<button class="foe ${d.boss ? 'big' : ''}" style="left:${x / 3.2}%;width:${w}%" data-do="target" data-v="${f.uid}" aria-label="Target ${d.n}, ${v.hp} of ${f.max} health">${busy ? '' : `<span class="intent" style="top:${Math.max(1, (y - h - 19) / 1.8)}%">${img(ic)}${tx}</span>`}
      <span class="under"><span class="bar"><i style="width:${v.hp / f.max * 100}%"></i></span><span class="pips">${v.broken ? '<b>Broken</b>' : `<i></i>`.repeat(v.poise) + '<i class="off"></i>'.repeat(Math.max(0, d.poise - v.poise))}</span><span class="icons">${v.ward ? `<span>${img('ward')}${v.ward}</span>` : ''}${Object.entries(v.st).map(([k, n]) => `<span>${img(k)}${n}</span>`).join('')}</span></span></button>`);
  });
}
const foeDmgView = (f, m) => run.phase.k === 'battle' ? foeDamage(run, f, m) : 0;
function heroRow() {
  const st = Object.entries(view.st).map(([k, n]) => `<span title="${STATUS[k].d}">${img(k)}${STATUS[k].n} ${n}${k === 'focus' ? '%' : ''}</span>`).join('');
  return `<div class="hero"><h3>${HEROES[run.hero].n.split(' ')[0]}</h3><span class="bar" style="grid-column:2"><i style="width:${view.hp / run.max * 100}%"></i></span><span class="num">${view.hp}/${run.max}</span><h3>Oil</h3><span class="oil" role="img" aria-label="${view.oil} of ${run.oilMax} oil">${'<i></i>'.repeat(view.oil)}${'<i class="off"></i>'.repeat(Math.max(0, run.oilMax - view.oil))}</span><span class="num">${view.oil}/${run.oilMax}</span></div>${view.ward || st ? `<div class="tags">${view.ward ? `<span title="Absorbs damage">${img('ward')}Ward ${view.ward}</span>` : ''}${st}</div>` : ''}`;
}
function battlePanel() {
  if (busy) { const r = panel.querySelector('#hr'); if (r) { r.innerHTML = heroRow(); return; } }
  if (run.phase.k !== 'battle') return;
  aim(); const b = run.phase.b, f = b.foes.find(q => q.uid === target), d = FOES[f.id], m = intentOf(f);
  const est = s => { if (!s.m) return ''; const live = s.t === 'all' ? b.foes.filter(q => q.hp > 0) : [f]; const v = live.map(q => Math.round(hitPower(run, q, s))); return ` Deals ${s.h > 1 ? `${s.h}x${v[0]}` : [...new Set(v)].join('/')}.`; };
  const does = f.broken === 2 ? 'is stunned and will lose its turn' : m.k === 'hit' ? `will use ${m.n} for about ${Math.max(1, Math.round(foeDamage(run, f, m)))}${m.h > 1 ? `, ${m.h} times` : ''}${m.fx ? ` and apply ${Object.keys(m.fx).map(k => STATUS[k].n).join(' and ')}` : ''}` : { ward: `will put up ${m.v} Ward`, rage: 'will work up Rage', heal: `will heal ${m.v}` }[m.k];
  const strike = STRIKE(run), rows = [
    card({ do: 'act', v: 'strike', key: 'strike', ic: strike.el, n: 'Strike', em: '+' + (1 + mod(run, 'strikeOil')) + img('oil'), d: `${ELEMENTS[strike.el]} damage.${est(strike)}${d.weak.includes(strike.el) ? ' Weak spot!' : ''}` }),
    card({ do: 'act', v: 'guard', key: 'guard', ic: 'ward', n: 'Guard', em: '+2' + img('oil'), d: `Take 60% less damage this turn.${mod(run, 'guardWard') ? ` Gain ${mod(run, 'guardWard')} Ward.` : ''}` }),
    ...Object.entries(run.skills).map(([id, l]) => { const s = skillAt(id, l), extra = describe(id, l, run).replace(/^\d+ \w+ damage[^.]*\.\s*/, ''); return card({ do: 'act', v: 'skill:' + id, key: id, ic: skillIcon(id), n: s.n, em: s.c + img('oil'), off: b.oil < s.c, d: `${s.m ? `${ELEMENTS[s.el]}${s.t === 'all' ? ', all foes' : ''}.${est(s)}` : ''}${s.el && d.weak.includes(s.el) ? ' Weak spot!' : ''} ${extra}` }); }),
  ];
  const n = {}; run.items.forEach(i => n[i] = (n[i] || 0) + 1);
  panel.innerHTML = `<div id="hr" style="display:grid;gap:8px">${heroRow()}</div><p class="target"><b>${d.n}</b> (${f.hp}/${f.max}) ${does}. Weak to ${d.weak.map(w => ELEMENTS[w]).join(' and ')}: hit that ${f.broken ? 'while it is broken for extra damage' : `${f.poise} more ${f.poise === 1 ? 'time' : 'times'} to break it`}.</p><div class="grid two">${rows.join('')}</div>${run.items.length ? `<h3>Bag</h3><div class="grid two">${Object.entries(n).map(([i, c]) => card({ do: 'act', v: 'item:' + i, key: i, ic: 'bag', n: ITEMS[i].n, em: c > 1 ? 'x' + c : '', d: ITEMS[i].d })).join('')}</div>` : ''}`;
}

let stack = 0, stackAt = 0;
function float(x, y, t, cls = '') { const now = performance.now(); stack = now - stackAt < 420 ? stack + 1 : 0; stackAt = now; y -= (stack % 4) * 15; x += (stack % 2) * 14; const e = document.createElement('div'); e.className = 'float ' + cls; e.textContent = t; e.style.left = Math.max(6, Math.min(94, x / 3.2 + (Math.random() - .5) * 5)) + '%'; e.style.top = Math.max(5, y / 1.8) + '%'; over.append(e); setTimeout(() => e.remove(), 950); }
function call(t) { over.querySelector('.call')?.remove(); if (t) { const e = document.createElement('div'); e.className = 'call'; e.textContent = t; over.append(e); } }
const SPARK = { steel: ['#fffbe8', '#cbd6d6', '#ffce5c'], flame: ['#ffce5c', '#f79438', '#e0562a'], tide: ['#94cfdc', '#4589b4', '#e6f8e4'], storm: ['#fff6c2', '#ffce5c', '#94cfdc'], good: ['#a4d49a', '#fff6c2', '#5fa374'] };
function burst(x, y, el, n = 14) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = .4 + Math.random() * 1.7; view.sparks.push({ x, y, dx: Math.cos(a) * s, dy: el === 'tide' || el === 'steel' ? Math.sin(a) * s : -Math.abs(Math.sin(a) * s) - .2, g: el === 'flame' || el === 'good' ? -.02 : .07, life: 16 + Math.random() * 16, c: SPARK[el][i % 3], el }); } if (el === 'storm') view.bolt = { x, y, t: 9 }; }

async function perform(a) {
  if (busy || run.phase.k !== 'battle') return;
  const v0 = viewOf(), ev = act(run, a); if (!ev) return;
  save(); busy = true; view = v0; panel.querySelectorAll('button').forEach(b => b.disabled = true);
  const R0 = run, foeAt = u => { const i = view.b.foes.findIndex(f => f.uid === u); return [view.foes[i], ...spot(i), FOE_ART[view.b.foes[i].id][1]]; };
  for (const e of ev) {
    Object.assign(view, { hp: Math.max(0, e.hp), ward: e.ward, oil: e.oil, st: e.st }); e.foes.forEach((f, i) => Object.assign(view.foes[i], f));
    if (e.t === 'say' && e.who === 'hero') { call(e.n); say(e.n); view.pose = e.pose === 'strike' ? 'cast' : e.pose; await wait(150); if (e.pose === 'strike') { view.pose = 'strike'; view.x = e.all ? -46 : Math.min(-20, foeAt(e.uid)[1] + 62 - HX); Sound.fx('miss'); } await wait(130); }
    else if (e.t === 'say') { view.pose = view.pose === 'guard' ? 'guard' : ''; view.x = 0; hud(); await wait(170); const [f] = foeAt(e.who); call(e.n); f.x = e.k === 'hit' ? 18 : 0; await wait(200); setTimeout(() => f.x = 0, 260); }
    else if (e.t === 'hit') { const [f, x, y, h] = foeAt(e.uid); f.flash = 7; f.shake = 8; burst(x, y - h * .5, e.el, e.crit ? 26 : 14); Sound.fx(e.el); float(x, y - h * .8, e.v, e.crit ? 'crit' : e.weak ? 'weak' : ''); if (e.crit && !calm.matches) view.shake = 7; if (e.weak && !e.tick) float(x, y - h * .8, 'Weak', 'small weak'); hud(); await wait(e.tick ? 260 : 190); }
    else if (e.t === 'break') { const [f, x, y, h] = foeAt(e.uid); Sound.fx('brk'); float(x, y - h * .5, 'Break!', 'crit'); burst(x, y - h * .5, 'steel', 30); if (!calm.matches) view.shake = 9; hud(); await wait(420); }
    else if (e.t === 'die') { const [f] = foeAt(e.uid); f.gone = .01; Sound.fx('die'); hud(); await wait(380); }
    else if (e.t === 'hurt') { view.flash = e.v ? 7 : 0; view.shake = e.v && !calm.matches ? 6 : 0; if (e.blocked) float(HX, HY - 66, `Ward ${e.blocked}`, 'small block'); if (e.v) float(HX, HY - 48, e.v, ''); Sound.fx(e.v ? 'hurt' : 'block'); burst(HX, HY - 28, e.el, 10); await wait(230); }
    else if (e.t === 'miss') { float(HX, HY - 50, 'Dodged', 'small good'); Sound.fx('miss'); await wait(230); }
    else if (e.t === 'gain') { const t = Object.entries(e.o).map(([k, v]) => k === 'ward' ? `+${v} Ward` : k === 'heal' ? `+${v}% health` : k === 'oil' ? `+${v} oil` : k === 'gold' ? `+${v} coins` : k === 'candle' ? 'The candle holds!' : `${STATUS[k].n} ${v}`); if (view.pose !== 'strike') burst(HX, HY - 24, 'good', 12); t.forEach((x, i) => float(HX, HY - 46 - i * 14, x, 'small good')); Sound.fx(e.o.gold ? 'coin' : 'gain'); await wait(330); }
    else if (e.t === 'foegain') { const [f, x, y, h] = foeAt(e.uid); float(x, y - h * .8, e.o.ward ? `+${e.o.ward} Ward` : e.o.heal ? `+${e.o.heal}` : 'Rage up', 'small block'); burst(x, y - h * .4, 'good', 10); Sound.fx('gain'); hud(); await wait(330); }
    else if (e.t === 'stun') { const [f, x, y, h] = foeAt(e.uid); call('Too shaken to act'); float(x, y - h * .8, 'Stunned', 'small block'); await wait(360); }
    else if (e.t === 'win') { view.pose = 'cast'; view.x = 0; call(''); Sound.fx('win'); hud(); battlePanel(); await wait(900); }
    else if (e.t === 'lose') { view.pose = 'down'; view.x = 0; call(''); Sound.fx('lose'); battlePanel(); await wait(1500); }
    battlePanel(); drawBar();
    if (run !== R0) { busy = false; return; } // run was ended mid-animation
  }
  await wait(120); call(''); busy = false;
  if (run.phase.k === 'over') finish(); draw();
}
function finish() {
  meta.runs++; if (run.phase.won) { meta.wins++; const d = Math.min(5, run.depth + 1); if (d > meta.depth) { meta.depth = d; run.phase.unlocked = d; } }
  saveMeta(); store.set('run', null);
}
function begin(hero) { run = newRun(hero, depth); screen = 'map'; save(); draw(); scrollTo(0, 0); }

Object.assign(act_, {
  hero: v => { chosen = v; draw(); }, depth: v => { depth += +v; draw(); }, start: () => begin(chosen), again: () => { chosen = run.hero; depth = Math.min(depth, meta.depth); begin(chosen); }, resume: () => { screen = 'map'; draw(); scrollTo(0, 0); },
  title: () => { run = null; screen = 'title'; draw(); },
  go: async v => { if (!enterNode(run, v)) return; save(); draw(); scrollTo(0, 0); intro(); },
  target: v => { if (busy) return; target = +v; battlePanel(); }, act: v => { const [k, id] = v.split(':'); perform({ k, id, target }); },
  reward: v => { takeReward(run, +v); Sound.fx('gain'); save(); draw(); scrollTo(0, 0); }, charm: v => { takeCharm(run, v); Sound.fx('gain'); save(); draw(); },
  buy: v => { if (buy(run, +v)) Sound.fx('coin'); save(); draw(); }, leave: () => { honing = false; toMap(run); save(); draw(); scrollTo(0, 0); },
  sleep: () => { rest(run, 'heal'); Sound.fx('gain'); save(); draw(); }, honing: () => { honing = !honing; draw(); }, hone: v => { if (rest(run, 'hone', v)) Sound.fx('gain'); honing = false; save(); draw(); },
  choose: v => { chooseEvent(run, +v); save(); draw(); if (run.phase.k === 'battle') intro(); },
  quit: v => { if (v === 'ask') { asking = true; drawBar(); } else { asking = false; if (v === 'yes') { run = null; screen = 'title'; save(); draw(); } else drawBar(); } },
  mute: () => { meta.mute = !meta.mute; Sound.on = !meta.mute; saveMeta(); drawBar(); }, fast: () => { meta.fast = !meta.fast; saveMeta(); drawBar(); },
});
function intro() { const b = run.phase.b; if (run.phase.k !== 'battle') return; target = 0; if (b.kind === 'boss') { call(FOES[run.boss].n); say(FOES[run.boss].intro); const p = document.createElement('p'); p.className = 'lede'; p.textContent = FOES[run.boss].intro; panel.prepend(p); setTimeout(() => { if (!busy) call(''); }, 2600); } }
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (!b || b.disabled) return; Sound.wake(); if (b.dataset.do !== 'act') Sound.fx('tap'); act_[b.dataset.do](b.dataset.v); });
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || screen !== 'battle' || busy) return;
  if (/^[1-9]$/.test(e.key)) { const b = panel.querySelectorAll('[data-do=act]')[e.key - 1]; if (b && !b.disabled) b.click(); }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const l = run.phase.b.foes.filter(f => f.hp > 0), i = l.findIndex(f => f.uid === target); target = l[(i + (e.key === 'ArrowRight' ? 1 : l.length - 1)) % l.length].uid; battlePanel(); e.preventDefault(); }
});

// ---- The scene, redrawn every frame at 320x180
const white = document.createElement('canvas'), wx = white.getContext('2d');
function sprite(a, x, y, o = {}) {
  x = Math.round(x - a.width / 2); y = Math.round(y - a.height); ctx.globalAlpha = o.alpha ?? 1;
  if (o.rot) { ctx.save(); ctx.translate(x + a.width / 2, y + a.height - 8); ctx.rotate(o.rot); ctx.drawImage(a, -a.width / 2, -a.height + 14); ctx.restore(); } else ctx.drawImage(a, x, y);
  if (o.flash) { white.width = a.width; white.height = a.height; wx.drawImage(a, 0, 0); wx.globalCompositeOperation = 'source-in'; wx.fillStyle = '#fff8e0'; wx.fillRect(0, 0, a.width, a.height); ctx.globalAlpha = .8; ctx.drawImage(white, x, y); }
  ctx.globalAlpha = 1;
}
function shadow(x, y, w) { ctx.fillStyle = 'rgba(12,8,20,.45)'; for (let j = -2; j <= 2; j++) { const k = w * Math.sqrt(1 - (j / 3) ** 2); ctx.fillRect(Math.round(x - k), y + j, Math.round(k * 2), 1); } }
let last = 0;
function frame(t) {
  requestAnimationFrame(frame); if (screen === 'map' || t - last < 30) return; last = t;
  const beat = calm.matches ? 0 : Math.floor(t / 520) % 2, half = calm.matches ? 0 : Math.floor(t / 640) % 2;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (view?.shake > 0) { view.shake--; ctx.translate((Math.random() * 5 - 2) | 0, (Math.random() * 3 - 1) | 0); }
  ctx.drawImage(paintScene(screen === 'title' ? 0 : zoneNow()), 0, 0);
  if (screen === 'title') { for (const h in HEROES) { const on = h === chosen, x = HEROX[h]; shadow(x, 161, 17); if (on) { ctx.fillStyle = '#ffce5c'; const y = 94 + (beat ? 1 : 0); for (let i = 0; i < 4; i++) ctx.fillRect(x - 3 + i, y + i, 7 - i * 2, 1); } sprite(heroArt(h, on ? 'idle' + beat : 'idle0'), x, on ? 163 : 162); } return; }
  if (!view) { // travelling scenes
    const p = run.phase.k; shadow(214, 154, 17); if (PROP_ART[p]) { shadow(110, 153, 24); sprite(propArt(p, half), 110, 155); }
    if (p === 'over' && !run.phase.won) sprite(heroArt(run.hero, HAS_DOWN[run.hero] ? 'down' : 'idle0'), 214, 156, { rot: HAS_DOWN[run.hero] ? 0 : 1.5 }); else sprite(heroArt(run.hero, p === 'reward' || p === 'over' ? 'cast' : 'idle' + beat), 214, 155); return;
  }
  view.b.foes.forEach((f, i) => {
    const v = view.foes[i], [x, y] = spot(i), a = foeArt(f.id, half ^ (i & 1)); if (v.gone >= 1) return; if (v.gone) v.gone = Math.min(1, v.gone + .07);
    const ox = v.x * (calm.matches ? 0 : 1) + (v.shake > 0 && !calm.matches ? (v.shake-- % 2 ? 2 : -2) : 0); v.at = (v.at ?? 0) + (ox - (v.at ?? 0)) * .5;
    shadow(x, y - 1, FOES[f.id].w / 2.4); sprite(a, x + v.at, y + (v.broken ? 1 : 0), { flash: v.flash > 0 && v.flash--, alpha: 1 - v.gone });
    if (f.uid === target && !v.gone && !busy) { ctx.fillStyle = '#ffce5c'; const k = FOES[f.id].w / 2 + 3 + beat; for (const s of [-1, 1]) for (let j = 0; j < 4; j++) ctx.fillRect(Math.round(x + s * (k + j) - (s < 0 ? 0 : 0)), y - 4 - j, 1, 1 + j * 2); }
  });
  view.at = (view.at ?? 0) + (view.x - (view.at ?? 0)) * (calm.matches ? 1 : .45); const hx = HX + view.at;
  shadow(hx, HY - 1, 17); const down = view.pose === 'down', pose = down ? (HAS_DOWN[run.hero] ? 'down' : 'idle0') : view.pose || 'idle' + beat;
  sprite(heroArt(run.hero, pose), hx, HY, { flash: view.flash > 0 && view.flash--, rot: down && !HAS_DOWN[run.hero] ? 1.5 : 0 });
  if (view.ward > 0 && view.pose !== 'down') { ctx.fillStyle = '#94cfdc'; for (let a = -1.1; a < 1.1; a += .09) if ((Math.round(a * 11) + beat) % 3) ctx.fillRect(Math.round(hx - Math.cos(a) * 33), Math.round(HY - 28 + Math.sin(a) * 32), 1, 2); }
  if (view.bolt) { const b = view.bolt; let x = b.x + 10; ctx.fillStyle = b.t % 3 ? '#fff6c2' : '#94cfdc'; for (let y = 0; y < b.y; y += 3) { x += (Math.random() - .5) * 9 + (b.x - x) * .12; ctx.fillRect(Math.round(x), y, 2, 4); } if (--b.t <= 0) view.bolt = null; }
  view.sparks = view.sparks.filter(s => { s.x += s.dx; s.y += s.dy; s.dy += s.g; ctx.fillStyle = s.c; const z = s.life > 14 ? 2 : 1; ctx.fillRect(Math.round(s.x), Math.round(s.y), z, z); return --s.life > 0; });
}
draw(); requestAnimationFrame(frame);
}
