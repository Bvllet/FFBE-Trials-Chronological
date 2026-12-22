// Saltlantern - all game content. Add heroes, skills, foes, charms and events here;
// the engine and the on-screen descriptions both read these tables.
const ELEMENTS = { steel: 'Steel', flame: 'Flame', tide: 'Tide', storm: 'Storm' };

const STATUS = {
  burn:  { n: 'Burn',    d: 'Loses health each turn, then burns one lower.' },
  soak:  { n: 'Soaked',  d: 'Storm hits deal 60% more.' },
  frail: { n: 'Frail',   d: 'Takes 40% more damage.' },
  weak:  { n: 'Weak',    d: 'Deals 30% less damage.' },
  focus: { n: 'Focus',   d: 'The next attack deals that much more.' },
  thorns:{ n: 'Thorns',  d: 'Attackers take this much damage.' },
  regen: { n: 'Mending', d: 'Heals each turn, then drops by one.' },
  rage:  { n: 'Rage',    d: 'Deals 20% more damage per stack.' },
};

// m = power, h = hits, c = oil cost, t = target (one / all / self)
// fx = put on the foe, self = given to the hero, sp = special rule (see SPECIALS)
const SPECIALS = {
  detonate: 'Consumes Burn for 4 extra damage per stack.',
  wardhit:  'Adds your Ward to the damage.',
  execute:  'Double damage to foes under 40% health.',
  soaked:   'Double damage to Soaked foes.',
  steal:    'Takes 8 coins.',
  surge:    'Hits 10% harder for each oil left over.',
  shatter:  'Chips 2 extra poise.',
};
const SKILLS = {
  // Wren, the Lamplighter
  wickcut:   { n: 'Wick Cut',      hero: 'wren', el: 'flame', c: 2, m: 1.15, h: 1, t: 'one', fx: { burn: 2 }, stat: 'atk' },
  hooksweep: { n: 'Hook Sweep',    hero: 'wren', el: 'steel', c: 3, m: 0.95, h: 1, t: 'all' },
  flare:     { n: 'Flare',         hero: 'wren', el: 'flame', c: 4, m: 0.9,  h: 1, t: 'all', fx: { burn: 3 } },
  snuff:     { n: 'Snuff Out',     hero: 'wren', el: 'flame', c: 4, m: 1.3,  h: 1, t: 'one', sp: 'detonate' },
  trimwick:  { n: 'Trim the Wick', hero: 'wren', c: 1, t: 'self', self: { focus: 60, oil: 2 } },
  glasswall: { n: 'Lantern Glass', hero: 'wren', c: 3, t: 'self', self: { ward: 16, thorns: 4 } },
  longnight: { n: 'Longest Night', hero: 'wren', el: 'flame', c: 7, m: 0.85, h: 4, t: 'one', fx: { burn: 1 } },
  // Nell, the Machinamancer
  sparkbolt: { n: 'Spark Command', hero: 'nell', el: 'storm', c: 2, m: 1.15, h: 1, t: 'one', sp: 'surge' },
  drone:     { n: 'Sentry Drone',  hero: 'nell', c: 3, t: 'self', self: { thorns: 6, ward: 8 } },
  overclock: { n: 'Overclock',     hero: 'nell', c: 1, t: 'self', self: { focus: 60, oil: 2 } },
  sawswarm:  { n: 'Saw Swarm',     hero: 'nell', el: 'steel', c: 4, m: 0.45, h: 4, t: 'one' },
  virus:     { n: 'Bad Signal',    hero: 'nell', el: 'storm', c: 3, m: 0.6,  h: 1, t: 'all', fx: { weak: 2, frail: 2 } },
  repair:    { n: 'Repair Cycle',  hero: 'nell', c: 3, t: 'self', self: { regen: 6, ward: 6 } },
  crash:     { n: 'System Crash',  hero: 'nell', el: 'storm', c: 6, m: 1.1,  h: 1, t: 'all', sp: 'surge' },
  // Osk, the Bellguard
  toll:      { n: 'Toll',          hero: 'osk', el: 'steel', c: 2, m: 1.25, h: 1, t: 'one', sp: 'shatter' },
  brace:     { n: 'Brace',         hero: 'osk', c: 2, t: 'self', self: { ward: 14 } },
  undertow:  { n: 'Undertow',      hero: 'osk', el: 'tide', c: 3, m: 0.9, h: 1, t: 'all', fx: { weak: 2 }, stat: 'atk' },
  breakhull: { n: 'Hullbreaker',   hero: 'osk', el: 'steel', c: 4, m: 1.2, h: 1, t: 'one', sp: 'wardhit' },
  rivets:    { n: 'Hot Rivets',    hero: 'osk', el: 'flame', c: 3, m: 0.6, h: 3, t: 'one', fx: { burn: 1 }, stat: 'atk' },
  deepbreath:{ n: 'Deep Breath',   hero: 'osk', c: 4, t: 'self', self: { heal: 18, ward: 8 } },
  carillon:  { n: 'Carillon',      hero: 'osk', el: 'storm', c: 6, m: 1.5, h: 1, t: 'all', fx: { frail: 2 }, stat: 'atk' },
  // Ilse, the Tidereader
  rill:      { n: 'Rill',          hero: 'ilse', el: 'tide',  c: 2, m: 1.15, h: 1, t: 'one', fx: { soak: 3 } },
  spark:     { n: 'Spark Shell',   hero: 'ilse', el: 'storm', c: 2, m: 1.3,  h: 1, t: 'one' },
  breaker:   { n: 'Breaker Wave',  hero: 'ilse', el: 'tide',  c: 4, m: 1.0,  h: 1, t: 'all', fx: { soak: 3 } },
  forked:    { n: 'Forked Sky',    hero: 'ilse', el: 'storm', c: 5, m: 1.05, h: 1, t: 'all', sp: 'soaked' },
  slack:     { n: 'Slack Water',   hero: 'ilse', c: 3, t: 'self', self: { ward: 12, regen: 5 } },
  boil:      { n: 'Boil',          hero: 'ilse', el: 'flame', c: 3, m: 0.9,  h: 1, t: 'one', fx: { burn: 4 } },
  springtide:{ n: 'Spring Tide',   hero: 'ilse', el: 'tide',  c: 7, m: 2.6,  h: 1, t: 'one', fx: { weak: 2, soak: 3 } },
  // Mott, the Courier
  twinhooks: { n: 'Twin Hooks',    hero: 'mott', el: 'steel', c: 2, m: 0.7,  h: 2, t: 'one' },
  pilfer:    { n: 'Pilfer',        hero: 'mott', el: 'steel', c: 2, m: 0.9,  h: 1, t: 'one', sp: 'steal', fx: { frail: 2 } },
  static:    { n: 'Static Fur',    hero: 'mott', el: 'storm', c: 3, m: 0.5,  h: 3, t: 'one', stat: 'atk' },
  wetwork:   { n: 'Last Delivery', hero: 'mott', el: 'steel', c: 4, m: 1.4,  h: 1, t: 'one', sp: 'execute' },
  smoke:     { n: 'Lamp Smoke',    hero: 'mott', el: 'flame', c: 3, m: 0.6,  h: 1, t: 'all', fx: { weak: 2, burn: 1 }, stat: 'atk' },
  secondwind:{ n: 'Second Wind',   hero: 'mott', c: 2, t: 'self', self: { focus: 50, regen: 3 } },
  flurry:    { n: 'Whole Mailbag', hero: 'mott', el: 'steel', c: 6, m: 0.55, h: 6, t: 'one' },
};

const HEROES = {
  wren: { n: 'Wren Tallow', job: 'Lamplighter', hp: 74, atk: 12, mag: 12, def: 5, oil: 9, crit: 6, evade: 5,
    start: ['wickcut', 'hooksweep'], strike: 'steel', mod: { burnAdd: 1 },
    trait: 'Any Burn Wren lights is one stack stronger.',
    bio: 'Keeps the causeway lamps. Sets foes alight and lets time do the work.' },
  osk: { n: 'Osk Barrow', job: 'Bellguard', hp: 92, atk: 12, mag: 7, def: 8, oil: 8, crit: 4, evade: 0,
    start: ['toll', 'brace'], strike: 'steel', mod: { startWard: 8, wardKeep: 1 },
    trait: 'Begins each fight with 8 Ward, and Ward never fades.',
    bio: 'Walks the seabed in a sealed brass suit. Stacks up Ward, then hits with it.' },
  ilse: { n: 'Ilse Fenn', job: 'Tidereader', hp: 74, atk: 8, mag: 16, def: 5, oil: 11, crit: 5, evade: 5,
    start: ['rill', 'spark'], strike: 'tide', mod: { oilRegen: 1 },
    trait: 'Regains one extra oil every turn.',
    bio: 'Reads weather in shells. Soaks foes first, then brings the lightning.' },
  nell: { n: 'Nell Ashby', job: 'Machinamancer', hp: 76, atk: 9, mag: 15, def: 6, oil: 10, crit: 6, evade: 8,
    start: ['sparkbolt', 'drone'], strike: 'storm', mod: { startThorns: 3 },
    trait: 'A small drone starts every fight with her, giving 3 Thorns.',
    bio: 'Talks to machines, and they answer. Stores up power, then spends it all at once.' },
  mott: { n: 'Mott', job: 'Courier', hp: 74, atk: 13, mag: 10, def: 5, oil: 10, crit: 20, evade: 15,
    start: ['twinhooks', 'pilfer'], strike: 'steel', mod: { goldPct: 25 },
    trait: 'Finds 25% more coins. Lands critical hits and dodges often.',
    bio: 'An otter with a satchel and no fear. Many small cuts, deep pockets.' },
};

const ITEMS = {
  salve:   { n: 'Kelp Salve',   price: 28, d: 'Heal 35% of your health.', self: { heal: 35 } },
  flask:   { n: 'Oil Flask',    price: 22, d: 'Gain 7 oil.', self: { oil: 7 } },
  chalk:   { n: 'Ward Chalk',   price: 24, d: 'Gain 22 Ward.', self: { ward: 22 } },
  firepot: { n: 'Firepot',      price: 30, d: '16 Flame damage and 4 Burn to every foe.', el: 'flame', dmg: 16, fx: { burn: 4 } },
  jar:     { n: 'Storm Jar',    price: 30, d: '26 Storm damage to every foe.', el: 'storm', dmg: 26, fx: {} },
  brine:   { n: 'Brine Bomb',   price: 26, d: '12 Tide damage, Soaked and Frail to every foe.', el: 'tide', dmg: 12, fx: { soak: 3, frail: 3 } },
};
const BAG = 5;

const CHARMS = {
  thimble:  { n: 'Tin Thimble',     d: 'Start each fight with 10 Ward.', mod: { startWard: 10 } },
  matchbox: { n: 'Dry Matchbox',    d: 'Flame damage +25%.', mod: { flamePct: 25 } },
  conch:    { n: 'Split Conch',     d: 'Tide damage +25%.', mod: { tidePct: 25 } },
  copper:   { n: 'Copper Feather',  d: 'Storm damage +25%.', mod: { stormPct: 25 } },
  whetstone:{ n: 'River Whetstone', d: 'Steel damage +20%.', mod: { steelPct: 20 } },
  ember:    { n: 'Banked Ember',    d: 'Burn you apply is 1 stronger.', mod: { burnAdd: 1 } },
  funnel:   { n: 'Brass Funnel',    d: 'Strike gives 1 more oil.', mod: { strikeOil: 1 } },
  drum:     { n: 'Spare Drum',      d: 'Start each fight with 4 more oil.', mod: { startOil: 4 } },
  tea:      { n: 'Pot of Tea',      d: 'Heal 7 after every fight.', mod: { healWin: 7 } },
  fishhook: { n: 'Lucky Fishhook',  d: 'Critical chance +10%.', mod: { crit: 10 } },
  eyetooth: { n: 'Eel Tooth',       d: 'Critical hits deal 40% more.', mod: { critDmg: 40 } },
  slippers: { n: 'Felt Slippers',   d: 'Dodge chance +8%.', mod: { evade: 8 } },
  urchin:   { n: 'Live Urchin',     d: 'Start each fight with 4 Thorns.', mod: { startThorns: 4 } },
  crowbar:  { n: 'Short Crowbar',   d: 'Broken foes take 30% more damage.', mod: { breakPct: 30 } },
  leech:    { n: 'Polite Leech',    d: 'Heal for 8% of attack damage.', mod: { leech: 8 } },
  shield:   { n: 'Pot-lid Shield',  d: 'Guard also gives 7 Ward.', mod: { guardWard: 7 } },
  loupe:    { n: "Teller's Loupe",  d: 'Shops cost 25% less.', mod: { shopOff: 25 } },
  candle:   { n: 'Stubborn Candle', d: 'Once per run, survive a killing blow with 30% health.', mod: { revive: 1 } },
};

const BOONS = {
  hp:   { n: 'Hearty Meal',  d: 'Maximum health +9, and heal 9.', fx: { maxhp: 9 } },
  atk:  { n: 'Keener Edge',  d: 'Attack +2.', fx: { atk: 2 } },
  mag:  { n: 'Clearer Sight',d: 'Magic +2.', fx: { mag: 2 } },
  def:  { n: 'Thicker Coat', d: 'Defence +2.', fx: { def: 2 } },
  oil:  { n: 'Bigger Tank',  d: 'Oil capacity +2.', fx: { oilMax: 2 } },
};

// Moves: k = hit / ward / rage / heal / call. fx goes on the hero.
const FOES = {
  mudgill:  { n: 'Mudgill', zone: 0, hp: 30, atk: 9, def: 1, poise: 2, weak: ['storm'], w: 46, moves: [
    { n: 'Slap', k: 'hit', m: 1 }, { n: 'Mud Spit', k: 'hit', m: .6, fx: { weak: 2 } }] },
  wisp:     { n: 'Reed Wisp', zone: 0, hp: 24, atk: 9, def: 0, poise: 2, weak: ['tide', 'steel'], w: 34, moves: [
    { n: 'Scald', k: 'hit', m: .7, el: 'flame', fx: { burn: 2 } }, { n: 'Lash', k: 'hit', m: 1.05 }] },
  shellback:{ n: 'Shellback', zone: 0, hp: 38, atk: 10, def: 5, poise: 3, weak: ['flame', 'storm'], w: 52, moves: [
    { n: 'Pincer', k: 'hit', m: 1.15 }, { n: 'Tuck In', k: 'ward', v: 10 }] },
  stilt:    { n: 'Stiltbird', zone: 0, hp: 32, atk: 8, def: 1, poise: 2, weak: ['steel', 'flame'], w: 44, moves: [
    { n: 'Double Peck', k: 'hit', m: .65, h: 2 }, { n: 'Shriek', k: 'rage', v: 1 }] },
  clerk:    { n: 'Drowned Clerk', zone: 1, hp: 54, atk: 13, def: 2, poise: 3, weak: ['flame'], w: 40, moves: [
    { n: 'Overdue Notice', k: 'hit', m: .8, fx: { frail: 2 } }, { n: 'Stamp', k: 'hit', m: 1.15 }] },
  lampjaw:  { n: 'Lampjaw', zone: 1, hp: 62, atk: 15, def: 3, poise: 3, weak: ['storm', 'steel'], w: 58, moves: [
    { n: 'Chomp', k: 'hit', m: 1.25 }, { n: 'Dazzle', k: 'hit', m: .5, fx: { weak: 2 } }, { n: 'Fatten', k: 'rage', v: 1 }] },
  sentinel: { n: 'Rust Sentinel', zone: 1, hp: 68, atk: 14, def: 7, poise: 4, weak: ['tide', 'storm'], w: 48, moves: [
    { n: 'Piston', k: 'hit', m: 1.2 }, { n: 'Lock Plates', k: 'ward', v: 18 }] },
  eel:      { n: 'Coil Eel', zone: 1, hp: 44, atk: 11, def: 1, poise: 2, weak: ['steel', 'flame'], w: 50, moves: [
    { n: 'Arc', k: 'hit', m: .55, h: 3, el: 'storm' }, { n: 'Constrict', k: 'hit', m: 1.05, fx: { frail: 2 } }] },
  acolyte:  { n: 'Tallow Acolyte', zone: 2, hp: 78, atk: 17, def: 3, poise: 3, weak: ['tide', 'steel'], w: 40, moves: [
    { n: 'Hot Wax', k: 'hit', m: .75, el: 'flame', fx: { burn: 4 } }, { n: 'Hymn', k: 'heal', v: 16 }, { n: 'Censer', k: 'hit', m: 1.1 }] },
  moth:     { n: 'Bell Moth', zone: 2, hp: 66, atk: 16, def: 1, poise: 2, weak: ['flame', 'storm'], w: 58, moves: [
    { n: 'Wing Beat', k: 'hit', m: .65, h: 2 }, { n: 'Scale Dust', k: 'hit', m: .6, fx: { weak: 2, frail: 2 } }] },
  glass:    { n: 'Glass Knight', zone: 2, hp: 92, atk: 19, def: 8, poise: 4, weak: ['steel', 'tide'], w: 50, moves: [
    { n: 'Splinter Cut', k: 'hit', m: 1.2 }, { n: 'Refract', k: 'ward', v: 22 }, { n: 'Temper', k: 'rage', v: 1 }] },
  // Elites
  toll:     { n: 'The Tollkeeper', elite: 1, zone: 0, hp: 88, atk: 12, def: 3, poise: 4, weak: ['flame', 'steel'], w: 84, moves: [
    { n: 'Tongue Lash', k: 'hit', m: 1.1 }, { n: 'Coin Spray', k: 'hit', m: .5, h: 3 }, { n: 'Count the Till', k: 'rage', v: 1 }] },
  barnacle: { n: 'Mother Barnacle', elite: 1, zone: 1, hp: 140, atk: 15, def: 6, poise: 5, weak: ['storm', 'flame'], w: 84, moves: [
    { n: 'Crush', k: 'hit', m: 1.3 }, { n: 'Spore Mist', k: 'hit', m: .6, fx: { weak: 2, frail: 2 } }, { n: 'Encrust', k: 'ward', v: 24 }] },
  unlit:    { n: 'The Unlit', elite: 1, zone: 2, hp: 180, atk: 18, def: 4, poise: 4, weak: ['flame', 'tide'], w: 60, moves: [
    { n: 'Cold Hook', k: 'hit', m: 1.25 }, { n: 'Black Wick', k: 'hit', m: .6, h: 2, fx: { burn: 2 } }, { n: 'Drink the Light', k: 'heal', v: 26 }] },
  // Bosses: moves run in order; "late" replaces them under half health.
  vesper:   { n: 'Vesper, the Drowned Bell', boss: 1, hp: 430, atk: 19, def: 5, poise: 6, weak: ['steel', 'storm'], w: 104,
    intro: 'It has been ringing under the water for a hundred years. Now it has seen your lamp.', moves: [
    { n: 'First Toll', k: 'hit', m: 1.1 }, { n: 'Hum', k: 'ward', v: 24 }, { n: 'Second Toll', k: 'hit', m: .6, h: 2, fx: { frail: 2 } }, { n: 'Swing', k: 'hit', m: 1.5 }],
    late: [{ n: 'Crack', k: 'rage', v: 1 }, { n: 'Peal', k: 'hit', m: .55, h: 3 }, { n: 'Knell', k: 'hit', m: 1.6 }, { n: 'Undertone', k: 'hit', m: .7, fx: { weak: 2, frail: 2 } }] },
  astronomer:{ n: 'The Astronomer Below', boss: 1, hp: 390, atk: 20, def: 3, poise: 5, weak: ['flame', 'tide'], w: 100,
    intro: 'They mapped a sky nobody else could see, and would like it to stay dark enough to finish.', moves: [
    { n: 'Falling Star', k: 'hit', m: 1.2, el: 'storm' }, { n: 'Measure', k: 'hit', m: .6, fx: { frail: 2 } }, { n: 'Conjunction', k: 'hit', m: .5, h: 3 }, { n: 'Dark Orbit', k: 'ward', v: 26 }],
    late: [{ n: 'Eclipse', k: 'hit', m: 1.6 }, { n: 'Recalculate', k: 'heal', v: 34 }, { n: 'Meteor Count', k: 'hit', m: .42, h: 5, el: 'flame', fx: { burn: 1 } }, { n: 'Zenith', k: 'rage', v: 1 }] },
  ninth:    { n: 'The Ninth Wave', boss: 1, hp: 410, atk: 17, def: 4, poise: 6, weak: ['storm', 'flame'], w: 112,
    intro: 'Eight waves came and went. The ninth stayed, grew teeth, and learned to wait.', moves: [
    { n: 'Swell', k: 'rage', v: 1 }, { n: 'Bite', k: 'hit', m: 1.3 }, { n: 'Spray', k: 'hit', m: .5, h: 2, fx: { weak: 2 } }, { n: 'Coil', k: 'ward', v: 20 }],
    late: [{ n: 'Riptide', k: 'hit', m: .5, h: 3, fx: { frail: 2 } }, { n: 'Swallow', k: 'hit', m: 1.55 }, { n: 'Feed', k: 'heal', v: 30 }] },
};
const PACKS = [
  [['mudgill'], ['wisp', 'wisp'], ['shellback'], ['stilt'], ['mudgill', 'wisp'], ['stilt', 'wisp']],
  [['clerk'], ['lampjaw'], ['sentinel'], ['eel', 'clerk'], ['eel', 'eel'], ['lampjaw', 'wisp', 'wisp']],
  [['acolyte'], ['moth', 'moth'], ['glass'], ['acolyte', 'moth'], ['glass', 'wisp'], ['acolyte', 'eel']],
];
const ZONES = ['Reed Marsh', 'Sunken Wards', 'Bell Cathedral'];
const BOSSES = ['vesper', 'astronomer', 'ninth'];

// Choice results: hp is % of max health. "roll" picks one result by weight.
const EVENTS = {
  well: { n: 'The talking well', t: 'A voice at the bottom of a dry well offers to trade. It sounds a little like you.', opts: [
    { t: 'Drop in 40 coins', need: 40, fx: { gold: -40, charm: 1 }, r: 'Something small and warm comes back up in the bucket.' },
    { t: 'Lean in and listen', roll: [[1, { mag: 2 }, 'It tells you a true thing. You stand up knowing more.'], [1, { hp: -15 }, 'It was not a voice. It was teeth.']] },
    { t: 'Walk on', fx: {}, r: 'Behind you, the well sighs.' }] },
  ferry: { n: 'Ferry with no ferryman', t: 'A flat boat knocks against the causeway. Someone has left the pole, a stove, and a note: BACK SOON.', opts: [
    { t: 'Sleep by the stove', fx: { hp: 30 }, r: 'You wake up rested. The note now says STILL OUT.' },
    { t: 'Search the lockers', roll: [[2, { item: 2 }, 'Two useful things, neatly labelled.'], [1, { gold: 45 }, 'A sock full of coins.']] }] },
  smith: { n: 'Underwater smith', t: 'Hammering, from under the ice-clear water. A hand reaches up, open, waiting for your weapon.', opts: [
    { t: 'Hand it over', fx: { atk: 3, hp: -12 }, r: 'It comes back sharper. The cold gets into your bones.' },
    { t: 'Hand over your coat', fx: { def: 3, hp: -12 }, r: 'It comes back stitched with wire.' },
    { t: 'Shake the hand', fx: { hp: 10 }, r: 'It is a good, firm handshake.' }] },
  choir: { n: 'Frog choir', t: 'Forty frogs are rehearsing. The conductor points at an empty lily pad, then at you.', opts: [
    { t: 'Sing', roll: [[3, { hone: 1 }, 'You find the rhythm, and it stays in your hands.'], [1, { gold: 20 }, 'You are paid to stop.']] },
    { t: 'Applaud from the bank', fx: { hp: 15 }, r: 'You feel much better about everything.' }] },
  statue: { n: 'The lit statue', t: 'A stone lamplighter holds a real flame. Its other hand is out, palm up.', opts: [
    { t: 'Give blood', fx: { hp: -20, charm: 1 }, r: 'The hand closes, then opens on a gift.' },
    { t: 'Take the flame', fx: { oilMax: 2 }, r: 'Your lantern burns taller. The statue looks relieved.' }] },
  cards: { n: 'A hand of cards', t: 'Three crabs and an empty chair. They deal you in without looking up.', opts: [
    { t: 'Bet 30 coins', need: 30, roll: [[1, { gold: 45 }, 'You win. The crabs pretend not to care.'], [1, { gold: -30 }, 'You lose. The crabs do not pretend.']] },
    { t: 'Flip the table', fight: ['shellback', 'shellback'], r: 'They stand up. There is a lot of crab under that table.' },
    { t: 'Decline politely', fx: {}, r: 'A claw tips an invisible hat.' }] },
  mirror: { n: 'Still water', t: 'The pool shows you, but older, and carrying something you do not own yet.', opts: [
    { t: 'Reach for it', fx: { charm: 1, maxhp: -8 }, r: 'You pull it through. Your reflection does not come back.' },
    { t: 'Copy its stance', fx: { hone: 1 }, r: 'So that is how the move goes.' }] },
  orchard: { n: 'Salt orchard', t: 'Glass-white fruit hangs from drowned trees. A sign reads ONE EACH.', opts: [
    { t: 'Take one', fx: { maxhp: 6 }, r: 'It tastes like the good part of the sea.' },
    { t: 'Take three', roll: [[1, { maxhp: 15 }, 'Nobody seems to mind.'], [1, { maxhp: 6, hp: -25 }, 'The trees mind.']] }] },
};
