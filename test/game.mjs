// Run with node test/game.mjs. Simulates gameplay, not browser layout or animation.
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const game = [...html.matchAll(/<script defer src="(src\/[^"]+\.js)"/g)]
  .map(([,file]) => readFileSync(new URL('../'+file, import.meta.url), 'utf8'))
  .join('\n');
const noop = () => {};
const gradient = () => ({addColorStop: noop});
const graphics = new Proxy({createLinearGradient:gradient,createRadialGradient:gradient},
  {get: (ctx,key) => ctx[key] ?? noop});
const element = () => ({
  dataset: {}, classList: {add: noop, remove: noop}, setAttribute: noop,
  getContext: () => graphics
});
const data = new Map();
const scope = {
  window: {addEventListener: noop}, document: {querySelector: element, createElement: element},
  localStorage: {getItem: k => data.get(k), setItem: (k,v) => data.set(k,v)},
  requestAnimationFrame: noop, Image: class {}, assert, console
};
function exercise() {
  let seed = 17;
  Math.random = () => ((seed = (1664525*seed + 1013904223) >>> 0) / 2**32);
  const step = (seconds, steer = () => {}) => {
    for(let i=0;i<Math.round(seconds*100) && mode==='play';i++){
      steer(); update(.01);
      assert.ok(Number.isFinite(s.x+s.z+s.score+s.hp));
    }
  };
  const starts=[], bosses=[];
  for(let i=0;i<24;i++){
    start();
    starts.push(region(0).name);bosses.push(region(1).boss);
    assert.notEqual(region(1).boss,region(4).boss);
    if(i)assert.notEqual(starts[i],starts[i-1]);
    if(i%4===3)assert.equal(new Set(starts.slice(-4)).size,4);
    if(i%3===2)assert.equal(new Set(bosses.slice(-3)).size,3);
  }
  for(const side of [-1,1]){
    start();s.inv=120;step(7);
    assert.ok(s.fork);
    pause();play();s.aim=side*.6;step(2.6);
    assert.equal(s.chapter,side<0?1:2);
    assert.equal(s.fork,null);
  }
  function arena(type){
    start();enterChapter(1);s.eventIndex=10;s.actors=[];spawnElite(type);
    return s.elite;
  }
  for(const perfect of [false,true]){
    const boss=arena('choir');
    damageTarget(boss.node,3,hurtbox(boss.node));
    assert.ok(!isOpen(boss));
    step(2.9,()=>{s.aim=perfect?boss.echo.gap*.67:.33});
    assert.ok(isOpen(boss));
    assert.equal(boss.hp<boss.maxHp,perfect);
    assert.equal(s.hp===3,perfect);
    boss.hp=7;step(1.7);
    assert.equal(boss.notes.length,3);
  }
  for(const perfect of [false,true]){
    const boss=arena('warden');
    for(const a of s.actors)if(a.type==='fuse')damageTarget(a,3,hurtbox(a));
    const follow=()=>{s.aim=perfect?railCentre(boss.rail):0};
    step(2.8,follow);
    assert.ok(isOpen(boss));
    assert.equal(boss.hp<boss.maxHp,perfect);
    assert.equal(fuseCount(),0);
    if(perfect){
      step(2.15,follow);assert.ok(boss.reverse);
      step(3.75,follow);assert.ok(isOpen(boss));
      assert.ok(boss.charge>.92);assert.equal(s.hp,3);
    }
  }
  for(const [hull,signals,expected] of [[0,0,'lost'],[1,0,'med'],[3,1,'drone'],[2,2,'drone'],[3,2,'boost']]){
    start();enterChapter(2);step(.55);
    const v=s.convoy;
    Object.assign(v,{hull,signals});finishConvoy(v);
    const score=s.score;finishConvoy(v);assert.equal(s.score,score);
    assert.equal(s.adrenaline>s.time,'boost'===expected);
    assert.equal(s.droneUntil>s.time,'drone'===expected);
    assert.equal(s.actors.some(a=>a.type==='med'),expected==='med');
    assert.equal(s.convoy,null);
  }
  function steer(side){
    const e=s.elite;
    if(s.fork)s.aim=side*.65;
    else if(s.convoy)s.aim=s.convoy.signal?.x??s.convoy.side*.67;
    else if(e){
      s.aimZ=.78;
      if(e.type==='warden'){
        const fuse=s.actors.find(a=>a.type==='fuse'&&!a.gone);
        s.aim=fuse?fuse.x:e.open?e.x:railCentre(e.rail)
      }else if(e.type==='choir')s.aim=e.open?e.x:e.echo.gap*.67;
      else s.aim=e.cycle<1.6?e.trapX:e.cycle<2.6?-e.trapX:e.x;
    }else s.aim=.66*Math.sin(s.time*2);
  }
  // With normal health, exercise the entire fight including movement and hits.
  for(const name of ['choir','warden','borer']){
    const boss=arena(name);
    keys.add('Space');
    for(let i=0;i<2000 && !boss.gone;i++)step(.01,steer);
    assert.equal(mode,'play',name);
    assert.ok(boss.gone,name);
    assert.equal(s.elite,null);
    assert.ok(s.midClear>0);
    if(name==='warden')assert.equal(boss.round,2);
  }
  // Play the escort itself. Neither guarding the van nor missing both
  // sirens should grant adrenaline, even when the hull is intact.
  for(const strategy of ['guard','lure','ignore']){
    start();enterChapter(2);s.box=99;
    if(strategy!=='ignore')keys.add('Space');
    step(.6);
    const van=s.convoy;
    for(let i=0;i<1500 && !van.exit;i++){
      if(strategy!=='ignore')
        s.aim=strategy==='lure'&&van.signal?van.signal.x:van.side*.66;
      step(.01);
    }
    assert.ok(van.exit,strategy);
    assert.equal(van.signals,strategy==='lure'?2:0);
    assert.equal(van.hull,strategy==='ignore'?0:3);
    assert.equal(s.adrenaline>s.time,strategy==='lure');
    assert.equal(s.rescued,strategy==='ignore'?0:1);
  }
  // Drive the real game loop through both paths and every boss. Ignore damage
  // here so this tests progress independently of the separate hit tests.
  for(const side of [-1,1]){
    start();s.inv=400;keys.add('Space');
    const visited=[], fought=new Set();
    let tick=0;
    step(330,()=>{
      if(++tick%50===0){hud();render()}
      const id=s.trip+'-'+s.chapter;
      if(visited.at(-1)!==id)visited.push(id);
      if(s.elite)fought.add(s.elite.type);
      steer(side);
    });
    assert.equal(mode,'complete',JSON.stringify(visited));
    assert.equal(fought.size,3);
    const order=side<0?[0,1,2,3,4,5]:[0,2,1,3,4,5];
    assert.deepEqual(visited,[1,2,3].flatMap(n=>order.map(i=>n+'-'+i)));
    const score=s.score, health=s.hp;
    play();assert.equal(s.trip,4);assert.equal(s.score,score);assert.equal(s.hp,health);
    step(1);assert.equal(mode,'play');
  }
  for(let i=0;i<8;i++){
    start();keys.add('Space');step(30);
    assert.equal(mode,'over');
  }

}
runInNewContext(game+'\n('+exercise.toString()+')()',scope,{filename:'game-simulation.js'});
console.log('Game checks passed');
