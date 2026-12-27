// Run with node test/game.mjs. No browser, network or packages required.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const page = read('index.html');
assert.doesNotMatch(page, /arcade\.html|mode-switch/);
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
  clientWidth:400, clientHeight:700,
  setPointerCapture(id){this.id=id},hasPointerCapture(id){return this.id===id},
  releasePointerCapture(){this.id=null},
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
  assert.equal(profile.record,777);
  for(let i=0;i<4;i++){
    home();
    $('#kit'+i).onclick();
    assert.equal(mode,'intro');
    assert.equal(profile.kit,i);
    $('#action').onclick();
    assert.equal(mode,'play');
    assert.equal(s.kit,i);
    assert.equal(s.shield,i===0);
    if(i)assert.ok(s.build[kits[i][2]]);
    assert.equal(s.slots.length,0);
  }
  profile.kit=0;
  start();
  keys.add('Space');
  for (let n=0; n<9000 && mode==='play'; n++) update(1/90);
  assert.equal(mode, 'over');
  assert.equal(profile.resume, null);

  // The new menu never steals the first shot or leaves a pointer held across a pause.
  home();window.onkeydown({code:'Digit3'});
  assert.equal(profile.kit,2);
  $('#action').onclick();
  canvas.onpointerdown({pointerId:7,clientX:80,clientY:540,button:0});
  canvas.onpointermove({pointerId:7,clientX:150,clientY:490});
  update(.01);
  assert.ok(s.aim>0 && s.aimZ<restDepth && s.rounds===1);
  $('#pause').onclick();
  assert.equal(pointer,null);
  assert.equal(mode,'paused');
  $('#action').onclick();
  assert.equal(mode,'play');
  profile.kit=0;

  // The sign and the actual turn use the same clock, including across pauses.
  const step = frames => {for(let n=0;n<frames && mode==='play';n++)update(.01)};
  for(const [depth,seconds,side] of [[0,2.1,1],[1,1.7,-1],[12,1.25,1]]){
    start();sector(depth);s.events=[[0,'fork']];
    step(1);
    const expected=s.fork.roads[side>0?1:0];
    assert.equal(s.fork.duration,seconds);
    assert.equal(s.speedGoal,roadPace());
    s.x=s.aim=-side*.98;
    step(25);pause();play();
    const key=side>0?'ArrowRight':'ArrowLeft';
    keys.add(key);step(65);keys.delete(key);
    step(Math.round(seconds*100)-91);
    assert.ok(s.fork);
    render();step(3);
    assert.equal(s.fork,null);
    assert.equal(s.branch,expected);
    assert.ok(s.pauseTill<s.at+3);
  }

  function chase(depth,swamp=false){
    start();sector(depth);s.events=[];s.shield=false;s.extraMine=swamp;
    eventCard('chase');
  }
  function finishPhase(){
    const h=s.hunt;
    step(Math.ceil((h.start+h.duration-s.time)*100)+1);
  }

  // Standing still and holding fire no longer cancels the first lunge.
  chase(0);
  keys.add('Space');step(120);
  assert.equal(s.hunt.phase,'dodge');
  assert.ok(!s.actors.some(a=>a.mine));
  render();finishPhase();
  assert.equal(s.hp,2);
  assert.equal(s.hunt.phase,'counter');
  finishPhase();
  assert.equal(s.hunt.phase,'retry');
  assert.ok(!s.actors.some(a=>a.mine));
  finishPhase();
  assert.equal(s.hp,1);
  assert.equal(s.scars,0);
  assert.ok(s.actors.some(a=>a.type==='hound'));
  finishPhase();
  assert.equal(s.hunt,null);

  // A fatal lunge ends the run before any mines or other rewards appear.
  chase(0);s.hp=1;finishPhase();
  assert.equal(mode,'over');
  assert.ok(!s.actors.some(a=>a.mine));

  // Reverse at speed after a late dodge, allowing 300 ms to read each cue.
  // Use keyboard input and the normal fire rate for both dodges and the shot.
  chase(12);s.x=s.aim=-.98;
  keys.add('Space');
  function steerAfterDelay(x){
    const start=s.hunt.start;
    step(30);
    const side=Math.sign(x-s.aim),key=side===1?'ArrowRight':'ArrowLeft';
    keys.add(key);
    for(let n=0;n<150 && s.hunt?.start===start && mode==='play';n++){
      if(side*(x-s.aim)<=.01)keys.delete(key);
      step(1);
    }
    keys.delete(key);
  }
  for(const gap of [1,-1]){
    s.hunt.gap=gap;
    steerAfterDelay(laneX(gap));
  }
  assert.equal(s.hp,3);
  assert.equal(s.hunt.phase,'counter');
  const target=s.actors.find(a=>a.mine);
  assert.ok(s.hunt.duration>=Math.abs(target.x-s.aim)/steerSpeed+.6);
  steerAfterDelay(target.x);
  assert.equal(s.hunt.phase,'hit');

  // Dodge, then actually shoot across the road. Swamp mines are linked.
  for(const [depth,swamp] of [[0,false],[2,true],[14,false]]){
    chase(depth,swamp);
    keys.add('Space');
    for(let i=0;i<(depth<2?1:2);i++){
      assert.equal(s.hunt.phase,'dodge');
      assert.ok(Math.abs(s.x-laneX(s.hunt.gap))>laneRadius);
      s.aim=laneX(s.hunt.gap);
      finishPhase();
    }
    assert.equal(s.hp,3);
    assert.equal(s.hunt.phase,'counter');
    const mines=s.actors.filter(a=>a.mine);
    assert.equal(mines.length,swamp?2:1);
    assert.ok(mines.every(m=>targetable(m)&&Math.abs(m.x-s.x)>.6));
    render();
    s.aim=mines[0].x;
    step(70);
    assert.equal(s.hunt.phase,'hit');
    assert.equal(s.hunt.damage,7*mines.length);
    assert.equal(s.kills,depth>=2?1:0);
    assert.equal(s.charge,3+s.kills);
    detonate(mines[0]);
    assert.equal(s.scars,mines.length);
    assert.equal(s.score,250*mines.length+s.kills*enemies.hound.points);
    assert.ok(!s.actors.some(a=>a.mine));
    render();finishPhase();
    assert.equal(s.hunt,null);
    breakRoad();spawnElite('boss');
    assert.equal(s.elite.maxHp-s.elite.hp,7*mines.length);
  }

  // The hero's ability doesn't use a slot. The player chooses which perk to trade.
  profile.kit=2;
  start();
  s.slots=['spark','turbo','heart','chain'];
  for(const key of s.slots)s.build[key]=true;
  s.hearts=s.hp=4;
  s.trophy='choir';
  completeStage();
  $('#slot2').onclick();
  const next=s.offers[0];
  $('#perk0').onclick();
  assert.ok(!s.build.heart && s.build.bot && s.build[next]);
  assert.equal(s.hearts,3);
  assert.equal(s.hp,3);
  assert.equal(s.slots.length,4);
  home();play();
  assert.equal(s.hearts,4);
  const oldSlots=s.slots.join();
  choose(2);
  assert.equal(s.slots.join(),oldSlots);
  assert.equal(s.mod,'ТУРБО');
  s.hp=2;
  s.trophy='warden';
  completeStage();
  choose(2);
  assert.equal(s.hp,3);
  assert.equal(s.slots.join(),oldSlots);

  profile.kit=0;
  for(const kind of Object.keys(trophies)){
    start();s.trophy=kind;
    spawn('walker',0,.35);
    useTrophy();
    if(kind==='choir')assert.equal(s.bullets.length,2);
    if(kind==='boss')assert.ok(s.ally);
    if(kind==='borer')assert.ok(s.crack);
    if(kind==='warden')assert.equal(s.arcs.length,1);
    render();eventCard('fork');assert.ok(!trophyActive());
  }
  start();s.inv=0;charge(fullCharge-2);graze();
  assert.ok(electrified());
  spawn('runner',0,.35);spawn('walker',.5,.4);
  fire(0);assert.equal(s.kills,2);assert.equal(s.arcs.length,1);

  // Load a checkpoint from the former finite game without rerolling its offers.
  profile.resume={stage:1,km:5,kit:2,hp:4,hearts:4,build:{bot:true,boots:true},
    offers:['spark','pierce','turbo'],order:['choir','warden','borer','warden','choir','boss']};
  home();play();
  assert.equal(s.slots.join(),'boots');
  assert.equal(s.depth,1);
  choose(1);
  assert.equal(s.goalKm,8);
  assert.ok(s.build.bot && s.build.pierce);
  assert.equal(s.hp,3);
  s.inv=0;s.hp=1;damage();
  assert.equal(mode,'over');assert.equal(profile.resume,null);

  // A full run with normal health and damage. Reload every stop to check persistence.
  seed = 783;
  start();
  pause();assert.equal(mode,'paused');play();
  keys.add('Space');
  const visited = new Set();
  let stops=0,notices=0;
  for(let n=0;n<90*1600;n++){
    if(mode==='choice'){
      stops++;
      assert.equal(s.offers.length,3);
      assert.equal(new Set(s.offers).size,3);
      assert.equal(s.depth,stops-1);
      const old=JSON.parse(localStorage.getItem(storeKey));
      const offers=s.offers.join(),score=s.score,km=s.km,health=s.hp;
      home();profile=old;play();
      assert.equal(mode,'choice');
      assert.equal(s.offers.join(),offers);
      const key=s.offers[1];
      choose(1);
      assert.equal(s.score,score);
      assert.equal(s.km,km);
      assert.ok(s.hp>0 && health>0);
      assert.ok(s.build[key]&&!profile.resume.build[key]);
      assert.ok(s.slots.length<=4);
      if(stops%6===0){
        assert.equal(s.km,17*stops/6);
        assert.equal(s.goalKm,s.km+2);
        assert.equal(s.scars,0);
        assert.equal(s.trophy,'boss');
      }
      keys.add('Space');
      if(stops===12)break;
    }
    if(mode!=='play')break;
    if(n%8===0)steer();
    update(1/90);
    if(s.elite)visited.add(s.elite.type);
    if(s.time<s.noteUntil)notices++;
    assert.ok(Number.isFinite(s.hp+s.km+s.score+s.x+s.z));
    if(n%90===0){hud();render()}
  }
  console.log('Passed posts',stops,'km',s.km,'health',s.hp,'time',s.time);
  assert.equal(stops,12);
  assert.equal(mode,'play');
  assert.equal(visited.size,4);
  assert.equal(s.km,34);
  assert.ok(notices/90<s.time*.08);
  assert.equal(localStorage.getItem('trassa17-best'),'777');
  assert.ok(s.events.some(([,event])=>event==='ambush'));
  assert.equal(s.events.filter(([,event])=>event==='echo').length,2);
  eventCard('ambush');
  const gap=s.gap;
  assert.ok(s.actors.some(e=>e.type==='hound'));
  eventCard('echo');
  assert.notEqual(s.gap,gap);

  // The late route is bounded even when the odometer is not.
  for(let n=13;n<250;n++){
    sector(n);
    assert.ok(s.startKm<s.goalKm && s.pressure===1);
    assert.ok(s.events.length<=12 && s.order.length===6);
    assert.ok(s.events.every(([,event])=>!!event));
    assert.equal(s.order.at(-1),'boss');
    assert.ok(s.order.every((boss,i)=>!i||boss!==s.order[i-1]));
  }
  console.log('Endless checks passed');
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
    const mine=live.find(a=>a.mine);
    x=mine?.x ?? laneX(s.hunt.gap);
  }
  s.aim=clamp(x,-.98,.98);
}

runInNewContext(code+'\n'+steer.toString()+'\n('+exercise.toString()+')()',scope,
  {filename:'endless-simulation.js'});
