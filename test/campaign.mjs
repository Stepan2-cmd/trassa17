// Run with node test/campaign.mjs. No browser, network or packages required.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const page = read('index.html');
assert.match(page, /href="arcade.html"/);
assert.match(read('arcade.html'), /href="index.html"/);
const code = [...page.matchAll(/<script defer src="(src\/[^"]+\.js)"/g)]
  .map(([,file]) => read(file)).join('\n');

const noop = () => {};
const gradient = () => ({addColorStop: noop});
const graphics = new Proxy({
  createLinearGradient: gradient, createRadialGradient: gradient
}, {get: (obj, key) => obj[key] ?? noop});
const elements = new Map();
const element = () => ({
  style: {}, dataset: {}, setAttribute: noop,
  getContext: () => graphics, classList: {add: noop, remove: noop}
});
const storage = new Map([['trassa17-best','777']]);
const scope = {
  window: {addEventListener: noop}, requestAnimationFrame: noop,
  performance: {now: () => 0}, Image: class {}, Path2D: class {},
  document: {
    querySelector(key) {
      if (!elements.has(key)) elements.set(key, element());
      return elements.get(key);
    },
    createElement: element
  },
  localStorage: {getItem: k => storage.get(k), setItem: (k,v) => storage.set(k,v)},
  assert, console
};

function exercise() {
  let seed = 783;
  Math.random = () => (seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 2**32;
  start();
  keys.add('Space');
  for (let n=0; n<9000 && mode==='play'; n++) update(1/90);
  assert.equal(mode, 'over');
  assert.equal(profile.resume, null);

  // The actual fork must follow the player, with no second control required.
  for (const side of [-1, 1]) {
    start();
    eventCard('fork');
    const expected = s.fork.roads[side > 0 ? 1 : 0];
    s.aim = side * .7;
    for (let i=0; i<50; i++) update(.01);
    render();
    eventCard('branch');
    assert.equal(s.branch, expected);
  }

  start();
  eventCard('chase');
  const mine = s.actors.find(e => e.mine);
  assert.ok(!targetable(mine));
  for (let n=0; n<150; n++) update(.01);
  assert.ok(targetable(mine));
  detonate(mine);
  detonate(mine);
  assert.equal(s.scars, 1);
  breakRoad();
  spawnElite('boss');
  assert.equal(s.elite.maxHp - s.elite.hp, 7);

  // Finish all six stages with regular damage, pickups and reloads at camp.
  seed = 783;
  start();
  pause();
  assert.equal(mode, 'paused');
  play();
  keys.add('Space');
  const visited = new Set();
  let stops = 0;
  let notices = 0;
  for (let n=0; n<90*800; n++) {
    if (mode === 'choice') {
      stops++;
      assert.equal(s.offers.length, 3);
      assert.equal(new Set(s.offers).size, 3);
      const old = JSON.parse(localStorage.getItem(storeKey));
      home();
      profile = old;
      play();
      assert.equal(mode, 'choice');
      assert.equal(s.stage, stops-1);
      const key = s.offers[1];
      choose(1);
      assert.ok(s.build[key]);
      assert.ok(!profile.resume.build[key]);
      keys.add('Space');
    }
    if (mode !== 'play') break;
    if (n%8 === 0) steer();
    update(1/90);
    if (s.elite) visited.add(s.elite.type);
    if (s.time < s.noteUntil) notices++;
    assert.ok(Number.isFinite(s.hp+s.km+s.score+s.x+s.z));
    if (n%90===0) {hud(); render()}
  }
  assert.equal(mode, 'win');
  assert.equal(stops, 5);
  assert.equal(visited.size, 4);
  assert.equal(s.km, 17);
  assert.equal(s.path.length, 6);
  assert.ok(s.hp>0 && s.scars>0 && notices/90 < s.time*.08);
  assert.equal(profile.resume, null);
  assert.ok(avail().includes(3));
  assert.equal(localStorage.getItem('trassa17-best'), '777');
  console.log('Campaign checks passed');
}

function steer() {
  const boss = s.elite;
  const live = s.actors.filter(a => !a.gone);
  const nearest = list => list.sort((a,b) => b.z-a.z)[0];
  let x = 0;
  s.aimZ = boss?.type==='warden' ? .77 : .84;
  if (boss) {
    const weak = live.find(a => a.type==='fuse'||a.type==='node');
    x = weak?.x ?? boss.x;
    if (boss.type==='borer') x = [boss.trapX,0][boss.pattern] ?? boss.x;
    const rail = s.hazards.find(h => h.kind==='rail');
    if (rail && rail.age<1.10+railTime(rail.reverse)) {
      x = railCentre({...rail,age:rail.age+.08});
    }
  } else {
    const ahead = live.filter(a => a.z<s.z);
    const med = nearest(ahead.filter(a => ['med','medic'].includes(a.type) && s.hp<s.hearts));
    const threat = nearest(ahead.filter(a => enemies[a.type]));
    const pursuit = ahead.find(a => a.pursuit);
    const box = nearest(ahead.filter(a => ['arms','mystery','beacon','battery'].includes(a.type)));
    const gate = live.find(a => a.type==='gate' && a.z<s.z+.035);
    x = (med?.z>.61 ? med : pursuit || (box?.z>.65 ? box : threat || med || box))?.x ?? 0;
    if (gate?.z>.49) x=gate.gap*.68;
  }
  for (const h of s.hazards) {
    if (h.fired || h.kind==='rail') continue;
    if (h.kind==='echo') {
      if (h.age>1.17) x=h.gap*.67;
    } else if (h.age>.73 && Math.abs(x-h.x)<.32) x=h.x+(h.x>0?-.41:.41);
  }
  if (s.fork) x=s.fork.roads[1]==='convoy' ? .6 : -.6;
  if (s.hunt) {
    x=live.find(a => a.mine && a.z<s.z)?.x ?? 0;
    if (!s.hunt.hit && s.hunt.phase===1) x=s.hunt.x>0 ? -.75 : .75;
  }
  s.aim=clamp(x,-.98,.98);
}

runInNewContext(code+'\n'+steer.toString()+'\n('+exercise.toString()+')()',scope,
  {filename:'campaign-simulation.js'});
