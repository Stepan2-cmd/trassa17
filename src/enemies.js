// A short, two-rank assault takes the place of scattered spawns. Only
// these enemies get rush behaviour, never the boss or its summoned hounds.
function packMember(type,x,z,extraHp){
 const e=spawn(type,x,z,extraHp);
 e.pack=true;return e
}
function startPack(){
 const side=s.x>0?-1:1,late=s.depth>=3;
 const heavy=!s.depth||s.hp===1?'walker':pick(late?['plate','brute','siren']:['brute','siren']);
 packMember(heavy,clamp(s.x,-.58,.58),.23,late?3:2);
 // Alternate a close pincer with a delayed leap on the exit side.
 const leap=s.depth>0&&s.hp>1&&Math.random()<.45;
 for(const d of [side,-side]){
   if(leap&&d===side){packMember('hound',d*.92,.29,late?3:2);continue}
   const runner=packMember('runner',d*.94,d===side?.32:.24,s.hp===1?1:s.depth>=2?3:2);
   runner.cutoff=d===side?d:0
 }
 s.pack={side,heavy,leap,at:s.at+1.12,storm:s.time-s.lastDamage>9&&Math.random()<.4};
 s.nextRush=s.at+rand(8,10)-s.pressure;
 s.spawn=2.9;
 hint('pincer','Бегуны заходят с краёв. Уйди с красных меток',2)
}
function reinforcePack(){
 const {side,heavy,leap,at,storm}=s.pack;
 if(s.at<at)return;
 s.pack=null;
 if(s.time<s.chill||s.hp===1||s.convoy)return;
 if(leap)packMember('runner',-side*.95,.30,3);
 else packMember('hound',-side*.78,.18,s.depth>=3?2:1);
 // The brute already sends a shockwave, so don't pile a storm on top.
 if(heavy==='brute'||s.depth>=2)packMember('runner',side*.96,.26,2).cutoff=leap?side:0;
 if(heavy==='brute')return;
 if(storm&&!s.hazards.length&&!s.airborne)callStorm(s.x);
 else packMember(s.depth>=2?'sac':'needle',side*.58,.07,1)
}
const lockTime=.41,pounceAt=.85,pounceTime=.56;
function pounce(e,dt){
 if(e.leap==null){e.leap=0;e.mark=s.x;e.markZ=s.z}
 e.leap+=dt;
 if(e.leap<lockTime){
   e.mark=clamp(s.x+s.vx*.085,-.96,.96);e.markZ=s.z
 }
 if(e.leap<pounceAt){
   e.z+=dt*.045;
   e.facing=Math.sign(e.mark-e.x)||1;
   e.crouch=smoothUnit(e.leap/pounceAt)*.27;
   return
 }
 if(e.takeoffX==null){
   e.takeoffX=e.x;e.takeoffZ=e.z;e.crouch=0;
   e.lateral=(e.mark-e.x)/pounceTime;
   const [x,y]=project(e.x,e.z);particles({x,y},'#edb578',7,70);sfx('lunge')
 }
 const t=clamp((e.leap-pounceAt)/pounceTime,0,1);
 e.x=e.takeoffX+(e.mark-e.takeoffX)*t;
 e.z=e.takeoffZ+(e.markZ-e.takeoffZ)*t;
 e.lift=3.45*t*(1-t);
 e.pitch=(t-.5)*.51*e.facing;
 if(t===1){
   e.landed=true;e.lateral*=.31;e.pitch=0;
   const [x,y]=project(e.x,e.z);particles({x,y},'#d4a36f',9,82);
   e.recovery=.21
 }
}
function runnerAim(e,dt){
 if(e.z<.14)return e.base+.085*Math.sin(e.age*5.2);
 if(e.sprint==null){e.sprint=0;e.flank=Math.sign(e.x-s.x)||1}
 e.sprint+=dt;
 if(e.sprint<.32){
   // One runner cuts off a neighbouring escape, the other takes the
   // player's lane. Both commit to their last visible mark.
   const lead=e.pack?clamp(s.vx*.21,-.32,.32):s.vx*.21;
   e.intercept=clamp(s.x+lead+(e.cutoff||0)*.49,-.94,.94);
   return clamp(e.x+.38*e.flank,-.93,.93)
 }
 if(e.sprint<.94)e.z+=.165*dt;
 return e.intercept??e.x
}
function bruteAttack(e,dt){
 if(e.z<.22||e.smashed||s.hunt||s.convoy||s.elite)return;
 if(e.wind==null){
   if(s.hazards.length||s.actors.some(a=>a!==e&&(
      a.type==='gate'||a.type==='ramp'||a.type==='shock'||(a.wind!=null&&!a.smashed))))return;
   e.wind=0;e.impact=clamp(s.x,-.82,.82);s.pauseTill=Math.max(s.pauseTill,s.at+1.24)
 }
 e.wind+=dt;
 e.crouch=.12*Math.sin(Math.PI*clamp(e.wind/.62,0,1));
 if(e.wind<.62)return;
 e.smashed=true;
 const [x,y]=project(e.x,e.z);
 particles({x,y},'#e2af72',15,120);s.shake=Math.max(s.shake,.16);sfx('land');
 s.actors.push({type:'shock',x:e.impact,z:e.z});
}
function moveEnemy(e,dt,ds,wave){
 e.prevX=e.x;e.hit-=dt;e.age+=dt;
 const chase=e.pursuit&&!e.pursuit.exit;
 const speed=e.type==='runner'||e.type==='hound'?10.9:e.type==='brute'?5:7.7;
 e.walk=(e.walk||0)+dt*speed*(e.stagger>0?.30:e.sprint>.32&&e.sprint<.94?1.64:1);
 tickMutant(e,dt);
 if(e.type==='hound'&&!chase&&!e.landed&&(e.leap!=null||e.z>=.34&&e.z<.60)){
   pounce(e,dt);return
 }
 let aim=e.x,pace=1,turn=.75;
 if(chase)aim=e.pursuit.x;
 else if(e.type==='hound'){
   if(!e.landed)aim=e.base+.12*Math.sin(e.age*3);
   else{
     e.recovery=Math.max(0,e.recovery-dt);
     e.crouch=.23*Math.sin(Math.PI*e.recovery/.21)
   }
 }else if(e.type==='plate'&&plateOpen(e)&&e.age%2.85<2.1)aim=s.x;
 else if(e.type==='spore'){
   const phase=e.age%2.1;
   if(phase<.46)e.chargeX=s.x;
   else if(phase<1.10)aim=e.chargeX??e.x;
   const t=clamp((phase-.46)/.64,0,1);
   e.lift=2.15*t*(1-t);pace=phase<.46?.18:phase<1.10?2.8:.35
 }else if(e.type==='runner'){
   aim=runnerAim(e,dt);turn=e.sprint>.32?1.74:.85
 }else if(e.type==='brute'){
   if(e.z>.06&&e.z<.55)aim=s.x;
   bruteAttack(e,dt)
 }
 const wish=clamp((aim-e.x)*(turn>1?5:3.2),-turn,turn);
 e.lateral=(e.lateral||0)+(wish-(e.lateral||0))*(1-Math.exp(-dt*6.4));
 e.kick=(e.kick||0)*Math.exp(-dt*9);
 e.x=clamp(e.x+(e.lateral+e.kick)*dt,-1.13,1.13);
 if(e.type==='hound'&&Math.abs(e.lateral)>.2)e.facing=Math.sign(e.lateral);
 if(e.type==='siren'&&!e.called&&e.z>.08){e.called=true;e.howlAt=e.age;sfx('alarm')}
 if(e.called&&!e.sung&&e.age-e.howlAt>1.55){
   e.sung=true;spawn('runner',-.73,.08);spawn('runner',.73,-.17);
   if(s.depth>=3)spawn('hound',0,-.6)
 }
 e.z+=ds;
 if(e.stagger>0){e.stagger-=dt;e.z-=dt*.16}
 else e.z+=dt*Math.max(.003,enemies[e.type].speed-.065)*pace*(1+.035*wave)
}
function drawAttackCue(e){
 const hound=e.leap!=null&&e.leap<pounceAt+pounceTime;
 const runner=e.sprint!=null&&(e.pack?e.z<s.z:e.sprint<.62);
 const brute=e.wind!=null&&!e.smashed;
 if(!hound&&!runner&&!brute)return;
 const lane=hound?e.mark:runner?e.intercept:e.impact;
 const depth=hound?e.markZ:s.z;
 const t=hound?e.leap/(pounceAt+pounceTime):runner?Math.min(1,e.sprint/.62):e.wind/.62;
 const locked=hound?e.leap>=lockTime:runner?e.sprint>=.32:true;
 const color=locked?'#ff7850':'#ffce70';
 const [x,y]=project(lane,depth),r=(hound?.195:runner?.166:.24)*roadHalf(depth);
 const [ax,ay]=project(e.x,e.z);
 g.save();g.globalAlpha=runner?.69:1;
 if(brute)strip(lane,e.z,depth,.24,'#ed652438');
 ovalLine(x,y,r,8,color,1.75,'#f3683629');
 ovalLine(x,y,r*(1-t),8*(1-t),'#ffedb9',1.45);
 g.strokeStyle=color;g.lineWidth=1.5;g.setLineDash([4,6]);g.beginPath();g.moveTo(ax,ay);
 g.quadraticCurveTo((ax+x)/2,(ay+y)/2-(hound?57:0),x,y);g.stroke();g.restore()
}
function drawShock(e){
 const k=worldScale(e.z),[x,y]=project(e.x,e.z),r=roadHalf(e.z)*.24;
 glow(x,y,39*k,'#ffb13c9c');
 for(let i=0;i<3;i++){
   const line=y-8*i*k;
   g.strokeStyle=i===0?'#ffe09c':'#d87644';g.lineWidth=(4-i)*k;
   g.beginPath();g.moveTo(x-r,line-9*k);g.quadraticCurveTo(x,line+14*k,x+r,line-9*k);g.stroke()
 }
 for(let i=0;i<8;i++){
   const a=x+r*Math.sin(i*12.23),b=y-(7+10*Math.sin(i+s.time*14))*k;
   poly([[a-4*k,b],[a,b-6*k],[a+5*k,b+2*k]],'#7b503b')
 }
}
