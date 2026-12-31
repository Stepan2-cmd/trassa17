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
  const next=s.offers[0], saved=JSON.stringify(profile.resume);
  const layout=$('.panel').innerHTML;
  assert.ok($('#slot2').disabled);
  chooseSlot(2);
  assert.equal(mode,'choice');
  $('#perk0').onclick();
  assert.equal(s.pending,next);
  assert.equal($('.panel').innerHTML,layout);
  assert.ok(!$('#slot2').disabled);
  assert.ok(s.build.heart && !s.build[next]);
  $('#perk1').onclick();
  assert.equal(s.pending,s.offers[1]);
  $('#perk1').onclick();
  assert.equal(s.pending,null);
  assert.ok($('#slot2').disabled);
  assert.equal(s.slots.join(),'spark,turbo,heart,chain');
  assert.equal(JSON.stringify(profile.resume),saved);
  window.onkeydown({code:'Digit1'});
  home();play();
  assert.ok(s.pending==null);
  assert.equal(s.offers[0],next);
  assert.equal(s.slots[2],'heart');
  window.onkeydown({code:'Digit1'});
  window.onkeydown({code:'Escape'});
  assert.equal(s.pending,null);
  $('#perk0').onclick();
  $('#slot2').onclick();
  assert.equal(mode,'play');
  assert.equal(s.slots[2],next);
  assert.equal(JSON.stringify(profile.resume),saved);
  assert.ok(!s.build.heart && s.build.bot && s.build[next]);
  assert.equal(s.hearts,3);
  assert.equal(s.hp,3);
  assert.equal(s.slots.length,4);
  home();play();
  assert.equal(s.hearts,4);
  const oldSlots=s.slots.join();
  $('#perk0').onclick();
  $('#perk2').onclick();
  assert.equal(mode,'play');
  assert.equal(s.pending,null);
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
  fire(0);assert.equal(s.kills,0);step(10);assert.equal(s.kills,2);assert.equal(s.arcs.length,1);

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
      if(stops>capacity){
        assert.equal(mode,'choice');
        window.onkeydown({code:'Digit1'});
      }
      assert.equal(mode,'play');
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

function mechanics(){
  home();profile.kit=0; // Isolate projectile tests from the previous checkpoint’s drone.
  function clear(){
    start();
    s.inv=0;s.shield=false;s.spawn=s.box=s.nextRush=99;s.events=[];s.noteUntil=0;
    s.pace=s.speedGoal=roadPace()
  }
  function advance(frames){
    for(let n=0;n<frames;n++)update(.01)
  }
  // On a straight the lane does not drift, even on an incline. At every
  // joint, including the loop boundary, both position and heading match.
  for(const segment of course.sections){
    s.distance=segment.station;
    for(const ahead of [.05,.35,.80]){
      const [x]=project(0,restDepth-ahead);
      assert.ok(Math.abs(x-W/2)<1e-8)
    }
    for(const q of [segment.start,segment.end]){
      const a=roadAxis(q-.00001),b=roadAxis(q+.00001);
      assert.ok(Math.abs(a.x-b.x)<.00001);
      assert.ok(Math.abs(a.slope-b.slope)<1e-8);
      assert.ok(Math.abs((b.x-a.x)/.00002-roadAxis(q).slope)<.000001)
    }
  }
  // Recover the same world location at multiple camera positions while
  // a fixed road mark travels through the visible part of a bend.
  for(const mark of [1.95,6.1,10,course.length+.12]){
    for(const ahead of [2,.84,.34,.05,-.03]){
      s.distance=mark-ahead;
      const z=restDepth-ahead,view=roadAxis(s.distance);
      const x=(project(0,z)[0]-W/2)/roadHalf(z);
      assert.ok(Math.abs(view.x+view.slope*ahead+x-roadAxis(mark).x)<1e-8)
    }
  }
  // Raster inversion relies on a unique depth at every visible height.
  clear();
  for(s.distance=0;s.distance<32;s.distance+=.091){
    let lastY=horizon;
    for(let z=-4;z<.99;z+=.025){
      const [x,y]=project(0,z);
      assert.ok(y>lastY&&Math.abs(x-W/2)<31);
      if(y>=335)assert.ok(Math.abs(x-W/2)<3.3);
      if(y>=465&&y<=H)assert.ok(Math.abs(x-W/2)<.55);
      assert.ok(Math.abs((y-project(0,z,1)[1])-roadHalf(z)/metreWidth)<1e-8);
      lastY=y
    }
    assert.ok(lastY>H)
  }
  // A second finger can jump while the first continues steering and firing.
  clear();
  canvas.onpointerdown({pointerId:1,clientX:140,clientY:550,button:0});
  canvas.onpointerdown({pointerId:2,clientX:205,clientY:550,button:0});
  canvas.onpointerup({pointerId:2});
  advance(38);
  assert.equal(pointer,1);
  assert.ok(s.airborne&&s.altitude>.64&&s.rounds>=2);
  const height=s.altitude;
  pause();assert.equal(s.altitude,height);play();advance(58);
  assert.ok(!s.airborne&&!s.altitude);
  requestJump();advance(30);
  assert.ok(!s.airborne);
  advance(150);window.onkeydown({code:'ShiftLeft'});advance(30);
  assert.ok(s.airborne);
  eventCard('fork');
  assert.ok(!s.airborne&&!s.rise&&!s.jumpBuffer&&!s.bullets.length);
  // A manual hop clears a wave but does not confer invulnerability.
  for(const jump of [false,true]){
    clear();s.actors.push({type:'shock',x:0,z:.62});
    if(jump)requestJump();
    advance(52);
    assert.equal(s.hp,jump?3:2);
    assert.equal(s.score,jump?35:0)
  }
  clear();eventCard('ramp');
  s.x=s.aim=s.actors[0].x;
  advance(310);
  assert.ok(s.rampJump&&s.airborne&&s.altitude>1.17);
  assert.equal(s.hp,3);
  assert.equal(s.charge,2);
  while(s.altitude>.26&&s.airborne&&s.time<4.2)update(.01);
  spawn('walker',s.x+.24,s.z-.09);
  advance(12);
  assert.ok(!s.airborne&&s.kills===1);
  // An enemy crossing a fired shot can leave it behind. The player cannot
  // steer an in-flight shot. Piercing must cross the nearer target first.
  clear();spawn('runner',0,.23);const moving=s.actors[0];
  fire(0);moving.x=.74;s.aim=.74;
  advance(11);assert.equal(s.kills,0);
  clear();spawn('walker',0,.14);spawn('runner',0,.56);s.build.pierce=true;
  fire(0);advance(5);assert.equal(s.kills,1);
  advance(7);assert.equal(s.kills,2);
  // A missile dies with its owner during the wind-up but survives release.
  for(const type of ['needle','sac']){
    clear();spawn(type,0,.24);advance(20);destroy(s.actors[0]);advance(1);
    assert.equal(s.hazards.length,0);
    clear();spawn(type,0,.24);advance(70);
    const h=s.hazards[0];assert.ok(h.launch);
    destroy(s.actors[0]);advance(1);
    assert.ok(s.hazards.includes(h));
    keys.add('Space');advance(12);
    assert.ok(h.cancel&&!s.hazards.length);
    advance(61);assert.ok(!s.stains.some(a=>a.danger));
    assert.equal(s.hp,3)
  }
  // Lightning has one impact, including on an armoured enemy. An
  // airborne hero in the stripe still takes damage.
  clear();callStorm(0);advance(76);requestJump();
  spawn('plate',0,.27);const armoured=s.actors[0];
  addStain({x:0,z:.47},'#bad',true);
  advance(34);assert.equal(s.hp,3);advance(4);
  assert.ok(s.airborne&&s.hp===2);
  assert.equal(armoured.armour,0);assert.equal(armoured.hp,1);
  assert.ok(!s.stains.some(a=>a.danger));advance(38);
  assert.equal(armoured.hp,1);assert.equal(s.hp,2);
  clear();callStorm(0);s.aim=.29;advance(115);
  assert.ok(s.focusUntil>s.time&&s.hp===3&&s.charge===2);
  spawn('walker',s.aim,.41);keys.add('Space');advance(10);
  assert.equal(s.kills,1);
  // The hound commits before launch. The heavy attack produces a moving wave.
  for(const dodge of [false,true]){
    clear();spawn('hound',-.73,.35);const dog=s.actors[0];
    advance(50);assert.equal(dog.mark,0);
    if(dodge)s.aim=.74;
    advance(61);assert.ok(dog.lift>.6);assert.equal(dog.mark,0);
    advance(38);assert.ok(dog.landed);assert.equal(s.hp,dodge?3:2)
  }
  clear();spawn('brute',.3,.24);advance(67);
  assert.ok(s.actors.some(e=>e.type==='shock'));advance(90);assert.equal(s.hp,2);
  // The two flanks telegraph different lanes, commit, then get backup.
  clear();startPack();
  const runners=s.actors.filter(e=>e.type==='runner');
  assert.equal(runners.length,2);
  assert.ok(runners.every(e=>e.hp>enemies.runner.hp));
  advance(40);
  const marks=runners.map(e=>e.intercept);
  assert.ok(Math.abs(marks[0]-marks[1])>.4);
  s.aim=-.75;advance(65);
  assert.deepEqual(runners.map(e=>e.intercept),marks);
  assert.equal(s.actors.length,3);
  advance(15);
  assert.ok(s.actors.some(e=>e.type==='hound'&&e.pack));
  assert.equal(s.pack,null);
  render();
  clear();s.hp=1;startPack();advance(120);
  assert.equal(s.actors.length,3);
  assert.equal(s.pack,null);
  clear();startPack();eventCard('elite');advance(125);
  assert.equal(s.pack,null);
  assert.ok(s.actors.every(e=>!e.pack));
  assert.equal(s.elite.hp,29);
  // Hold fire throughout the same opening pack. Step out after lock-on,
  // then reverse for the ranged follow-up. Neither run has a shield.
  for(const dodge of [false,true]){
    clear();s.lastDamage=-6;startPack();keys.add('Space');
    advance(45);
    if(dodge)keys.add('ArrowLeft');
    advance(39);keys.delete('ArrowLeft');advance(106);
    if(dodge)keys.add('ArrowRight');
    advance(47);keys.delete('ArrowRight');advance(143);
    assert.equal(s.hp,dodge?3:2)
  }
  // The precision bonus expires and cannot stack across a fan.
  for(const wait of [0,.4]){
    clear();spawnElite('choir');const boss=s.elite;
    boss.cycle=1.8;boss.pattern=1;trackCore(boss);s.x=s.aim=boss.x;
    s.time+=wait;
    const shot={round:1,depth:s.z,precise:true};
    applyShot(boss,hurtbox(boss),false,shot);
    applyShot(boss,hurtbox(boss),false,shot);
    assert.equal(boss.maxHp-boss.hp,wait?2:4)
  }
  // Following the van charges exactly one ram. A second hit costs hull.
  clear();beginConvoy();const v=s.convoy;
  v.next=99;
  for(let n=0;n<400;n++){s.aim=v.x;update(.01)}
  assert.ok(v.ram&&v.tracks.length<=20&&v.z<s.z);
  for(const hull of [3,2]){
    spawn('runner',v.x,v.z-.04);s.actors.at(-1).pursuit=v;advance(1);
    assert.equal(v.hull,hull);assert.equal(v.ram,false)
  }
  assert.equal(s.kills,1);
  console.log('Road, movement, ballistics, weather, enemies and escort passed')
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

runInNewContext(code+'\n'+steer.toString()+'\n('+exercise.toString()+')();\n('+mechanics.toString()+')()',scope,
  {filename:'endless-simulation.js'});
