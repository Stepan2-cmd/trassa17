// Run with node test/game.mjs. Simulates gameplay, not browser layout or animation.
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';

const html = readFileSync(new URL('../arcade.html', import.meta.url), 'utf8');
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
  balance: process.argv.includes('--balance'),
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
  // Optional smoke benchmark. Bots choose a direction every 120 ms and
  // have normal health. Results describe these policies, not human win rates.
  if(balance){
    for(const policy of ['idle','sweep','smart','expert']){
      let runs=[];
      for(let i=0;i<32;i++){
        start();keys.add('Space');
        for(let j=0;j<6000&&mode==='play';j++){
          if(j%6===0){
            if(policy==='sweep')s.aim=.66*Math.sin(s.time*2);
            else if(policy!=='idle'){
              steer(i%2?-1:1);
              if(!s.elite&&!s.fork&&!s.convoy&&policy==='expert'){
                const danger=s.hazards.find(h=>!h.fired&&h.age>.6);
                const treat=s.actors.find(e=>['med','medic','beacon','battery'].includes(e.type)&&e.z>.29&&e.z<s.z);
                const closest=s.actors.filter(e=>enemies[e.type]&&e.z<s.z).sort((a,b)=>b.z-a.z)[0];
                if(danger)s.aim=danger.x>0?-.63:.63;
                else if(treat)s.aim=treat.x;
                else if(closest)s.aim=closest.x
              }
            }
          }
          update(.02)
        }
        runs.push({bosses:s.bosses,score:s.score});
      }
      const wins=runs.filter(r=>r.bosses>0).length;
      const scores=runs.map(r=>r.score).sort((a,b)=>a-b);
      console.log(policy,{firstBossWins:wins,medianScore:(scores[15]+scores[16])/2});
    }
    return
  }
  const starts=[], bosses=[], jobs=[];
  for(let i=0;i<24;i++){
    start();
    starts.push(region(0).name);bosses.push(region(1).boss);
    jobs.push(region(2).kind);
    if(i)assert.notEqual(bosses[i],bosses[i-1]);
    if(i)assert.notEqual(starts[i],starts[i-1]);
    if(i%7===6)assert.equal(new Set(starts.slice(-7)).size,7);
    if(i%3===2)assert.equal(new Set(jobs.slice(-3)).size,3);
    if(i%4===3)assert.equal(new Set(bosses.slice(-4)).size,4);
  }
  for(const side of [-1,1]){
    start();s.inv=120;step(s.route.forkAt+.5);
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
    start();s.route.stages[2]={...escorts[0],...detours[0]};enterChapter(2);step(.55);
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
      if(e.type==='boss'){
        s.aim=e.guards.find(h=>!h.gone&&!h.passed)?.x??e.x
      }else if(e.type==='warden'){
        const fuse=s.actors.find(a=>a.type==='fuse'&&!a.gone);
        s.aim=fuse?fuse.x:e.open?e.x:railCentre(e.rail)
      }else if(e.type==='choir')s.aim=e.open?e.x:e.echo.gap*.67;
      else s.aim=e.cycle<1.6?e.trapX:e.cycle<2.6?-e.trapX:e.x;
    }else s.aim=.66*Math.sin(s.time*2);
  }
  // With normal health, exercise the entire fight including movement and hits.
  for(const name of ['choir','warden','borer','boss']){
    const boss=arena(name);
    keys.add('Space');
    for(let i=0;i<2000 && !boss.gone;i++)step(.01,steer);
    assert.equal(mode,'play',name);
    assert.ok(boss.gone,name);
    assert.equal(s.elite,null);
    assert.equal(s.trophy,name);
    assert.ok(!trophyActive());
    assert.ok(s.midClear>0);
    if(name==='warden')assert.equal(boss.round,2);
  }
  // Play the escort itself. Neither guarding the van nor missing both
  // sirens should grant adrenaline, even when the hull is intact.
  for(const strategy of ['guard','lure','ignore']){
    start();s.route.stages[2]={...escorts[0],...detours[0]};enterChapter(2);s.box=99;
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
  for(const kind of ['relay','hunt']){
    for(const complete of [true,false]){
      start();s.inv=15;s.box=99;s.route.order=[0,2,1,3];
      s.route.stages[2]=detours.find(job=>job.kind===kind);enterChapter(2);
      if(complete&&kind==='hunt')keys.add('Space');
      step(8.15,()=>{
        const goal=s.actors.find(e=>e.marked||e.type==='battery');
        s.aim=complete?(goal?.x??0):.96
      });
      assert.equal(s.chapter,1);
      assert.equal(kind==='hunt'?s.droneUntil>s.time:s.shield,complete,kind)
    }
  }
  for(const kind of Object.keys(trophies)){
    start();s.trophy=kind;s.trophyAt=0;spawn('brute',.55,.32);
    volley();assert.ok(trophyActive());
    if(kind==='choir')assert.equal(s.bullets.length,3);
    if(kind==='boss')assert.ok(s.ally);
    if(kind==='borer')assert.ok(s.crack);
    if(kind==='warden')assert.equal(s.arcs.length,1);
    render();s.inv=15;step(s.route.forkAt+.2);assert.ok(!trophyActive());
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
    assert.equal(mode,'play');
    assert.equal(fought.size,4);
    assert.ok(s.trip>6);
    const order=side<0?[0,1,3]:[0,2,1,3];
    for(let i=0;i<visited.length;i++){
      assert.equal(visited[i],(1+Math.floor(i/order.length))+'-'+order[i%order.length]);
    }
    const score=s.score, health=s.hp,trip=s.trip;
    pause();play();assert.equal(s.trip,trip);assert.equal(s.score,score);assert.equal(s.hp,health);
    step(1);assert.equal(mode,'play');
  }
  for(const [shortcut,hits,expected] of [[true,0,1500],[true,1,1000],[false,0,1000]]){
    const e=arena('choir');e.open=true;s.shortcut=shortcut;s.hits=hits;
    damageTarget(e,e.maxHp,hurtbox(e));assert.equal(s.score,expected);
    assert.equal(s.bosses,1);assert.ok(s.finish);render();
  }
  start();s.actors=[];charge(4);graze();assert.ok(electrified());
  for(const x of [0,-.7,.7])spawn('runner',x,.34);
  fire(0);assert.equal(s.kills,3);assert.equal(s.arcs.length,2);
  step(.2);assert.equal(s.arcs.length,0);
  start();assert.equal(s.kills,0);assert.equal(s.charge,0);assert.ok(!electrified());
  assert.equal(Number(localStorage.getItem('trassa17-best')),best);
  // A new game keeps the record but does not keep the previous run's buffs.
  s.score=best+10;const record=s.score;end();
  window.onkeydown({code:'Space',preventDefault(){}});
  assert.equal(mode,'play');assert.equal(s.score,0);assert.equal(s.recordTarget,record);
  assert.ok(keys.has('Space'));assert.equal(s.trophy,null);
  window.onkeyup({code:'Space'});
  for(let i=0;i<8;i++){
    start();keys.add('Space');step(60);
    assert.equal(mode,'over');
  }

}
runInNewContext(game+'\n('+exercise.toString()+')()',scope,{filename:'game-simulation.js'});
console.log('Game checks passed');
