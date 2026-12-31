'use strict';
const $=s=>document.querySelector(s), canvas=$('canvas'), g=canvas.getContext('2d');
const W=400,H=700,horizon=158,steerSpeed=1.8,restDepth=.84,minDepth=.746,maxDepth=.892;
let anchorY=0,originZ=restDepth;
const enemies={walker:{hp:2,speed:.112,points:10},runner:{hp:1,speed:.188,points:20},brute:{hp:6,speed:.086,points:40}};
Object.assign(enemies,{hound:{hp:1,speed:.195,points:18},siren:{hp:3,speed:.105,points:30},boss:{hp:17,speed:.064,points:180}});

const rand=(a,b)=>a+Math.random()*(b-a),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
let mode='intro',s,keys=new Set(),pointer=null,anchor,origin,last=0;
function fresh(){
 return {
  focusUntil:0,focusRound:-1,precisionRound:-1,lastShot:-2,jumpReady:0,jumpBuffer:0,rampJump:false,lean:0,stepAt:0,
  depth:0,stage:0,km:0,build:{},slots:[],route:{weather:'sun'},
  charge:0,thunder:0,arcs:[],lastGraze:-1,longest:0,trophy:null,rounds:0,beat:0,lastDamage:-10,green:0,ricochet:0,signUntil:0,
  kills:0,saves:0,scars:0,hearts:3,chapter:0,trip:1,
  z:restDepth,prevZ:restDepth,aimZ:restDepth,local:0,prevSky:"land",
  elite:null,aid:[],adrenaline:0,vanFinished:0,hazards:[],stains:[],
  surge:0,slowUntil:0,prevX:0,delta:0,pace:.165,distance:0,stride:0,vx:0,
  convoy:null,streak:0,lastKill:-10,ride:null,airborne:false,altitude:0,rise:0,landing:0,
  droneX:0,droneUntil:0,droneShot:0,blasts:[],
  time:0,x:0,aim:0,hp:3,score:0,inv:0,shield:false,mod:'',until:0,
  shot:0,flash:0,falls:[],rings:[],flashDir:-1.55,shake:0,radio:null,spawn:3.65,box:2.7,
  actors:[],bullets:[],sparks:[],note:'',noteUntil:0
 }
}
s=fresh();

const lootKinds=['arms','med','mystery'];
Object.assign(enemies,{spore:{hp:3,speed:.14,points:35},choir:{hp:15,speed:0,points:600},warden:{hp:23,speed:0,points:1200}});
Object.assign(enemies,{needle:{hp:3,speed:.165,points:45},sac:{hp:4,speed:.114,points:50},plate:{hp:6,speed:.090,points:70},borer:{hp:20,speed:0,points:1350}});
function touches(e,fromZ=e.z,fromX=s.x){return contact(e,fromZ,fromX,e.type==='boss'?.315:e.type==='brute'?.253:e.type==='hound'?.195:.166,e.type==='hound'?.032:.028)}
function burst(e,color){const [x,y]=project(e.x,e.z);particles({x,y:y-14},color,9,83)}
function gain(points){s.score+=Math.round(points)}
function heal(){
 if(s.hp<s.hearts){s.hp++;s.green=s.time+.48;sfx('heal')}
 else gain(45)
}
function collect(e){
 if(e.type==='med'||e.type==='medic'){heal();return}
 sfx('pick');
 if(e.type==='beacon'){s.droneX=s.x;s.droneUntil=s.time+10;s.droneShot=0;return}
 if(e.type==='battery'){if(!s.radio)return;if(++s.radio.count===3){gain(250);s.shield=true;s.radio=null;s.adrenaline=s.time+6}return}
 if(e.type==='mystery'&&!s.shield&&Math.random()<.16){s.shield=true;return}
 s.mod=Math.random()<.5?'СПАРКА':'ТУРБО';s.until=s.time+(s.build.cells?13:8)
}
function applyShot(hit,pt,close,shot){
 const round=shot.round;
 const crit=s.build.crit&&round%4===0;
 const counter=elite(hit)&&isOpen(hit)&&coreReady(hit)&&shot.precise;
 if(counter){
   hit.countered=true;s.shake=Math.max(s.shake,.16);
   sfx('parry');feedback('В ЯДРО  +2')
 }
 const n=shot.through?2:(close?2:1)*(crit?2:1)+(shot.charged?1:0)+(counter?2:0)
   +(s.build.focus&&elite(hit)&&shot.depth<.81&&round%2===0?1:0);
 damageTarget(hit,n,pt);
 if(!enemies[hit.type]||elite(hit))return;
 arcShot(hit,pt);
 let chain=s.build.chain&&round%6===0&&s.chainRound!==round?2:0;if(chain)s.chainRound=round;

 if(!chain&&!(s.build.splash&&hit.gone))return;
 for(let a of s.actors){if(a.gone||a===hit||!enemies[a.type]||elite(a)||a.z>s.z)continue;
 const dx=Math.abs(a.x-hit.x),dz=hit.z-a.z;
 if(s.build.splash&&hit.gone&&dx<.52&&Math.abs(dz)<.26)damageTarget(a,2,oval(a));
 else if(chain&&dx<.9){chain--;const q=oval(a);s.bullets.push({a:pt,b:q,ttl:.088,blue:true});damageTarget(a,2,q)}
 }
 if(hit.gone&&s.build.splash)s.blasts.push({x:hit.x,z:hit.z,age:0})
}

function spawn(type,x=rand(-.88,.88),z=-.24,extraHp=0){
 const hp=enemies[type].hp+extraHp;
 const e={type,x,base:x,z,hp,maxHp:hp,hit:0,age:0,armour:type==='plate'?4:0};
 s.actors.push(e);return e
}
function sendAid(v,boost){
 s.aid.push({x:v.x,z:v.z,age:0,boost});
}
function tickAid(dt){
 for(const pack of s.aid){
   pack.age+=dt;
   if(pack.age<.42||pack.delivered)continue;
   pack.delivered=true;
   if(pack.boost){s.adrenaline=s.time+6;s.saves++;s.shield=true;sfx('heal')}
   else {s.mod='ТУРБО';s.until=s.time+4}
   s.blasts.push({x:s.x,z:s.z,age:0})
 }
 s.aid=s.aid.filter(pack=>!pack.delivered)
}
function finishConvoy(v){
 if(v.exit)return;
 v.exit=true;s.convoy=null;v.departAge=0;s.vanFinished=s.time;
 if(v.hull>0){gain(160,v);sendAid(v,true)}
 else sfx('blast')
}
function aidForKill(e){
 const van=e.pursuit;
 if(van&&!van.exit&&!van.sent){van.sent=true;sendAid(van,false)}
}
function destroy(e){
 if(e.gone)return;
 aidForKill(e);
 e.gone=true;e.side=Math.sign(e.x-s.x)||1;
 s.falls.push({...e,drop:true,ttl:.65});
 // The pack can respawn indefinitely if the player stalls the boss.
 if(e.type==='hound'&&s.elite?.type==='boss'&&s.elite.round>=6)return;
 s.streak=s.time-s.lastKill<1.6?s.streak+1:1;s.lastKill=s.time;
 const mult=Math.min(3,1+Math.floor(s.streak/3));
 gain(enemies[e.type].points*mult);
 s.longest=Math.max(s.longest,s.streak);s.kills++;if(!elite(e)){charge();sfx('kill')}}
function emp(e){
 if(e.gone)return;e.gone=true;sfx('blast');s.shake=.32;s.blasts.push({x:e.x,z:e.z,age:0});const p=project(e.x,e.z);particles({x:p[0],y:p[1]-12},'#7efbe2',30,160);
 for(const a of s.actors){if(a.gone||a===e)continue;
 // A successful counter also stops the hound mid-leap.
 if(!(e.mine&&a.type==='hound')&&((a.x-e.x)/.79)**2+((a.z-e.z)/.24)**2>1)continue;
 if(a.type==='coil'){if(a.mine)detonate(a);else emp(a);continue}if(!enemies[a.type])continue;
 damageTarget(a,5,oval(a))}
}
function targetable(e){return !!enemies[e.type]||e.type==='coil'&&(!e.mine||s.hunt?.phase==='counter')||e.type==='fuse'||e.type==='node'}
function droneTick(dt){
 if(s.droneUntil<=s.time&&!s.build.bot)return;const slot=s.x>.6?s.x-.34:s.x<-.6?s.x+.34:s.x+.31;s.droneX+=(slot-s.droneX)*(1-Math.exp(-dt*3.4));s.droneShot-=dt;if(s.droneShot>0)return;
 const targets=s.actors.filter(a=>enemies[a.type]&&!a.gone&&a.z>.10&&a.z<s.z);
 if(!targets.length)return;const e=targets.reduce((a,b)=>a.z>b.z?a:b),b=oval(e);
 s.droneShot=s.build.bot?.46:.60;s.bullets.push({a:dronePoint(),b,ttl:.088,blue:true});particles(b,'#8de6ed',5,70);e.droneHit=true;damageTarget(e,1,b);e.droneHit=false
}
const elite=e=>['choir','warden','borer','boss'].includes(e.type);
function plateOpen(e){return !e.armour||e.age%2.85>1.25}
function tickMissile(h){
 const acid=h.kind==='acid',due=acid?1.26:1.04;
 h.z+=s.delta;
 if(!h.launch){
   if(!h.owner||h.owner.gone||h.owner.z>=1.17){h.cancel=true;return}
   if(h.age<due*.47)return;
   h.launch=missileLaunch(h.owner);h.owner=null;sfx('spit')
 }
 if(h.age<due||h.fired)return;
 h.fired=true;
 if(acid)addStain({x:h.x,z:h.z},'#8fb540',true);
 const miss=Math.abs(s.x-h.x),radius=acid?.22:.18;
 if(Math.abs(s.z-h.z)<.039){
   if(miss<radius&&s.altitude<.42)damage();
   else if(miss<radius+.085)graze()
 }
 const [x,y]=project(h.x,h.z);particles({x,y},acid?'#bee463':'#ffd098',9,67)
}
function choirNode(e){
 const x=choirGap(e)*.64||.45*(e.round%2?1:-1);
 s.actors.push({type:'node',x,z:.47,hp:3,maxHp:3,parent:e,hit:0});
}
function drillTick(e,dt){
 e.age+=dt;e.cycle+=dt;e.hit=Math.max(0,e.hit-dt);e.shieldCue=Math.max(0,e.shieldCue-dt);
 const t=e.cycle;
 if(t<1.6){e.aimX=s.x;e.trapped=false}
 if(t>=1.6&&e.pattern===0){e.pattern=1;e.lockX=e.aimX||0}
 const target=e.pattern?e.lockX:e.aimX;
 e.x+=(target-e.x)*(1-Math.exp(-dt*7));
 if(t>=2.56&&e.pattern===1){
   e.pattern=2;e.trapped=Math.abs(e.lockX-e.trapX)<.30;
   if(Math.abs(s.x-e.lockX)<.275)damage();
   s.shake=.28;s.blasts.push({x:e.lockX,z:.76,age:0});
   if(e.trapped)sfx('pick')
 }
 if(e.pattern===2&&t>=3.10&&s.trip>=3&&e.hp<e.maxHp*.55){e.pattern=3;s.hazards.push({kind:'fissure',x:s.x,age:0,fired:false})}
 const destZ=t<1.6?.31:t<2.56?.58:.65;
 e.z+=(destZ-e.z)*(1-Math.exp(-dt*4));
 if(t>(e.trapped?5.0:3.58)){e.round++;e.cycle=0;e.pattern=0;e.trapped=false;e.trapX=-e.trapX}
}
function fuseCount(){return s.actors.filter(a=>a.type==='fuse'&&!a.gone).length}
function choirGap(e){return [-1,1,0,1,-1,0][(e.round+(s.trip-1)%3)%6]}
function coreStart(e){return .14+1.10+railTime(e.reforged||s.trip>=3)+.02}
function tickElite(e,dt){
 if(e.type==='boss'){titan(e,dt);return}if(e.type==='borer'){drillTick(e,dt);return}
 if(e.overload>0){e.overload=Math.max(0,e.overload-dt);e.x+=(e.overloadX-e.x)*(1-Math.exp(-dt*4));e.hit=Math.max(0,e.hit-dt);return}
 if(e.stun>0){e.stun-=dt;e.hit=Math.max(0,e.hit-dt);return}
 e.age+=dt;e.cycle+=dt;e.hit=Math.max(0,e.hit-dt);e.shieldCue=Math.max(0,e.shieldCue-dt);
 const choir=e.type==='choir',circuit=!choir&&fuseCount()>0;
 const period=choir?(e.double?5.4:3.85):circuit?2.45:coreStart(e)+2.82;
 if(e.cycle>=period){e.cycle-=period;e.round++;e.pattern=0;for(const a of s.actors)if(a.type==='node'&&a.parent===e)a.gone=true;e.double=e.hp<=e.maxHp*.55||s.trip>=3}
 let targetX;
 if(choir){
   const lane=choirGap(e);
   if(e.pattern===0&&e.cycle>=.30){
     e.pattern=1;if(e.round%2===1)choirNode(e);s.hazards.push({kind:'echo',gap:lane,age:0,fired:false})
   }
   if(e.double&&e.pattern===1&&e.cycle>=1.88){
     e.pattern=2;s.hazards.push({kind:'echo',gap:lane===0?1:0,age:0,fired:false})
   }
   const finalGap=e.double?(lane===0?1:0):lane;
   targetX=finalGap*.57+.12*Math.sin(e.age*1.9)
 }else if(circuit){
   targetX=.22*Math.sin(e.age*1.2);
   if(!e.pattern&&e.cycle>=.35){e.pattern=1;callStorm(s.x)}
 }else{
   const side=(e.round+s.trip-1)%2?1:-1;targetX=(e.reforged||s.trip>=3?side:-side)*.51;
   if(!e.pattern&&e.cycle>=.14){
     e.pattern=1;s.hazards.push({kind:'rail',side,reverse:e.reforged||s.trip>=3,age:0,pulse:0});
   }
   if(s.hp===1&&!e.kitOffered&&e.cycle>=coreStart(e)){
     e.kitOffered=true;s.actors.push({type:'med',fieldKit:true,parent:e,x:targetX,z:minDepth+.023})
   }
   if(e.double&&e.pattern===1&&e.cycle>=coreStart(e)+.80){
     e.pattern=2;callStorm(s.x)
   }
 }
 e.x+=(targetX-e.x)*(1-Math.exp(-dt*2.7));e.z+=(.44-e.z)*(1-Math.exp(-dt*.9))
}
function isOpen(e){if(e.type==='boss')return e.open;
 if(e.type==='borer')return e.trapped&&e.cycle>=2.56&&e.cycle<4.96;
 if(e.stun>0)return true;
 if(e.type==='choir'&&s.actors.some(a=>a.parent===e&&!a.gone))return false;
 if(e.type==='choir')return e.cycle>=(e.double?3.46:1.75)&&e.cycle<(e.double?5.18:3.58);
 return !fuseCount()&&(e.overload>0||(e.cycle>=coreStart(e)&&e.cycle<coreStart(e)+2.75))
}
function tickHazards(dt){
 for(const h of s.hazards){
 if(h.cancel)continue;
 h.age+=dt;if(h.kind==='rock')h.z+=s.delta;
 if(h.kind==='quill'||h.kind==='acid'){tickMissile(h);continue}
 if(h.kind==='rail'){
   h.pulse-=dt;
   if(h.age>=1.10&&h.age<1.10+railTime(h.reverse)&&h.pulse<=0&&Math.abs(s.x-railCentre(h))>.295){damage();h.pulse=.65}
   continue
 }
 const at=h.kind==='echo'?1.68:h.kind==='rock'?1.26:h.kind==='bolt'?strikeAt:1.12;
 if(h.age>=at&&!h.fired){h.fired=true;
 const radius=h.kind==='rock'?.272:h.kind==='bolt'?boltRadius:.245;
 const danger=h.kind==='echo'?Math.abs(s.x-h.gap*.67)>.31:Math.abs(s.x-h.x)<radius;
 const miss=Math.abs(s.x-(h.kind==='echo'?h.gap*.67:h.x));
 if(!danger&&(h.kind!=='rock'||Math.abs(s.z-h.z)<.045)&&(h.kind==='echo'?miss>.22:miss<.33))graze();
 if(danger&&(h.kind!=='rock'||Math.abs(s.z-h.z)<.045)){
   if(h.kind==='echo'&&s.altitude>=.40)graze();
   else damage()
 }
 if(h.kind==='rock'||h.kind==='fissure'){const [x,y]=project(h.x,h.kind==='rock'?h.z:s.z);particles({x,y},'#c5a078',18,106);s.shake=Math.max(s.shake,.19)}
 if(h.kind==='bolt'&&mode==='play')discharge(h)}
 }
 s.hazards=s.hazards.filter(h=>!h.cancel&&!(h.fired&&(h.kind==='quill'||h.kind==='acid'))&&h.age<(h.kind==='echo'?2.03:h.kind==='rail'?1.10+railTime(h.reverse):h.kind==='rock'?1.52:1.49));
 for(const stain of s.stains){stain.ttl-=dt;stain.z+=s.delta;
 if(stain.danger&&!stain.spent&&stain.ttl>0&&s.altitude<.12&&contact(stain,stain.z-s.delta,s.prevX,.155,.018)){
 stain.spent=true;s.slowUntil=s.time+(s.build.boots?.3:1.15)}}
 s.stains=s.stains.filter(a=>a.ttl>0&&a.z<1.12);s.surge=Math.max(0,s.surge-dt)
}
function damageTarget(e,n,point){
 if(e.gone)return;
 if(e.type==='node'){
   e.hp-=n;particles(point,'#ffb080',5,70);if(e.hp<=0){e.gone=true;e.parent.stun=1.65;s.hazards=s.hazards.filter(h=>h.kind!=='echo');s.blasts.push({x:e.x,z:e.z,age:0});sfx('pick')}
   return
 }
 if(e.type==='plate'&&!plateOpen(e)){if(!e.droneHit)reflect(e);e.armour=Math.max(0,e.armour-n);e.hit=.12;particles(point,'#ffd991',8,95);if(!e.armour)tone(700,240,.12,.17,'triangle');return}
 if(elite(e)&&!isOpen(e)){if(e.shieldCue<=0)particles(point,'#b7dbea',5,52);e.shieldCue=.14;return}
 e.hp-=n;e.hit=.15;e.side=Math.sign(e.x-s.x)||1;e.stagger=e.pack ? .035 : .105;
 const goo=['sac','spore','siren'].includes(e.type),metal=e.type==='plate'||e.type==='brute'||e.type==='warden'||e.type==='fuse';
 const color=goo?'#a1dc58':metal?'#ffcd79':'#ab4b34';particles(point,color,e.hp>0?7:15,goo?75:112);
 if(!metal){
   for(let i=0;i<(goo?6:3);i++){s.sparks.push({x:point.x,y:point.y,dx:e.side*rand(8,38)+rand(-28,28),dy:rand(-72,-18),r:rand(1.2,2.7),ttl:rand(.16,.36),color,glob:true})}
 }
 s.rings.push({...point,ttl:.12});
 if(enemies[e.type]&&!elite(e)){
   e.kick=(e.kick||0)+e.side*(e.type==='brute'?.06:.23)*Math.min(n,2);
   if(e.hp<=0)e.throwSpeed=Math.min(1.7,.78+.22*n)
 }
 if(goo||(!metal&&e.hp<=0))addStain(e,goo?'#6da447':'#874935',e.type==='spore'&&e.hp<=0);
 if(e.type==='warden'&&e.hp>0&&e.hp<=e.maxHp*.52&&!e.reforged){
   e.reforged=true;e.overload=0;e.round++;e.pattern=0;e.cycle=0;s.hazards.length=0;
   const side=s.x>=0?-1:1;s.actors.push({type:'fuse',hp:4,maxHp:4,x:side*.72,z:.48,hit:0});tone(520,175,.44,.2,'triangle')
 }
 if(e.hp>0)return;
 if(e.type==='sac'){for(const side of [-1,0,1])addStain({x:clamp(e.x+side*.19,-1,1),z:e.z-.04*Math.abs(side)},'#a2af33',true)}
 if(e.type==='fuse'){e.gone=true;gain(80,e);s.surge=.38;s.blasts.push({x:e.x,z:e.z,age:0});if(s.elite&&!fuseCount()){
   s.elite.cycle=0;s.elite.pattern=0;s.elite.round=0;s.hazards.length=0;
   s.elite.overload=s.elite.reforged?0:1.55;s.elite.overloadX=e.x*.77;sfx('pick')
 };return}
 if(elite(e)){defeated(e);for(const a of s.actors)if(a.parent===e)a.gone=true;
 s.elite=null;s.hazards.length=0}
 destroy(e)
}
function reflect(e){
 if(s.time<(s.ricochet||0)||e.z>.68)return;
 s.ricochet=s.time+1.6;
 s.hazards.push({kind:'quill',owner:null,x:s.x,z:s.z-s.pace*1.04,age:0,fired:false,ricochet:true,launch:missileLaunch(e)});
 hint('plate','Панцирь отражает пули. Смени полосу')
}
function titan(e,dt){
 e.age+=dt;e.cycle+=dt;e.hit=Math.max(0,e.hit-dt);e.shieldCue=Math.max(0,e.shieldCue-dt);
 const t=e.cycle,late=e.hp<e.firstHp*.48,m=e.round%3;
 if(t<.88)e.target=clamp(s.x,-.82,.82);
 const side=e.round%2?1:-1;
 if(!e.pattern&&t>=.88){
 e.pattern=1;e.lock=e.target;sfx('alarm');
 if(m===0){
   spawn('hound',side*.78,.13);
   if(late||s.depth>=6)spawn('hound',-side*.78,-.06)
 }
 if(m===0)s.hazards.push({kind:'fissure',x:e.lock,age:0,fired:false});
 if(m===1)s.hazards.push({kind:'echo',gap:side,age:0,fired:false});
 if(m===2)s.hazards.push({kind:'rail',side,reverse:late,age:0,pulse:0});
 }
 let due=m===0?2:m===1?2.56:1.98+railTime(late);
 if(e.pattern===1&&t>=due){e.pattern=2;s.shake=.35;sfx('blast');s.blasts.push({x:e.x,z:.6,age:0});if((late||s.depth>=6)&&m!==2)callStorm(s.x)}
 e.open=t>=due+.14&&t<due+2.86;
 let goal=e.open?side*.36:m===0?e.target:m===1?-side*.41:0;
 e.x+=(goal-e.x)*(1-Math.exp(-dt*3.4));e.z+=((e.open?.55:.35)-e.z)*(1-Math.exp(-dt*4));
 if(t>=due+3.16){e.pattern=0;e.cycle=0;e.round++;e.open=false}
}
function damage(){
 if(mode!=='play'||s.done||s.inv>0||s.fork)return;
 s.hurtAt=s.time;s.streak=0;if(s.shield)s.shield=false;else s.hp--;s.inv=s.build.boots?1.8:1.28;s.shake=.37;sfx('hit');s.lastDamage=s.time;s.chill=s.time+(s.hp<=1?3.5:1.45);
 if(s.hp<=0)end()
}
function update(dt){
 s.time+=dt;s.inv-=dt;s.flash-=dt;s.shot-=dt;s.spawn-=dt;s.box-=dt;s.shake=Math.max(0,s.shake-dt);
 if(s.time>=s.until)s.mod='';
 director(dt);if(mode!=='play')return;
 const wave=1+Math.min(s.depth,10),targetPace=s.elite?.002:s.speedGoal;
 s.pace+=(targetPace-s.pace)*(1-Math.exp(-dt*2));const ds=dt*s.pace;s.delta=ds;s.distance+=ds;const fromX=s.x;s.prevX=fromX;s.prevZ=s.z;
 steerHero(dt,ds);
 for(const blast of s.blasts){blast.age+=dt;blast.z+=ds}s.blasts=s.blasts.filter(b=>b.age<.43);


 tickHazards(dt);if(mode!=='play')return;
 const active=!s.elite&&!s.done&&s.at>s.pauseTill&&!s.fork&&!s.hunt;
 if(active&&s.spawn<=0&&s.time>s.chill){
 const pool=s.depth<6?pools[s.stage]:pools[2+s.stage%4];
 let type=pick(pool);if(!s.depth&&s.at<4)type='walker';
 if(s.actors.filter(a=>enemies[a.type]&&!a.gone).length<(s.depth<2?5:8)){
   const tougher=!s.convoy&&(type==='runner'||type==='hound'||s.depth>=2);
   spawn(type,rand(-.88,.88),-.24,tougher?1:0)
 }
 const base=.92-.055*Math.min(s.depth,5)-.12*s.pressure;
 s.spawn=s.convoy?2.54:rand(.8,1.22)*base*(s.hp===1?1.21:1)
 }
 if(active&&!s.convoy&&s.box<=0){
 const kind=s.hp===1&&!s.mercy?'med':pick(s.hp<s.hearts&&!s.mercy&&s.depth<2?['med','arms','mystery','arms','beacon']:['mystery','arms','arms','beacon']);
 if(kind==='med')s.mercy=true;s.actors.push({type:kind,x:rand(-.81,.81),z:.055});s.box=rand(13,17)
 }
 if((pointer!==null||keys.has('Space'))&&s.shot<=0&&!s.fork&&!s.done){
 s.rounds++;
 if(s.time-s.lastShot>.32)s.precisionRound=s.rounds;
 if(s.focusUntil>s.time){s.focusRound=s.rounds;s.focusUntil=0}
 s.lastShot=s.time;s.flash=.1;sfx('shot');fire(0);useTrophy();
 if(!reducedMotion){
   const p=weapon(heroPose()).pivot;
   s.sparks.push({...p,dx:71+16*Math.sin(s.rounds),dy:-55,r:1.55,ttl:.37,color:'#ffce77'})
 }
 if(s.mod==='СПАРКА'||s.build.spark&&s.rounds%3===0){fire(-.37);fire(.37)}
 s.shot=(s.mod==='ТУРБО'?.101:s.adrenaline>s.time?.118:.188)*(s.build.turbo?.82:1)
 }
 tickAlly(dt);
 for(const a of s.arcs)a.ttl-=dt;
 s.arcs=s.arcs.filter(a=>a.ttl>0);
 if(s.finish&&(s.finish.age+=dt)>.86)s.finish=null;
 tickAid(dt);droneTick(dt);tickBullets(dt);

 for(const f of s.falls){f.ttl-=dt;f.z+=ds-(f.throwSpeed||0)*.05*dt;f.x+=f.side*(f.throwSpeed||0)*dt;f.throwSpeed=(f.throwSpeed||0)*Math.exp(-dt*5)}s.falls=s.falls.filter(f=>f.ttl>0);
 for(const r of s.rings)r.ttl-=dt;s.rings=s.rings.filter(r=>r.ttl>0);
 for(const e of s.actors){
 if(e.gone)continue;if(elite(e)){tickElite(e,dt);trackCore(e);continue}if(e.type==='fuse'||e.type==='node'){e.hit=Math.max(0,e.hit-dt);continue}if(e.type==='van'){moveVan(e,dt,ds);continue}const previous=e.z;
 if(enemies[e.type])moveEnemy(e,dt,ds,wave);
 else if(!e.fieldKit)e.z+=ds+(e.type==='shock'?.34*dt:0);
 if(e.pursuit&&!e.pursuit.exit&&hitsVan(e,e.pursuit))continue;
 if(enemies[e.type]&&!e.passed&&s.altitude<(e.type==='hound'?.55+(e.lift||0):1.15)&&touches(e,previous,fromX)){e.passed=true;
 const sign=Math.sign(e.x-s.x)||1;s.vx-=sign*.55;e.kick=sign*.82;e.hit=.12;e.side=sign;e.stagger=.13;
 const b=oval(e);particles(b,'#edac71',10,95);damage();if(mode!=='play')break}

 if(enemies[e.type]&&!e.passed&&previous<s.prevZ&&e.z>=s.z&&Math.abs(s.x-e.x)<.275)graze();
 if(e.type==='ramp'&&!e.passed&&previous<=s.prevZ&&e.z>=s.z){e.passed=true;if(!s.airborne&&!s.ride&&Math.abs(e.x-s.x)<=rampWidth+.025){s.ride=e;s.altitude=0}}
 if((e.type==='gate'||e.type==='shock')&&!e.passed&&previous-s.prevZ<=.014&&e.z-s.z>=-.014){const blocked=e.type==='gate'?Math.abs(s.x-e.gap*.68)>.228:Math.abs(e.x-s.x)<.24;if(blocked){if(s.altitude>(e.type==='gate'?.42:.14)){gain(35);charge(2);feedback('ПРЫЖОК  +35')}else damage();e.passed=true}}
 if(!e.taken&&(!e.fieldKit||s.hp<s.hearts)&&(lootKinds.includes(e.type)||['beacon','battery','medic'].includes(e.type))&&canTake(e,previous,fromX))take(e);

 if(mode!=='play')break
 }
 if(mode==='play')stepHeight(dt,ds);

 s.actors=s.actors.filter(e=>!e.gone&&e.z<1.17);
 s.hazards=s.hazards.filter(h=>!h.cancel&&(!h.owner||(!h.owner.gone&&s.actors.includes(h.owner))));
 if(s.radio&&!s.actors.some(e=>e.type==='battery'&&!e.taken)){s.radio=null}
 for(const p of s.sparks){p.dy+=180*dt;p.x+=p.dx*dt;p.y+=p.dy*dt;p.ttl-=dt}s.sparks=s.sparks.filter(p=>p.ttl>0);

}
$('#pause').onclick=pause;$('#manual').onclick=book;
$('#sound').onclick=()=>{profile.audio=!profile.audio;if(profile.audio){wake();sfx('pick')}else if(master)master.gain.value=0;soundIcon();persist()};
canvas.oncontextmenu=e=>e.preventDefault();

canvas.onpointerdown=e=>{if(mode!=='play'||e.button>0)return;
 if(pointer!==null){if(e.pointerId!==pointer)requestJump();return}
 pointer=e.pointerId;canvas.setPointerCapture(pointer);anchor=e.clientX;anchorY=e.clientY;origin=s.x;originZ=s.z};
canvas.onpointermove=e=>{if(e.pointerId!==pointer)return;
 const target=origin+(e.clientX-anchor)*2.85/canvas.clientWidth;
 s.aim=clamp(target,-.98,.98);
 if(target!==s.aim){origin=s.aim;anchor=e.clientX}
 const dy=e.clientY-anchorY;s.aimZ=clamp(originZ+Math.sign(dy)*Math.max(0,Math.abs(dy)-4)*.68/canvas.clientHeight,minDepth,maxDepth)};
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{if(pointer===e.pointerId)pointer=null};
$('#jump').onpointerdown=e=>{e.preventDefault();requestJump()};
$('#jump').onclick=e=>{if(!e.detail)requestJump()};
window.onkeydown=e=>{if(menuKey(e))return;
 if(mode==='play'&&(e.code==='ShiftLeft'||e.code==='ShiftRight')){
   if(!e.repeat)requestJump();
   return
 }
 if(mode==='play'&&['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS','Space'].includes(e.code)){e.preventDefault();keys.add(e.code)}if(e.code==='Escape'&&!e.repeat){if(mode==='play')pause();else if(mode==='paused')play()}};
window.onkeyup=e=>keys.delete(e.code);window.addEventListener('pagehide',()=>{if(mode==='play')saveBest()});window.onblur=pause;document.onvisibilitychange=()=>{if(document.hidden)pause()};
panel();
function frame(now){const elapsed=Math.min(.10,Math.max(0,(now-last)/1000));last=now;
 if(mode==='play'){const steps=Math.max(1,Math.ceil(elapsed*90));for(let n=0;n<steps&&mode==='play';n++)update(elapsed/steps||1/900);hud()}
 if(mode==='play'||mode!==lastDrawMode){render();lastDrawMode=mode}requestAnimationFrame(frame)}let lastDrawMode='';requestAnimationFrame(frame);
