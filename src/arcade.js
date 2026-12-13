// One charge per kill, two for a close dodge. No extra button on touch screens.
const fullCharge=6;
function electrified(){return s.thunder>s.time}
function charge(n=1){
 if(electrified())return;
 s.charge=Math.min(fullCharge,s.charge+n);
 if(s.charge<fullCharge)return;
 s.charge=0;s.thunder=s.time+4.5;
 const tip=muzzle();
 particles(tip,'#73f8ff',17,110);
 sound('charge')
}
function graze(){
 if(s.inv>0||s.lastGraze+.4>s.time)return;
 // Boss patterns repeat until the player attacks. Limit points for stalling.
 if(s.elite&&++s.elite.grazes>3)return;
 s.lastGraze=s.time;
 charge(2);gain(45,{x:s.x,z:s.z,type:'hero'},'РИСК +45');
 sound('graze')
}
function arcShot(hit,point){
 if(!electrified())return;
 // Bounce to separate enemies, never through an invulnerable boss or its objectives.
 let from=point;
 const seen=new Set([hit]);
 for(let hop=0;hop<2;hop++){
   let next,dist=Infinity;
   for(const e of s.actors){
     if(e.gone||seen.has(e)||!enemies[e.type]||elite(e)||e.z<-.3||e.z>s.z)continue;
     const b=oval(e),d=Math.hypot(b.x-from.x,b.y-from.y);
     if(d<dist){dist=d;next=e}
   }
   if(!next)break;
   const to=oval(next);
   s.arcs.push({from,to,ttl:.14});seen.add(next);
   damageTarget(next,2,to);from=to
 }
}
function scoreKill(e){
 if(e.guard&&e.parent.round>2)return;
 s.streak=s.time-s.lastKill<1.85?s.streak+1:1;s.lastKill=s.time;
 s.longest=Math.max(s.longest,s.streak);s.kills++;
 const mult=Math.min(3,1+Math.floor(s.streak/3));
 if(!elite(e)){
   gain(enemies[e.type].points*mult,e);
   charge();
   if(e.marked&&++s.hunt===3){
     s.droneX=s.x;s.droneUntil=s.time+14;s.droneShot=0;
     msg('Все метки сбиты · дрон прикроет тебя',2)
   }
   return
 }
 s.bosses++;s.trophy=e.type;s.trophyAt=0;
 const bonus=s.shortcut&&!s.hits;
 const points=enemies[e.type].points*(bonus?1.5:1);
 gain(points,e);
 s.report=bonus?'Без единого удара · +50% за босса':
   s.shortcut?'Пост пройден · премия упущена':
   region(2).kind==='convoy'?(s.savedVan?'«Медики дома. Веди следующую машину»':'«Потеряли машину. Есть ещё вызов»'):
   region(2).kind==='relay'?(s.linked?'«Слышим тебя. Следующий пост в эфире»':'«Помехи. Переходим на запасную частоту»'):
   s.hunt===3?'«Дрон засёк новую стаю»':'«Они уходят к следующему посту»';
 const b=oval(e);
 s.finish={x:b.x,y:b.y,age:0};
 s.shake=.34;s.stains.length=0;
 particles(b,'#ffb554',42,228);particles(b,'#98fff2',24,176);
 sound('finish');saveBest()
}

// The pack guards the alpha. Eliminate both hounds for a longer opening.
// Missed hounds cross the player's line once and the boss still becomes vulnerable.
function loosePack(e){
 e.open=false;e.cycle=0;e.round++;e.stopped=0;e.guards=[];
 const side=e.round%2?1:-1;
 for(const lane of [side,-side]){
   spawn('hound',lane*.64,.21);
   const h=s.actors.at(-1);
   h.parent=e;h.guard=true;h.hp=h.maxHp=2;
   h.delay=lane===side?0:.57;h.lureX=h.x;h.lured=true;
   e.guards.push(h)
 }
}
function tickAlpha(e,dt){
 e.cycle+=dt;e.age+=dt;e.hit=Math.max(0,e.hit-dt);e.shieldCue=Math.max(0,e.shieldCue-dt);
 if(!e.open&&e.guards.every(h=>h.gone||h.passed)){
   e.open=true;e.cycle=0;
   const clean=e.stopped===2;
   e.window=clean?2.45:1.55;
   if(clean){s.surge=.28;msg('Стая разбита · бей Вожака',1.25)}
   else{callStorm(s.x);msg('Вожак открыт · уходи от молнии',1.15)}
 }else if(e.open&&e.cycle>=e.window)loosePack(e);
 const target=e.open?Math.sin(e.age*1.95)*.52:0;
 e.x+=(target-e.x)*(1-Math.exp(-dt*7));
 e.z+=((e.open?.55:.33)-e.z)*(1-Math.exp(-dt*4))
}
function runGuard(e,dt){
 e.delay-=dt;
 if(e.delay>0)return;
 e.walk=(e.walk||0)+dt*12;e.z+=dt*(.265+Math.min(.07,.012*s.trip));
 if(!e.passed&&e.z>=s.z-.025){
   e.passed=true;
   if(Math.abs(s.x-e.x)<.21)damage()
 }
 if(e.z>1.04)e.gone=true
}

// A defeated boss lends its signature attack until the next fork.
const trophies={
 choir:'ХОР · ЗАЛП ВЕЕРОМ',
 warden:'СТОРОЖ · УДАР С НЕБА',
 borer:'БУР · ПРОЛОМ ПОЛОСЫ',
 boss:'ВОЖАК · ГОНЧАЯ НА ТВОЕЙ СТОРОНЕ'
};
function trophyActive(){return s.trophy&&s.chapter===0&&!s.fork}
function volley(){
 s.flash=.1;sound('shot');
 if(s.mod==='СПАРКА'){fire(-.11);fire(.11,true)}else fire(0);
 s.shot=s.adrenaline>s.time?(s.mod==='ТУРБО'?.066:.091):s.mod==='ТУРБО'?.09:.185;
 if(!trophyActive()||s.time<s.trophyAt)return;
 const kind=s.trophy;
 if(kind==='choir'){
   fire(-.48,true);fire(.48,true);s.trophyAt=s.time+.42;return
 }
 const targets=s.actors.filter(e=>enemies[e.type]&&!e.gone&&e.z<s.z&&e.z>-.12);
 if(!targets.length)return;
 const nearest=targets.reduce((a,b)=>a.z>b.z?a:b);
 if(kind==='warden'){
   const to=oval(nearest);
   s.arcs.push({from:{x:to.x*.4+120,y:38},to,ttl:.21});
   damageTarget(nearest,4,to);
 }else if(kind==='borer'){
   s.crack={x:s.x,until:s.time+.45};
   for(const e of targets)if(Math.abs(s.x-e.x)<.31)damageTarget(e,5,oval(e))
 }else{
   s.ally={type:'hound',age:0,x:s.x,z:s.z-.04,target:nearest,facing:nearest.x<s.x?-1:1}
 }
 s.trophyAt=s.time+1.35
}
function tickAlly(dt){
 const a=s.ally;
 if(!a)return;
 a.age+=dt;a.z-=dt*1.35;
 a.x+=clamp(a.target.x-a.x,-dt*4,dt*4);
 for(const e of s.actors){
   if(e.gone||elite(e)||!enemies[e.type]||Math.abs(e.x-a.x)>.23||Math.abs(e.z-a.z)>.052||e.bit)continue;
   e.bit=true;damageTarget(e,4,oval(e))
 }
 if(a.z<-.2)s.ally=null
}
