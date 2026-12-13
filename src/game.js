const $=s=>document.querySelector(s), canvas=$('canvas'), g=canvas.getContext('2d');
const W=400,H=700,horizon=158,restDepth=.84,minDepth=.746,maxDepth=.892;
let anchorY=0,originZ=restDepth;
const enemies={walker:{hp:2,speed:.112,points:10},runner:{hp:1,speed:.188,points:20},brute:{hp:6,speed:.086,points:40}};
Object.assign(enemies,{hound:{hp:1,speed:.195,points:18},siren:{hp:3,speed:.105,points:30},boss:{hp:17,speed:.064,points:950}});

const rand=(a,b)=>a+Math.random()*(b-a),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
let best=0;try{best=Number(localStorage.getItem('trassa17-best'))||0}catch{}
let mode='intro',s,keys=new Set(),pointer=null,anchor,origin,last=0;
function fresh(){return {trophy:null,ally:null,crack:null,charge:0,thunder:0,lastGraze:-1,arcs:[],kills:0,bosses:0,longest:0,finish:null,
 chapter:0,trip:1,rescued:0,z:restDepth,prevZ:restDepth,aimZ:restDepth,local:0,eventIndex:0,prevSky:"land",elite:null,adrenaline:0,midClear:0,vanFinished:0,hazards:[],stains:[],surge:0,slowUntil:0,prevX:0,delta:0,pace:.165,distance:0,stride:0,vx:0,convoy:null,recordTarget:best,recordUntil:0,streak:0,lastKill:-10,ride:null,airborne:false,altitude:0,rise:0,landing:0,droneX:0,droneUntil:0,droneShot:0,blasts:[],route:null,fork:null,watchX:0,watchTime:0,time:0,x:0,aim:0,hp:3,score:0,inv:0,shield:false,mod:'',until:0,shot:0,flash:0,falls:[],rings:[],flashDir:-1.55,shake:0,labels:[],radio:null,boxCount:0,spawn:.85,box:1.75,actors:[],bullets:[],sparks:[],note:'',noteUntil:0}}
s=fresh();

Object.assign(enemies,{spore:{hp:3,speed:.14,points:35},choir:{hp:15,speed:0,points:1000},warden:{hp:23,speed:0,points:1200}});
Object.assign(enemies,{needle:{hp:3,speed:.165,points:45},sac:{hp:4,speed:.114,points:50},plate:{hp:6,speed:.090,points:70},borer:{hp:20,speed:0,points:1350}});
const lootKinds=['arms','med','mystery'];

function touches(e,fromZ=e.z,fromX=s.x){return contact(e,fromZ,fromX,e.type==='brute'?.253:e.type==='hound'?.195:.166,e.type==='hound'?.032:.028)}
function intersection(a,b,h){
 const x=(a.x-h.x)/h.rx,y=(a.y-h.y)/h.ry,dx=(b.x-a.x)/h.rx,dy=(b.y-a.y)/h.ry;
 const A=dx*dx+dy*dy,B=2*(x*dx+y*dy),C=x*x+y*y-1;
 if(C<=0)return 0;let disc=B*B-4*A*C;if(A<1e-8||disc<0)return Infinity;
 const k=(-B-Math.sqrt(disc))/(2*A);return k>=0&&k<=1?k:Infinity
}
function particles(pt,color,num,power){
 for(let i=0;i<num;i++){const ang=rand(0,Math.PI*2),speed=rand(20,power);
 s.sparks.push({x:pt.x,y:pt.y,dx:Math.cos(ang)*speed,dy:Math.sin(ang)*speed-18,ttl:rand(.16,.42),color:i%4?color:'#fff5bd',r:rand(1,2.8)})}
}
function fire(offset,locked=false){
 const pivot=weapon(heroPose()).pivot,far=project(s.x+offset,.01),end={x:far[0],y:far[1]-8};
 let target=null,closest=Infinity;
 for(const e of s.actors){if(!targetable(e)||e.gone||e.z<farDepth||e.z>s.z+.018)continue;
 const err=Math.abs(e.x-s.x-offset);if(err<.17&&s.z-e.z<closest){target=e;closest=s.z-e.z}}
 if(target){const o=hurtbox(target);end.x=o.x;end.y=o.y}
 const angle=locked?s.flashDir:clamp(Math.atan2(end.y-pivot.y,end.x-pivot.x),-2.55,-.56);s.flashDir=angle;
 const a=muzzle(),length=Math.min(660,Math.max(14,(a.y-horizon+5)/Math.max(.25,-Math.sin(angle)))),spread=offset*.24;
 end.x=a.x+length*Math.cos(angle+spread);end.y=a.y+length*Math.sin(angle+spread);
 let hit=null,k=Infinity;
 for(const e of s.actors){if(!targetable(e)||e.gone||e.z<farDepth||e.z>s.z+.018)continue;let d=intersection(a,end,hurtbox(e));if(d<k){k=d;hit=e}}
 if(hit){const h=hurtbox(hit),dx=end.x-a.x,dy=end.y-a.y;
 const center=clamp(((h.x-a.x)*dx/(h.rx*h.rx)+(h.y-a.y)*dy/(h.ry*h.ry))/(dx*dx/(h.rx*h.rx)+dy*dy/(h.ry*h.ry)),k,1);
 k+=(center-k)*.78}
 let b=hit?{x:a.x+(end.x-a.x)*k,y:a.y+(end.y-a.y)*k}:end;
 s.bullets.push({a,b,ttl:.088,blue:electrified()});
 if(!hit)return;if(hit.type==='coil'){emp(hit);return}
 const closeCore=hit.type==='warden'&&isOpen(hit)&&s.z<=.79;
 const power=electrified()&&enemies[hit.type]?1:0;
 damageTarget(hit,(closeCore?2:1)+power,b);
 if(enemies[hit.type])arcShot(hit,b);

}

function msg(str,duration=2){s.note=str;s.noteUntil=s.time+duration}
function setText(selector,value){
 const item=$(selector);
 if(item.textContent!==value)item.textContent=value
}
function routeCue(){
 if(s.fork)return 'СЛЕВА +50% ЗА БОССА БЕЗ УРОНА';
 if(s.convoy)return convoyCue(s.convoy);
 if(s.elite)return bossCue(s.elite);
 if(s.chapter===2&&region(2).kind==='hunt')return 'МЕТКИ '+s.hunt+'/3';
 if(s.radio)return 'БАТАРЕИ '+s.radio.count+'/3';
 if(trophyActive())return trophies[s.trophy];
 return s.chapter===0&&s.local<3?region(0).name:''
}
function hud(){
 const val=String(s.score),score=$('#score');if(score.dataset.n!==val){score.dataset.n=val;score.dataset.size=val.length>8?'long':val.length>6?'small':'normal';score.textContent=val.replace(/\B(?=(\d{3})+(?!\d))/g,' ');score.title=val}
 setText('#metres',s.recordUntil>s.time?'Новый рекорд!':s.recordTarget&&s.recordTarget>=s.score&&s.recordTarget-s.score<=500?'До рекорда '+(s.recordTarget-s.score+1):'Рейс '+s.trip+' · '+Math.floor(s.distance*60)+' м')
 if(s.scorePulse){
   const meter=$('.meter');
   meter.classList.remove('pop');void meter.offsetWidth;meter.classList.add('pop');s.scorePulse=false
 }
 const hp=$('#life'),key=s.hp+'-'+s.shield;if(hp.dataset.state!==key){hp.dataset.state=key;hp.innerHTML=[0,1,2].map(n=>'<span class="'+(n<s.hp?'full':'empty')+'">'+(n<s.hp?'♥':'♡')+'</span>').join('')+(s.shield?'<em>◆</em>':'');hp.setAttribute('aria-label','Здоровье '+s.hp+' из 3'+(s.shield?', броня':'') )}
 setText('#charge',electrified()?'⚡ ГРОЗА '+(s.thunder-s.time).toFixed(1):'⚡ '+'▰'.repeat(s.charge)+'▱'.repeat(fullCharge-s.charge));
 setText('#route',routeCue())
 setText('#weapon',s.mod?s.mod+' · '+Math.ceil(s.until-s.time)+' с':'')
 const combo=s.time-s.lastKill<1.85?Math.min(3,1+Math.floor(s.streak/3)):1;
 setText('#helper',[s.adrenaline>s.time?'АДРЕНАЛИН · '+Math.ceil(s.adrenaline-s.time)+' с':'',s.droneUntil>s.time?'ДРОН '+Math.ceil(s.droneUntil-s.time)+' с':'',combo>1?'СЕРИЯ ×'+combo:''].filter(Boolean).join(' · '))
 setText('.notice',s.time<s.noteUntil?s.note:'')
}
function label(e,str,color='#ffe2a0'){const [x,y]=project(e.x,e.z);s.labels.push({x:clamp(x,30,370),y:y-(heights[e.type]||40)*worldScale(e.z)-6,text:str,color,ttl:.8})}
function burst(e,color){const [x,y]=project(e.x,e.z);for(let n=0;n<7;n++)s.sparks.push({x,y:y-22,dx:rand(-65,65),dy:rand(-90,-20),ttl:.25,color})}
function gain(points,e,text='+'+points){
 if(s.recordTarget>0&&s.score<=s.recordTarget&&s.score+points>s.recordTarget)s.recordUntil=s.time+3;
 s.score+=points;s.scorePulse=true;label(e,text)}
function heal(e){if(s.hp<3){s.hp++;msg('+1 здоровье')}else{gain(25,e);msg('Аптечка')}}
function collect(e){
 if(e.type==='beacon'){s.droneX=s.x;s.droneUntil=s.time+10;s.droneShot=0;msg('Дрон в воздухе');return}
 if(e.type==='medic'){
   if(s.hp<3){s.hp++;label(e,'+1 ♥','#b5ffbd');msg('Медик перевязал рану',1.45)}
   else{gain(25,e);msg('Медик передал припасы · +25',1.45)}
   return
 }
 if(e.type==='med'){heal(e);return}
 if(e.type==='battery'){if(!s.radio)return;s.radio.count++;if(s.radio.count===3){gain(100,e);s.linked=true;s.shield=true;s.radio=null;msg('Связь восстановлена',3)}else msg('Батареи '+s.radio.count+'/3');return}
 let pool=e.type==='arms'?['СПАРКА','ТУРБО']:['СПАРКА','ТУРБО','БРОНЯ','ИМПУЛЬС'];
 const bonus=pool[Math.floor(Math.random()*pool.length)];
 if(bonus==='БРОНЯ')s.shield=true;else if(bonus==='ИМПУЛЬС'){for(let a of s.actors)if(enemies[a.type]&&!elite(a)&&!a.gone){destroy(a);burst(a,'#9bffe6')}s.shake=.3}else{s.mod=bonus;s.until=s.time+8}msg({СПАРКА:'Двойной огонь',ТУРБО:'Ускоренная подача',БРОНЯ:'Бронепластина',ИМПУЛЬС:'Импульс по шоссе'}[bonus])
}
function spawn(type,x=rand(-.88,.88),z=-.24){const hp=enemies[type].hp;s.actors.push({type,x,base:x,z,hp,maxHp:hp,hit:0,age:0,armour:type==='plate'?4:0})}
function beginConvoy(){
 const side=s.x>.15?-1:s.x<-.15?1:pick([-1,1]);
 const van={type:'van',side,x:side*1.10,z:1.027,age:0,hull:3,wave:0,signals:0,
   next:1.45,exit:false,hit:0,speed:.34,steer:0};
 s.convoy=van;s.actors.push(van);
 msg('Две сирены и целый фургон дадут адреналин',2.35)
}
function convoyCue(v){
 return '✚ '+v.hull+'/3 · '+(v.signal?'СИРЕНА '+v.signal.left.toFixed(1)+' с':'ОТВЛЕЧЕНО '+v.signals+'/2')
}
function tickPursuit(v){
 if(v.wave<3&&v.age>=v.next){
   v.wave++;v.next+=3.05;
   const call=v.wave!==2;
   if(call){
     v.signal={x:-v.side*.57,left:1.65,until:v.age+1.65};
     msg('Встань в голубой круг, отвлеки стаю',1.65)
   }
   for(const offset of [0,.38]){
     spawn(offset?'runner':'hound',v.side*(.83-offset),call?-.14-offset*.42:.06-offset*.52);
     s.actors.at(-1).pursuit=v
   }
   if(!call)msg('Прикрой фургон · оранжевые метки',1.8)
 }
 const signal=v.signal;
 if(signal){
   signal.left=signal.until-v.age;
   if(signal.left>0&&Math.abs(s.x-signal.x)<.205){
     v.signals++;v.signal=null;
     // They commit to the position of the siren, leaving time to sidestep.
     for(const a of s.actors)if(a.pursuit===v&&!a.gone&&!a.lured){
       a.lured=true;a.lureX=signal.x
     }
     spawn('runner',signal.x,.24);s.actors.at(-1).lured=true;s.actors.at(-1).lureX=signal.x;
     callStorm(signal.x);msg('Стая идёт на звук · уйди с полосы',1.5)
   }else if(signal.left<=0)v.signal=null
 }
 if(v.wave===3&&v.age>=10.3&&!v.signal&&!s.actors.some(e=>e.pursuit===v&&!e.lured&&!e.gone))finishConvoy(v)
}
function finishConvoy(v){
 if(v.exit)return;
 v.exit=true;s.convoy=null;v.departAge=0;s.vanFinished=s.time;
 if(!v.hull){msg('Фургон вышел из боя');return}
 s.savedVan=true;s.rescued++;
 gain(40*v.hull+50*v.signals,v);
 if(v.signals===2&&v.hull===3){
   s.adrenaline=s.time+10;s.counterWave=0;s.nextCounter=s.time;
   msg('Чистая эвакуация · адреналин на 10 с',2)
 }else if(v.signals){
   s.droneX=v.x;s.droneUntil=s.time+9;s.droneShot=0;
   msg('Медики выпустили дрон на 9 с',2)
 }else{
   s.actors.push({type:'med',x:v.x,z:Math.min(v.z,.55)});
   msg('Медики оставили аптечку',1.6)
 }
}
function counterWave(){
 if(s.nextCounter==null||s.time<s.nextCounter)return;
 if(s.time>=s.adrenaline||s.elite||s.chapter===3){s.nextCounter=null;return}
 const visible=s.actors.filter(e=>enemies[e.type]&&!e.gone&&e.z>-.10&&e.z<s.z-.10).length;
 if(visible<4){
   const side=s.x>0?-1:1,offset=s.counterWave%2?.24:-.16;
   spawn(s.counterWave%2?'runner':'brute',clamp(s.x+offset,-.84,.84),.21);
   if(visible<2)spawn(s.trip>1?'needle':'walker',side*.64,.03);
   s.counterWave++
 }
 s.nextCounter=s.time+1.12
}
function moveVan(v,dt,ds){
 v.age+=dt;v.hit=Math.max(0,v.hit-dt);const run=ds/dt,target=v.exit?(v.hull>0?.98:0):run+clamp((v.z-.56)*.88,-.055,.245);
 v.speed+=clamp(target-v.speed,-.18*dt,(v.exit?.52:.14)*dt);v.z+=ds-v.speed*dt;
 const lane=v.exit&&!v.hull?v.side*1.55:v.side*(.67+.43*clamp((v.z-.65)/.31,0,1));
 const wish=clamp((lane-v.x)*1.6,-.34,.34);v.steer+=(wish-v.steer)*(1-Math.exp(-dt*3));v.x+=v.steer*dt;
 if(v.z>s.z-.018&&v.z<s.z+.115&&Math.abs(s.x-v.x)<.41){s.x=clamp(v.x-v.side*.41,-.98,.98);s.aim=s.x;if(v.side*s.vx>0)s.vx=0}
 if(v.exit){v.departAge+=dt;if(v.departAge>3.5||v.z>1.16)v.gone=true;return}
 tickPursuit(v)
}
function drawVan(v){const k=worldScale(v.z),p=project(v.x,v.z),w=124,h=148;g.save();g.globalAlpha*=v.exit?clamp((3.5-v.departAge)/.90,0,1):1;
 g.fillStyle='rgba(26,24,17,.34)';g.beginPath();g.ellipse(p[0]+4*k,p[1]-3*k,w*.5*k,8*k,0,0,7);g.fill();const im=art.van;
 if(im.naturalWidth){g.save();g.translate(p[0],p[1]);g.rotate(-.045*v.steer);g.drawImage(im,-w*k/2,-h*k,w*k,h*k);g.restore()}
 if(!v.exit)for(let i=0;i<3;i++)rect(p[0]+(i-1.5)*11*k,p[1]-(h+7)*k,9*k,3*k,v.hit?'#fff5b4':i<v.hull?'#7ce4bc':'#4a4238');g.restore()}
const rampLength=.049,rampRise=.34,rampWidth=.24;
function rampFace(e,points,color){poly(points.map(([x,z,h])=>project(e.x+x,e.z-z,h)),color)}
function paintDepth(e){
 if(e.type==='ramp'){
   const lip=e.z-rampLength;
   if(s.airborne&&Math.abs(e.x-s.x)<rampWidth+.21&&Math.abs(lip-s.z)<.13)return Math.min(lip,s.z-.001);
   return lip
 }
 if(e.type==='gate'&&s.airborne&&s.altitude>.42&&Math.abs(e.z-s.z)<.10)return Math.min(e.z,s.z-.001);
 return e.z
}
function drawRamp(e){
 const w=rampWidth,L=rampLength,h=rampRise;
 for(const side of [-1,1]){const x=side*w;rampFace(e,[[x,0,0],[x,L,0],[x,L,h]],'#644e36')}
 const a=project(e.x-w,e.z),b=project(e.x+w,e.z),c=project(e.x+w,e.z-L,h),d=project(e.x-w,e.z-L,h);
 poly([a,b,c,d],'#b7793e');
 const im=art.rampTop;
 if(im.naturalWidth){
   g.save();g.beginPath();g.moveTo(...a);g.lineTo(...b);g.lineTo(...c);g.lineTo(...d);g.closePath();g.clip();
   const width=b[0]-a[0],top=(c[0]+d[0]-width)/2;
   g.transform(width,0,a[0]-top,a[1]-d[1],top,d[1]);g.drawImage(im,0,0,1,1);g.restore()
 }
 for(const side of [-1,1]){const x=side*w;rampFace(e,[[x,0,.005],[x-side*.012,0,.005],[x-side*.012,L,h+.005],[x,L,h+.005]],'#d5ac71')}
}
function jumpHeight(){return s.altitude*roadHalf(s.z)/metreWidth}
function stepHeight(dt,ds){
 s.landing=Math.max(0,s.landing-dt);
 if(s.ride){const u=(s.ride.z-s.z)/rampLength;s.altitude=rampRise*clamp(u,0,1);
 if(Math.abs(s.x-s.ride.x)>rampWidth+.028||u>=1){s.rise=u>=1?2.45+(ds/dt)*rampRise/rampLength:0;s.ride=null;s.airborne=true}}
 else if(s.airborne){s.altitude+=s.rise*dt-4.905*dt*dt;s.rise-=9.81*dt;if(s.altitude<=0){s.altitude=0;s.rise=0;s.airborne=false;s.landing=.13;const p=project(s.x,s.z);particles({x:p[0],y:p[1]},'#bba582',5,35)}}}
function contact(e,fromZ,fromX,width,depth){
 const a=[fromX-e.x,s.prevZ-fromZ],b=[s.x-e.x,s.z-e.z];let enter=0,leave=1;
 for(const [i,r] of [[0,width],[1,depth]]){const v=b[i]-a[i];if(Math.abs(v)<1e-8){if(Math.abs(a[i])>r)return false;continue}const lo=(-r-a[i])/v,hi=(r-a[i])/v;enter=Math.max(enter,Math.min(lo,hi));leave=Math.min(leave,Math.max(lo,hi))}
 return enter<=leave}
function canTake(e,fromZ=e.z,fromX=s.x){return s.altitude<.15&&contact(e,fromZ,fromX,e.type==='battery'?.133:e.type==='medic'?.226:.181,.017)}
function take(e){if(e.taken)return;e.taken=true;e.gone=true;collect(e);const [x,y]=project(e.x,e.z,.16);particles({x,y},'#f4d395',5,33)}

function prop(e,key,w,h,lift=0){
 const img=art[key],p=project(e.x,e.z),k=worldScale(e.z);
 g.fillStyle='rgba(20,25,20,.32)';g.beginPath();g.ellipse(p[0]+2*k,p[1],w*k*.40,4*k,0,0,7);g.fill();
 if(img.naturalWidth)g.drawImage(img,p[0]-w*k/2,p[1]-h*k-lift,w*k,h*k)
}
function pickupSymbol(type,x,y,k){
 g.save();g.translate(x,y);g.scale(k,k);const color=type==='med'||type==='medic'?'#f4dbac':type==='battery'?'#76faca':type==='beacon'?'#8edbff':'#ffb950';
 g.fillStyle='#192e2a';g.fillRect(-6,-8,12,16);g.fillStyle=color;g.fillRect(-5,-7,10,14);
 if(type==='med'||type==='medic'){rect(-1.5,-5,3,10,'#b44432');rect(-4,-2,8,4,'#b44432')}
 else if(type==='arms'){rect(-3,-4,2,8,'#524335');rect(1,-4,2,8,'#524335')}
 else{poly([[1,-6],[-4,1],[-1,1],[-2,5],[4,-1],[1,-1]],'#293a32')}g.restore()
}
function dronePoint(){const [x,y]=project(s.droneX,s.z-.065,2.25+.045*Math.sin(s.time*3.1));return {x,y}}
function drawDrone(){const p=dronePoint(),img=art.drone;if(!img.naturalWidth)return;g.save();g.translate(p.x,p.y);g.rotate(clamp((s.x-s.droneX)*.12,-.07,.07));g.drawImage(img,-22,-10,44,21);
 for(const [x,y] of [[-12,-6],[11.5,-6],[-15,4],[14,4]]){
 const spin=s.time*53+(x>0?1:0);g.strokeStyle='rgba(222,221,192,.64)';g.lineWidth=.85;g.beginPath();
 g.moveTo(x-4.1*Math.cos(spin),y-1.25*Math.sin(spin));g.lineTo(x+4.1*Math.cos(spin),y+1.25*Math.sin(spin));g.stroke()}
 g.restore()}
function destroy(e){
 if(e.gone)return;
 e.gone=true;e.side=Math.sign(e.x-s.x)||1;
 s.falls.push({...e,drop:true,ttl:.65});
 if(e.guard&&!e.passed)e.parent.stopped++;
 scoreKill(e)
}
function emp(e){
 if(e.gone)return;e.gone=true;s.shake=.32;s.blasts.push({x:e.x,z:e.z,age:0});const p=project(e.x,e.z);particles({x:p[0],y:p[1]-12},'#7efbe2',30,160);
 for(const a of s.actors){if(a.gone||a===e)continue;
 if(((a.x-e.x)/.79)**2+((a.z-e.z)/.24)**2>1)continue;
 if(a.type==='coil'){emp(a);continue}if(!enemies[a.type])continue;
 damageTarget(a,5,oval(a))}
}
function targetable(e){return !!enemies[e.type]||e.type==='coil'||e.type==='fuse'||e.type==='node'}
function hurtbox(e){if(e.type==='node'){const [x,y]=project(e.x,e.z),k=worldScale(e.z);return {x,y:y-26*k,rx:13*k,ry:19*k}}if(e.type==='fuse'){const p=project(e.x,e.z),k=worldScale(e.z);return{x:p[0],y:p[1]-21*k,rx:11*k,ry:21*k}}
 if(elite(e)&&isOpen(e)){const b=pose(e),p=localPoint(b,.5,e.type==='choir'?.36:e.type==='borer'?.29:.52);return{x:p.x,y:p.y,rx:b.w*.17,ry:b.h*.15}}
 if(e.type!=='coil')return oval(e);
 const p=project(e.x,e.z),k=worldScale(e.z);return {x:p[0],y:p[1]-17*k,rx:13*k,ry:17*k}}
function droneTick(dt){
 if(s.droneUntil<=s.time)return;const slot=s.x>.6?s.x-.34:s.x<-.6?s.x+.34:s.x+.31;s.droneX+=(slot-s.droneX)*(1-Math.exp(-dt*3.4));s.droneShot-=dt;if(s.droneShot>0)return;
 const targets=s.actors.filter(a=>enemies[a.type]&&!a.gone&&a.z>.10&&a.z<s.z);
 if(!targets.length)return;const e=targets.reduce((a,b)=>a.z>b.z?a:b),b=oval(e);
 s.droneShot=.57;s.bullets.push({a:dronePoint(),b,ttl:.088,blue:true});particles(b,'#8de6ed',5,70);damageTarget(e,1,b)
}
function drawBlast(b){const p=project(b.x,b.z),k=worldScale(b.z),r=b.age/.43;
 g.save();g.strokeStyle='rgba(132,255,225,'+(1-r)+')';g.lineWidth=4*(1-r)+1;g.beginPath();g.ellipse(p[0],p[1]-6*k,4+r*104*k,3+r*44*k,0,0,7);g.stroke();g.restore()}

const elite=e=>Object.hasOwn(bossNames,e.type);
function plateOpen(e){return !e.armour||e.age%2.85>1.43}
function tickMutant(e,dt){
 if(e.type==='plate'&&plateOpen(e)&&e.age%2.85>2.32)e.z+=.22*dt;
 if(e.z<.13||e.z>.68||e.primed||s.elite)return;
 if(e.type==='needle'||e.type==='sac'){
   if(s.hazards.some(h=>!h.fired&&(h.kind==='quill'||h.kind==='acid')))return;
   e.primed=true;e.volleyAt=e.age;s.hazards.push({kind:e.type==='needle'?'quill':'acid',owner:e,x:s.x,z:s.z-s.pace*(e.type==='needle'?1.04:1.26),age:0,fired:false})
 }
}
function drawMissile(h){
 if(h.cancel||h.fired||(!h.launch&&(!h.owner||h.owner.gone)))return;
 const acid=h.kind==='acid',due=acid?1.26:1.04,wind=due*.47;
 const [x,y]=project(h.x,h.z),radius=(acid?.22:.18)*roadHalf(h.z);
 const src=h.launch||localPoint(pose(h.owner),.5,.38);
 g.save();g.fillStyle=acid?'#b4e23a30':'#ffaf6838';g.strokeStyle=acid?'#beec68':'#ffc48c';g.lineWidth=1.6;
 if(!h.launch){
   g.beginPath();g.ellipse(x,y,radius,9,0,0,Math.PI*2);g.fill();g.stroke();
   if(!acid){g.setLineDash([4,6]);g.beginPath();g.moveTo(src.x,src.y);g.lineTo(x,y-8);g.stroke()}
 }else{
   const t=clamp((h.age-wind)/(due-wind),0,1),px=src.x+(x-src.x)*t,py=src.y+(y-src.y)*t-(acid?55:0)*Math.sin(t*Math.PI);
   if(acid){g.fillStyle='#a2d23e';g.beginPath();g.arc(px,py,4+t*4,0,7);g.fill();rect(px-2,py-3,3,2,'#f6ffba')}
   else for(const dx of [-5,0,5])poly([[px+dx-2,py-10],[px+dx+2,py-9],[px+dx,py+5]],'#ffe0a6')
 }g.restore()
}
function tickMissile(h){
 const acid=h.kind==='acid',due=acid?1.26:1.04;
 h.z+=s.delta;
 if(!h.launch){
   if(!h.owner||h.owner.gone||h.owner.z>=1.17){h.cancel=true;return}
   if(h.age<due*.47)return;
   h.launch=localPoint(pose(h.owner),.5,.38);h.owner=null
 }
 if(h.age<due||h.fired)return;
 h.fired=true;
 if(acid)addStain({x:h.x,z:h.z},'#8fb540',true);
 if(Math.abs(s.z-h.z)<.039&&s.altitude<.42){
   const margin=Math.abs(s.x-h.x)-(acid?.22:.18);
   if(margin<0)damage();else if(margin<.105)graze()
 }
 const [x,y]=project(h.x,h.z);particles({x,y},acid?'#bee463':'#ffd098',9,67)
}
function drawNode(e){
 const [x,y]=project(e.x,e.z),k=worldScale(e.z),b=pose(e.parent),p=localPoint(b,.5,.36);
 g.save();g.strokeStyle='#c78166';g.lineWidth=2;g.beginPath();g.moveTo(x,y-25*k);g.quadraticCurveTo((x+p.x)/2,y-14*k,p.x,p.y);g.stroke();
 g.translate(x,y);g.scale(k,k);poly([[-13,0],[-8,-17],[-12,-30],[0,-44],[12,-31],[7,-14],[12,0]],'#5b4741');
 g.fillStyle='#ffa36f';g.beginPath();g.ellipse(0,-29,6+Math.sin(s.time*8),10,0,0,7);g.fill();g.restore()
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
   if(e.trapped)msg('Бур заклинило · огонь в пасть',1.25)
 }
 if(e.pattern===2&&t>=3.10&&s.trip>=3&&e.hp<e.maxHp*.55){e.pattern=3;s.hazards.push({kind:'fissure',x:s.x,age:0,fired:false})}
 const destZ=t<1.6?.31:t<2.56?.58:.65;
 e.z+=(destZ-e.z)*(1-Math.exp(-dt*4));
 if(t>(e.trapped?5.0:3.58)){e.round++;e.cycle=0;e.pattern=0;e.trapped=false;e.trapX=-e.trapX}
}
function drillScene(e){
 const [tx,ty]=project(e.trapX,s.z-.03),k=worldScale(s.z);
 g.save();g.translate(tx,ty);g.scale(k,k*.53);
 g.fillStyle='#594a36';g.beginPath();g.ellipse(0,0,37,17,0,0,7);g.fill();
 for(let i=-2;i<=2;i++){rect(i*12-3,-15,6,26,'#d4aa60');rect(i*12-3,-6,6,8,'#685235')}
 g.restore();
 if(e.cycle<2.65){const x=e.pattern?e.lockX:s.x,[px,py]=project(x,s.z);
 g.save();g.strokeStyle=e.pattern?'#ff8b52':'#f9d999';g.lineWidth=e.pattern?3:1.6;g.setLineDash(e.pattern?[]:[5,5]);g.beginPath();g.ellipse(px,py,roadHalf(s.z)*.275,15,0,0,7);g.stroke();g.restore();
 for(let i=0;i<8;i++){const z=.34+(i+e.cycle*.7)%8*.062;const [dx,dy]=project(x+.04*Math.sin(i*9),z);poly([[dx-4,dy],[dx,dy-5],[dx+5,dy]],'#a88a64')}
 }
}
function drawFissure(h){
 const left=h.x-.245,right=h.x+.245,front=.38+.49*clamp(h.age/1.12,0,1);
 poly([project(left,.38),project(right,.38),project(right,.92),project(left,.92)],'#eb9b5035');
 for(let i=0;i<8;i++){const z=.38+i*.067,x=h.x+.064*Math.sin(i*9.3),p=project(x,z),k=worldScale(z);if(z>front)continue;
 poly([[p[0]-11*k,p[1]],[p[0]+2*k,p[1]-k*(h.fired?27:13)],[p[0]+8*k,p[1]]],'#6c4a36');poly([[p[0]-11*k,p[1]],[p[0]+2*k,p[1]-k*(h.fired?27:13)],[p[0]-1*k,p[1]]],'#edaf67')}
}
function dust(){
 if(s.trip<2||s.chapter===3)return;
 const green=region(s.chapter).sky==='marsh',phase=s.time*(green?9:19);
 g.save();g.fillStyle=green?'#d9ed9b':'#f0c183';
 for(let i=0;i<22;i++){
   const x=(i*127+phase*(.5+(i%5)*.21))%414-7;
   const y=95+((i*71+phase*(green?.26:.48))%176)+Math.sin(i+phase*.025)*6;
   g.globalAlpha=.16+.18*(1+Math.sin(i*4+phase*.021));g.fillRect(x,y,green?1.8:3.2,1.3)
 }g.restore()
}
const laneGlyph=lane=>['◀','●','▶'][lane+1];
function bossCue(e){
 if(e.type==='boss')return e.open?'ВОЖАК · ОГОНЬ':'ВОЖАК · СБЕЙ ГОНЧИХ';
 if(e.type==='borer')return isOpen(e)?'БУР ЗАКЛИНИЛО · ОГОНЬ':e.pattern===0?'БУР · ПРИМАНИ НА РЕШЁТКУ':e.pattern===1?'МЕТКА ЗАМЕРЛА · В СТОРОНУ':'БУР УХОДИТ ПОД ЗЕМЛЮ';
 if(e.type==='choir'){
   if(isOpen(e))return 'ХОР · ОГОНЬ ПО ГОРЛУ';
   return 'ХОР · '+e.notes.slice(e.beat).map(laneGlyph).join('  ')+(e.resonant?' · ЭХО':'')
 }
 if(fuseCount())return 'СБЕЙ КАТУШКИ · '+fuseCount();
 if(e.round>=2&&e.open)return 'ЯДРО ОТКРЫТО · УХОДИ ОТ МОЛНИЙ';
 if(isOpen(e))return s.z<=.79?'ЯДРО · УРОН ×2':'ОГОНЬ ПО ЯДРУ · ВБЛИЗИ ×2';
 return (e.reverse?'ТУДА И ОБРАТНО':'ДЕРЖИСЬ В ПРОСВЕТЕ')+' · '+Math.floor(100*e.charge)+'%'
}
function beginPhrase(e){
 const first=pick([-1,0,1].filter(lane=>lane!==e.lastLane&&Math.abs(lane*.67-s.x)>.32));
 e.notes=[first,pick([-1,0,1].filter(lane=>lane!==first))];
 if(e.hp<=e.maxHp*.55||s.trip>2)e.notes.push(pick([-1,0,1].filter(lane=>lane!==e.notes[1])));
 e.lastLane=e.notes.at(-1);e.beat=0;e.cycle=0;e.resonant=false;e.clean=true;e.open=false;
 // The crystal occupies the lane outside the first two safe notes.
 const crystal=-e.notes[0]-e.notes[1];
 e.node={type:'node',x:crystal*.67,z:.53,hp:3,maxHp:3,parent:e,hit:0};
 s.actors.push(e.node);
 sing(e)
}
function sing(e){
 const duration=Math.max(1.05,1.42-.045*(s.trip-1)-(e.beat ? .13 : 0));
 e.echo={kind:'echo',gap:e.notes[e.beat],age:0,duration,fired:false,owner:e};
 s.hazards.push(e.echo)
}
function tickChoir(e){
 if(e.open){
   if(e.cycle>=1.72)beginPhrase(e)
 }else if(e.echo.fired){
   e.beat++;
   if(e.beat<e.notes.length)sing(e);
   else{
     e.node.gone=true;e.open=true;e.cycle=0;
     if(e.resonant&&!e.clean)msg('Сбился ритм · эхо потеряно',1.25);
     if(e.resonant&&e.clean){
       label(e,'ОБРАТНОЕ ЭХО','#8ff9da');
       damageTarget(e,Math.ceil(e.maxHp*.22),hurtbox(e))
     }
   }
 }
 const lane=e.open?e.lastLane:e.notes[e.beat];
 return lane*.62+.095*Math.sin(e.age*2.7)
}
function railTime(reverse){return reverse?2.63:1.65}
function railCentre(h){
 const t=clamp((h.age-1.10)/railTime(h.reverse),0,1);
 if(h.reverse)return h.side*.66*Math.cos(2*Math.PI*t);
 return h.side*.70*(1-2*t*t*(3-2*t))
}
function beginSweep(e){
 e.open=false;e.cycle=0;e.charge=0;e.reverse=e.round===1;
 e.rail={kind:'rail',side:s.x>0?-1:1,reverse:e.reverse,owner:e,age:0,pulse:0};
 s.hazards.push(e.rail)
}
function tickWarden(e){
 if(fuseCount()){
   if(e.cycle>=e.nextBolt){callStorm(s.x);e.nextBolt=e.cycle+1.85}
   return .22*Math.sin(e.age*1.2)
 }
 if(!e.rail)beginSweep(e);
 const h=e.rail;
 if(!e.open&&h.age>=1.10+railTime(h.reverse)){
   e.open=true;e.cycle=0;e.round++;e.nextBolt=.45;
   // Completing the sweep discharges the circuit directly into the core.
   if(e.charge>=.92){
     s.surge=.32;label(e,'ЗАМЫКАНИЕ','#90ffed');
     damageTarget(e,Math.ceil(e.maxHp*.23),hurtbox(e))
   }
 }
 if(e.open){
   if(e.round===1&&e.cycle>=2.12)beginSweep(e);
   if(e.round===2&&e.cycle>=e.nextBolt){
     callStorm(s.x);e.nextBolt+=Math.max(1.13,1.52-.08*s.trip)
   }
 }
 if(e.round===2)return h.side*.56*Math.cos(e.cycle*1.95);
 return railCentre(e.rail)*.85
}
function tickElite(e,dt){
 if(e.type==='boss'){tickAlpha(e,dt);return}
 if(e.type==='borer'){drillTick(e,dt);return}
 e.age+=dt;e.cycle+=dt;e.hit=Math.max(0,e.hit-dt);e.shieldCue=Math.max(0,e.shieldCue-dt);
 const x=e.type==='choir'?tickChoir(e):tickWarden(e);
 e.x+=(x-e.x)*(1-Math.exp(-dt*5));e.z+=(.44-e.z)*(1-Math.exp(-dt*.9))
}
function isOpen(e){
 if(e.type==='borer')return e.trapped&&e.cycle>=2.56&&e.cycle<4.96;
 return !!e.open
}

function spawnElite(type){
 spawn(type,0,.24);
 const boss=s.actors[s.actors.length-1];
 const extra=Math.min(11,Math.round(3*Math.log2(s.trip))+2);
 Object.assign(boss,{hp:enemies[type].hp+extra,maxHp:enemies[type].hp+extra,cycle:0,grazes:0,round:0,pattern:0,shieldCue:0,charge:0,nextBolt:.48,open:false});
 s.elite=boss;s.hazards.length=0;
 if(type==='boss'){
   loosePack(boss);msg('Гончие держат щит Вожака',1.7)
 }else if(type==='warden'){
   for(const x of [-.70,.70])s.actors.push({type:'fuse',hp:3,maxHp:3,x,z:.48,hit:0});
   msg('Сторож · разбей обе катушки',2.4)
 }else if(type==='borer'){boss.trapX=s.x>0?-.63:.63;boss.aimX=s.x;msg('Примани бур на решётку и отскочи',2.4)}
 else{
   beginPhrase(boss);
   msg('Иди по меткам · кристалл отражает эхо',2.2)
 }
}
function callStorm(x){
 s.hazards.push({kind:'bolt',x:clamp(x,-.86,.86),age:0,fired:false})
}
function fuseCount(){return s.actors.filter(a=>a.type==='fuse'&&!a.gone).length}
function rockfall(){
 const x=clamp(s.x,-.94,.94);
 s.hazards.push({kind:'rock',x,z:s.z-s.pace*1.26,age:0,fired:false});
}
function specialHazard(h){
 if(h.kind==='rail'){
   const mid=railCentre(h),edge=.295,near=maxDepth+.045,far=.40,active=h.age>=1.10;
   for(const [left,right] of [[-1.04,mid-edge],[mid+edge,1.04]]){
     if(right<=left)continue;
     poly([project(left,far),project(right,far),project(right,near),project(left,near)],active?'#51e8ef52':'#6dcbd126');
     for(const z of [.48,.64,s.z]){const a=project(left,z,.055),b=project(right,z,.055);
       if(active)lightning(...a,...b,Math.floor(h.age*9)+z*4,1.25);
     }
   }
   for(const x of [mid-edge,mid+edge])strip(x,far,near,.011,'#c7ffbf');
   const [x,y]=project(mid,s.z-.07);
   poly([[x-8,y+5],[x,y-4],[x+8,y+5],[x,y+1]],'#d6ffb5');
   return
 }
 const k=worldScale(h.z),[x,y]=project(h.x,h.z),r=.272*roadHalf(h.z);
 g.save();g.fillStyle='rgba(252,132,46,.18)';g.strokeStyle='#ffae63';g.lineWidth=2;
 g.beginPath();g.ellipse(x,y,r,12,0,0,Math.PI*2);g.fill();g.stroke();
 const t=clamp(h.age/1.26,0,1);
 g.setLineDash([4,3]);g.beginPath();g.ellipse(x,y,r*(1.55-.55*t),18-6*t,0,0,Math.PI*2);g.stroke();g.restore();
 if(!h.fired){
   const base=y-(1-t*t)*H*.71;
   for(const [dx,dy,size] of [[-12,-6,9],[5,-15,14],[18,0,6]]){
     const x0=x+dx*k,y0=base+dy*k;
     poly([[x0-size,y0],[x0-3,y0-size],[x0+size,y0-4],[x0+6,y0+4]],'#635b4c');
     poly([[x0-size,y0],[x0-3,y0-size],[x0+2,y0-6]],'#d4ae81')
   }
 }
}
function tickHazards(dt){
 for(const h of s.hazards){
 h.age+=dt;if(h.kind==='rock')h.z+=s.delta;
 if(h.kind==='quill'||h.kind==='acid'){tickMissile(h);continue}
 if(h.kind==='rail'){
   h.pulse-=dt;
   const duration=railTime(h.reverse);
   if(h.age>=1.10&&h.age<1.10+duration){
     if(Math.abs(s.x-railCentre(h))<=.295)h.owner.charge=Math.min(1,h.owner.charge+dt/duration);
     else if(h.pulse<=0){damage();h.pulse=.65}
   }
   continue
 }
 const at=h.kind==='echo'?h.duration:h.kind==='rock'?1.26:1.12;
 if(h.age>=at&&!h.fired){h.fired=true;
 const danger=h.kind==='echo'?Math.abs(s.x-h.gap*.67)>.31:Math.abs(s.x-h.x)<(h.kind==='rock'?.272:.245);
 if(!danger&&h.kind==='bolt'&&Math.abs(s.x-h.x)<.355)graze();
 if(h.kind==='echo'&&danger)h.owner.clean=false;
 if(danger&&(h.kind!=='rock'||Math.abs(s.z-h.z)<.045)&&(h.kind!=='echo'||s.altitude<.40))damage();
 if(h.kind==='rock'||h.kind==='fissure'){const [x,y]=project(h.x,h.kind==='rock'?h.z:s.z);particles({x,y},'#c5a078',18,106);s.shake=Math.max(s.shake,.19)}
 if(h.kind==='bolt'){s.shake=Math.max(s.shake,.17);const [x,y]=project(h.x,s.z);particles({x,y},'#a1fcff',10,95)}}
 }
 s.hazards=s.hazards.filter(h=>!h.cancel&&!(h.fired&&(h.kind==='quill'||h.kind==='acid'))&&h.age<(h.kind==='echo'?h.duration:h.kind==='rail'?1.10+railTime(h.reverse):h.kind==='rock'?1.52:1.49));
 for(const stain of s.stains){stain.ttl-=dt;stain.z+=s.delta;
 if(stain.danger&&!stain.spent&&stain.ttl>0&&s.altitude<.12&&contact(stain,stain.z-s.delta,s.prevX,.155,.018)){
 stain.spent=true;s.slowUntil=s.time+1.15;msg('Слизь замедляет',.85)}}
 s.stains=s.stains.filter(a=>a.ttl>0&&a.z<1.12);s.surge=Math.max(0,s.surge-dt)
}
function damageTarget(e,n,point){
 if(e.gone)return;
 if(e.type==='node'){
   e.hp-=n;particles(point,'#ffb080',5,70);
   if(e.hp<=0){
     e.gone=true;e.parent.resonant=true;
     s.blasts.push({x:e.x,z:e.z,age:0});msg('Пройди волну без ошибки, чтобы вернуть эхо',1.25)
   }
   return
 }
 if(e.type==='plate'&&!plateOpen(e)){e.armour=Math.max(0,e.armour-n);e.hit=.12;particles(point,'#ffd991',8,95);if(!e.armour)label(e,'СКОЛ','#ffcd8b');return}
 if(elite(e)&&!isOpen(e)){if(e.shieldCue<=0)particles(point,'#b7dbea',5,52);e.shieldCue=.14;return}
 e.hp-=n;e.hit=.15;e.side=Math.sign(e.x-s.x)||1;e.stagger=.105;
 const goo=['sac','spore','siren'].includes(e.type),metal=e.type==='plate'||e.type==='brute'||e.type==='warden'||e.type==='fuse';
 const color=goo?'#a1dc58':metal?'#ffcd79':'#ab4b34';particles(point,color,e.hp>0?7:15,goo?75:112);
 if(!metal){
   for(let i=0;i<(goo?6:3);i++){s.sparks.push({x:point.x,y:point.y,dx:e.side*rand(8,38)+rand(-28,28),dy:rand(-72,-18),r:rand(1.2,2.7),ttl:rand(.16,.36),color,glob:true})}
 }
 s.rings.push({...point,ttl:.12});
 if(goo||(!metal&&e.hp<=0))addStain(e,goo?'#6da447':'#874935',e.type==='spore'&&e.hp<=0);
 if(e.type==='warden'&&e.round===1&&e.hp<=Math.ceil(e.maxHp*.5)){
   e.hp=Math.ceil(e.maxHp*.5);beginSweep(e);msg('Обратный ток · вернись за просветом',1.8)
 }
 if(e.hp>0)return;
 if(e.type==='sac'){for(const side of [-1,0,1])addStain({x:clamp(e.x+side*.19,-1,1),z:e.z-.04*Math.abs(side)},'#a2af33',true)}
 if(e.type==='fuse'){e.gone=true;gain(80,e);s.surge=.38;s.blasts.push({x:e.x,z:e.z,age:0});if(s.elite&&!fuseCount()){
   s.hazards.length=0;
   beginSweep(s.elite);msg('Веди заряд в просвете · цель 92%',2)
 };return}
 if(elite(e)){for(const a of s.actors)if(a.parent===e)a.gone=true;
 s.midClear=s.time;s.surge=.42;msg(bossNames[e.type]+' ПОВЕРЖЕН',1);
 if(s.hp===1)s.actors.push({type:'med',x:clamp(e.x,-.82,.82),z:.55});
 s.elite=null;s.hazards.length=0}
 destroy(e)
}
function addStain(e,color,danger){if(s.stains.length>=46)s.stains.shift();s.stains.push({x:e.x,z:e.z,color,danger,ttl:danger?6:2.5,size:danger?1.8:rand(.62,1.15),seed:Math.random()*6})}
function damage(){if(s.inv>0)return;s.streak=0;sound('hurt');if(s.shield)s.shield=false;else{s.hits++;s.hp--}s.inv=s.trip===1&&s.chapter===0?1.55:1.1;s.hurtAt=s.time;s.shake=.45;if(s.hp===0)end()}
function update(dt){
 if(s.finish){
   s.finish.age+=dt;
   if(s.finish.age<.27&&!reducedMotion)dt*=.38;
   if(s.finish.age>.86)s.finish=null
 }
 for(const arc of s.arcs)arc.ttl-=dt;
 if(s.arcs.length)s.arcs=s.arcs.filter(a=>a.ttl>0);
 s.time+=dt;s.inv-=dt;s.flash-=dt;s.shot-=dt;s.spawn-=dt;s.box-=dt;s.shake=Math.max(0,s.shake-dt);
 if(s.time>=s.until)s.mod='';
 director(dt);if(mode!=='play')return;
 const wave=1+s.route.order.indexOf(s.chapter)+2*(s.trip-1),targetPace=s.elite?.002:roadPace[s.chapter]*(1+.085*Math.min(6,s.trip-1));
 s.pace+=(targetPace-s.pace)*(1-Math.exp(-dt*2));const ds=dt*s.pace;s.delta=ds;s.distance+=ds;const fromX=s.x;s.prevX=fromX;s.prevZ=s.z;
 const forward=Number(keys.has('ArrowDown')||keys.has('KeyS'))-Number(keys.has('ArrowUp')||keys.has('KeyW'));
 if(forward)s.aimZ=clamp(s.aimZ+forward*dt*.22,minDepth,maxDepth);
 if(!s.ride&&!s.airborne)s.z+=clamp((s.aimZ-s.z)*(1-Math.exp(-dt*16)),-.25*dt,.25*dt);
 for(const blast of s.blasts){blast.age+=dt;blast.z+=ds}s.blasts=s.blasts.filter(b=>b.age<.43);


 const direction=Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'));if(direction)s.aim=clamp(s.aim+direction*dt*1.8,-.98,.98);
 const lateral=s.aim-s.x,desired=clamp(lateral*18,-3.9,3.9)*(s.time<s.slowUntil?.50:1);
 s.vx+=clamp(desired-s.vx,-38*dt,38*dt);const dx=s.vx*dt;
 if(Math.abs(dx)>=Math.abs(lateral)&&dx*lateral>=0){s.x=s.aim;s.vx=0}else s.x=clamp(s.x+dx,-.98,.98);
 tickHazards(dt);if(mode!=='play')return;
 if(!s.airborne)s.stride+=Math.hypot(ds-(s.z-s.prevZ),dx*.060)*65;
 if(s.spawn<=0&&(s.chapter===0||s.chapter===2)&&!s.fork){
 const roster=region(s.chapter).roster;
 spawn(roster[Math.floor(Math.random()*roster.length)]);s.spawn=s.convoy?2.25:rand(.91,1.31)/pressure()}
 if(s.box<=0&&!s.elite&&s.chapter!==3&&s.chapter!==1){const kind=lootKinds[s.boxCount++%lootKinds.length];s.actors.push({type:kind,x:rand(-.83,.83),z:.06});s.box=rand(6.8,9.3)}
 if((pointer!==null||keys.has('Space'))&&s.shot<=0)volley();
 tickAlly(dt);
 counterWave();droneTick(dt);for(const ray of s.bullets)ray.ttl-=dt;s.bullets=s.bullets.filter(r=>r.ttl>0);
 for(const f of s.falls){f.ttl-=dt;f.z+=ds}s.falls=s.falls.filter(f=>f.ttl>0);
 for(const r of s.rings)r.ttl-=dt;s.rings=s.rings.filter(r=>r.ttl>0);
 for(const e of s.actors){
 if(e.gone)continue;if(elite(e)){tickElite(e,dt);continue}if(e.type==='fuse'||e.type==='node'){e.hit=Math.max(0,e.hit-dt);continue}if(e.type==='van'){moveVan(e,dt,ds);continue}const previous=e.z;
 if(e.guard){e.hit-=dt;runGuard(e,dt);if(mode!=='play')break;continue}
 if(enemies[e.type]){
 e.hit-=dt;e.age+=dt;
 e.walk=(e.walk||0)+dt*(e.type==='runner'||e.type==='hound'?10.9:e.type==='brute'?5:7.7)*(e.stagger>0?.30:1);
 tickMutant(e,dt);
 let desiredX=e.x;if(e.type==='plate'&&plateOpen(e)&&e.age%2.85<2.1)desiredX=s.x;
 if(e.lured)desiredX=e.lureX;else if(e.pursuit&&!e.pursuit.exit)desiredX=e.pursuit.x;else if(e.type==='spore'){const phase=e.age%2.1;if(phase<.46)e.chargeX=s.x;else if(phase<1.10)desiredX=e.chargeX===undefined?e.x:e.chargeX}
 else if(e.type==='runner'||e.flank){
   if(e.z>.07&&e.intercept===undefined)e.intercept=clamp(s.x+(e.flank?Math.sign(e.base)*.10:0),-.95,.95);
   if(e.intercept!==undefined)desiredX=e.intercept
 }else if(e.type==='hound')desiredX=e.base+.28*Math.sin(e.age*2.5);
 else if(e.type==='brute'&&e.z>.06&&e.z<.55)desiredX=s.x;
 const wish=clamp((desiredX-e.x)*3.2,-.75,.75);e.lateral=(e.lateral||0)+(wish-(e.lateral||0))*(1-Math.exp(-dt*6.4));
 e.kick=(e.kick||0)*Math.exp(-dt*9);e.x=clamp(e.x+(e.lateral+e.kick)*dt,-1.13,1.13);if(e.type==='hound'&&Math.abs(e.lateral)>.20)e.facing=Math.sign(e.lateral);
 if(e.type==='siren'&&!e.called&&e.z>.38){e.called=true;e.howlAt=e.age;spawn('runner',clamp(e.x+.28,-.85,.85));msg('Вой сирены')}
 }
 if(!e.fieldKit)e.z+=ds;
 if(enemies[e.type]){if(e.stagger>0){e.stagger-=dt;e.z-=dt*.23}else e.z+=dt*(e.flank?1.50:1)*Math.max(.003,enemies[e.type].speed-.065)*(e.type==='spore'?(e.age%2.1<.46?.18:e.age%2.1<1.10?2.8:.35):1)*(1+.035*Math.min(wave,9))}


 if(!e.lured&&e.pursuit&&!e.pursuit.exit){const v=e.pursuit;
 if(Math.abs(e.x-v.x)<.39&&Math.abs(e.z-v.z)<.07){e.gone=true;v.hull--;v.hit=.24;const p=project(v.x,v.z);particles({x:p[0],y:p[1]-20},'#ff9950',10,95);if(!v.hull)finishConvoy(v);continue}}
 if(enemies[e.type]&&!e.passed&&s.altitude<(e.type==='hound'?.55:1.55)&&touches(e,previous,fromX)){e.passed=true;
 const sign=Math.sign(e.x-s.x)||1;s.vx-=sign*.55;e.kick=sign*.82;e.hit=.12;e.side=sign;e.stagger=.13;
 const b=oval(e);particles(b,'#edac71',10,95);damage();if(mode!=='play')break}

 if(e.type==='ramp'&&!e.passed&&previous<=s.prevZ&&e.z>=s.z){e.passed=true;if(!s.airborne&&!s.ride&&Math.abs(e.x-s.x)<=rampWidth+.025){s.ride=e;s.altitude=0}}
 if((e.type==='gate'||e.type==='shock')&&!e.passed&&previous-s.prevZ<=.014&&e.z-s.z>=-.014){const blocked=e.type==='gate'?Math.abs(s.x-e.gap*.68)>.228:Math.abs(e.x-s.x)<.24;if(blocked){if(s.altitude>(e.type==='gate'?.42:.14)){gain(80,e,'ПРЫЖОК +80');charge(2)}else damage();e.passed=true}}
 if(!e.taken&&(!e.fieldKit||s.hp<3)&&(lootKinds.includes(e.type)||['beacon','battery','medic'].includes(e.type))&&canTake(e,previous,fromX))take(e);

 if(mode!=='play')break
 }
 if(mode==='play')stepHeight(dt,ds);

 s.actors=s.actors.filter(e=>!e.gone&&e.z<1.17);
 s.hazards=s.hazards.filter(h=>!h.owner||(!h.owner.gone&&s.actors.includes(h.owner)));
 if(s.radio&&!s.actors.some(e=>e.type==='battery'&&!e.taken)){s.radio=null;msg('Связь потеряна')}
 for(const p of s.sparks){p.dy+=180*dt;p.x+=p.dx*dt;p.y+=p.dy*dt;p.ttl-=dt}s.sparks=s.sparks.filter(p=>p.ttl>0);
 for(const f of s.labels){f.y-=dt*27;f.ttl-=dt}s.labels=s.labels.filter(f=>f.ttl>0)
}
function clearInput(){if(pointer!==null&&canvas.hasPointerCapture(pointer))canvas.releasePointerCapture(pointer);pointer=null;keys.clear();s.aimZ=s.z;s.aim=s.x;s.vx=0}
function panel(){
 const intro=mode==='intro',paused=mode==='paused',over=mode==='over',playing=mode==='play';
 const p=$('.panel');p.dataset.mode=mode;p.hidden=playing;
 $('.hud').hidden=$('.radio').hidden=$('.notice').hidden=!playing;
 $('.state-title').hidden=intro;
 $('.state-title').textContent=paused?'Пауза':s.score>s.recordTarget?'Новый рекорд!':'Сигнал потерян';
 $('.stats').textContent=intro?(best?'Рекорд  '+best:''):s.score+' очков';
 $('.story').hidden=intro;
 $('.story').textContent='Рейс '+s.trip+' · '+Math.floor(s.distance*60)+' м · Боссы '+s.bosses;
 $('.summary').textContent=intro?'⚡ Сбей 6 целей для цепной молнии':
   paused?'⚡ Уклоняйся впритирку для двойного заряда':
   'Цели '+s.kills+' · Лучшая серия '+s.longest+' · Рекорд '+best;
 $('.hint').hidden=!intro;$('#action b').textContent=intro?'В путь':paused?'Продолжить':'Ещё заезд';
 $('#home').hidden=intro;$('#restart').hidden=!paused;
 if(!playing&&document.activeElement?.blur)document.activeElement.blur()
}
function start(){
 unlockSound();
 if(mode==='paused')saveBest();
 clearInput();s=fresh();planTrip();s.prevSky=region(0).sky;
 msg(region(0).call,2.1);
 mode='play';panel();hud()
}
function play(){
 if(mode!=='paused'){start();return}
 unlockSound();
 clearInput();mode='play';panel();hud()
}
function pause(){if(mode!=='play')return;saveBest();clearInput();mode='paused';panel()}
function saveBest(){best=Math.max(best,s.score);try{localStorage.setItem('trassa17-best',best)}catch{}}
function end(){clearInput();saveBest();mode='over';panel()}
function home(){if(mode==='paused')saveBest();clearInput();mode='intro';s=fresh();panel()}
initSound();
$('#action').onclick=play;$('#pause').onclick=pause;$('#home').onclick=home;$('#restart').onclick=start;

canvas.onpointerdown=e=>{if(mode!=='play'||pointer!==null)return;pointer=e.pointerId;canvas.setPointerCapture(pointer);anchor=e.clientX;anchorY=e.clientY;origin=s.x;originZ=s.z};
canvas.onpointermove=e=>{if(e.pointerId!==pointer)return;
 s.aim=clamp(origin+(e.clientX-anchor)*2.65/canvas.clientWidth,-.98,.98);
 const dy=e.clientY-anchorY;s.aimZ=clamp(originZ+Math.sign(dy)*Math.max(0,Math.abs(dy)-4)*.68/canvas.clientHeight,minDepth,maxDepth)};
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{if(pointer===e.pointerId)pointer=null};
window.onkeydown=e=>{if((mode==='intro'||mode==='over')&&e.code==='Space'&&!e.repeat&&e.target?.tagName!=='BUTTON'){e.preventDefault();start()}if(mode==='play'&&['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS','Space'].includes(e.code)){e.preventDefault();keys.add(e.code)}if(e.code==='Escape'&&!e.repeat){if(mode==='play')pause();else if(mode==='paused')play()}};
window.onkeyup=e=>keys.delete(e.code);window.addEventListener('pagehide',()=>{if(mode==='play')saveBest()});window.onblur=pause;document.onvisibilitychange=()=>{if(document.hidden)pause()};
panel();
function frame(now){const elapsed=Math.min(.10,Math.max(0,(now-last)/1000));last=now;
 if(mode==='play'){const steps=Math.max(1,Math.ceil(elapsed*90));for(let n=0;n<steps&&mode==='play';n++)update(elapsed/steps||1/900);hud()}
 if(mode==='play'||mode!==lastDrawMode){render();lastDrawMode=mode}requestAnimationFrame(frame)}let lastDrawMode='';requestAnimationFrame(frame);
