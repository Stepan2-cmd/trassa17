// The van overtakes on the free shoulder, steers around threats, and can
// protect its next collision if the player holds the line behind it.
const coverTime=1.05;
function beginConvoy(){
 const side=s.x>.15?-1:s.x<-.15?1:Math.random()<.5?-1:1;
 const van={type:'van',side,x:side*1.10,z:1.027,age:0,hull:3,launched:0,next:1.5,
   exit:false,hit:0,speed:.34,steer:0,roll:0,heave:0,spring:0,evade:0,
   cover:0,ram:false,tracks:[],lastTrack:0};
 s.convoy=van;s.actors.push(van);
 hint('escort','Держись за фургоном, чтобы зарядить таран',3.3);
 sfx('engine')
}
function driveLine(v,dt){
 if(v.exit)return v.hull?v.side*.35:v.side*1.54;
 if(v.z>.675)return v.side*(.65+.45*clamp((v.z-.65)/.31,0,1));
 v.evade-=dt;
 if(v.evade<=0&&!v.ram){
   const threat=s.actors.find(e=>e.pursuit===v&&!e.gone&&v.z-e.z<.37&&Math.abs(v.x-e.x)<.49);
   if(threat){
     v.side=v.x<0?1:-1;v.evade=1.52
   }
 }
 return v.side*.61+.09*Math.sin(v.age*2.7)
}
function moveVan(v,dt,ds){
 v.age+=dt;v.hit=Math.max(0,v.hit-dt);
 const q=s.distance+restDepth-v.z;
 const slope=grade(q),old=v.speed;
 const target=v.exit?(v.hull?.98:0):s.pace+clamp((v.z-.53)*.92,-.055,.245)
   -.012*slope-(v.hit>0?.16:0);
 v.speed+=clamp(target-v.speed,-.34*dt,(v.exit?.52:.16)*dt);
 v.z+=ds-v.speed*dt;
 const lane=driveLine(v,dt),wish=clamp((lane-v.x)*2.1,-.82,.82);
 v.steer+=(wish-v.steer)*(1-Math.exp(-dt*4.6));
 v.x+=v.steer*dt;
 v.braking=v.hit>0||v.speed<old-.001||Math.abs(v.steer)>.65;
 v.roll+=(v.steer-v.roll)*(1-Math.exp(-dt*5));
 // Damped suspension responds to wheel travel and to braking, not a screen timer.
 const load=2.1*Math.sin(q*45)+slope*.55+(v.braking?3:0);
 v.spring+=((load-v.heave)*180-v.spring*17)*dt;v.heave+=v.spring*dt;
 if(v.z>s.z-.018&&v.z<s.z+.115&&Math.abs(s.x-v.x)<.41){
   const side=Math.sign(v.x)||v.side;
   s.x=clamp(v.x-side*.41,-.98,.98);s.aim=s.x;if(side*s.vx>0)s.vx=0
 }
 for(const mark of v.tracks){mark.z+=ds;mark.age+=dt}
 v.tracks=v.tracks.filter(mark=>mark.age<.74&&mark.z<1.09);
 if(v.age-v.lastTrack>.042&&v.z<1.04){
   v.tracks.push({x:v.x,z:v.z,age:0,hard:v.braking});v.lastTrack=v.age
 }
 if(v.exit){v.departAge+=dt;if(v.departAge>3.5||v.z>1.16)v.gone=true;return}
 if(!v.ram&&v.z<s.z-.065){
   const behind=Math.abs(s.x-v.x)<.31&&!s.airborne;
   v.cover=clamp(v.cover+(behind?dt:-dt*.58),0,coverTime);
   if(v.cover>=coverTime){v.ram=true;feedback('ТАРАН ГОТОВ');sfx('parry')}
 }
 if(v.launched<5&&v.age>=v.next){
   const x=clamp(v.x+rand(-.45,.45),-.9,.9);
   spawn(v.launched%2?'runner':'hound',x,.18);
   s.actors.at(-1).pursuit=v;v.launched++;v.next+=1.38
 }
 if(v.launched===5&&!s.actors.some(e=>e.pursuit===v&&!e.gone))finishConvoy(v)
}
function hitsVan(e,v){
 if(Math.abs(e.x-v.x)>=.39||Math.abs(e.z-v.z)>=.07)return false;
 const [x,y]=project(v.x,v.z);
 v.spring-=42;
 if(v.ram){
   v.ram=false;v.cover=0;v.speed+=.14;e.throwSpeed=1.4;
   destroy(e);sfx('land');feedback('ТАРАН');
   particles({x,y:y-42},'#86ffe0',18,117)
 }else{
   e.gone=true;v.hull--;v.hit=.24;sfx('dent');
   particles({x,y:y-20},'#ff9950',12,95);if(!v.hull)finishConvoy(v)
 }
 return true
}
function drawTracks(v){
 if(v.tracks.length<2)return;
 g.save();g.lineCap='round';
 for(const side of [-1,1]){
   let previous;
   for(const mark of v.tracks){
     const x=mark.x+side*.289,k=worldScale(mark.z);
     const p=project(x,mark.z);
     if(previous){
       g.globalAlpha=(1-mark.age/.74)*(mark.hard?.49:.2);
       g.strokeStyle='#251e1a';g.lineWidth=k*8;g.beginPath();g.moveTo(...previous);g.lineTo(...p);g.stroke()
     }
     previous=p;
     if(!reducedMotion){
       g.globalAlpha=.19*(1-mark.age/.74);
       const r=k*(3+mark.age*21),drift=side*mark.age*31;
       glow(p[0]+drift,p[1]-r,r,s.route.weather==='rain'?'#d8f6ff':'#ffd398')
     }
   }
 }
 g.restore()
}
function drawVan(v){
 const k=worldScale(v.z),[x,y]=project(v.x,v.z),w=124,h=148;
 g.save();
 if(v.exit)g.globalAlpha*=clamp((3.5-v.departAge)/.90,0,1);
 g.translate(x,y);g.scale(k,k);
 ovalLine(2,-3,61,8,'#251e1844',1,'#221c1755');
 g.save();
 g.translate(0,reducedMotion?0:v.heave);g.rotate(-.083*v.roll);
 if(art.van.naturalWidth)g.drawImage(art.van,-w/2,-h,w,h);
 g.globalCompositeOperation='lighter';
 for(const side of [-1,1]){
   const lampX=side*47;
   const blink=side*v.steer>.23&&v.age%.46<.22;
   glow(lampX,-26,v.braking?22:11,blink?'#ffbf2c':v.braking?'#ff3217e5':'#f9492575');
   if(blink)rect(lampX-3,-32,7,5,'#ffb234')
 }
 if(v.hit)glow(0,-62,61,'#ff562f88');
 g.restore();
 if(!v.exit){
   for(let i=0;i<3;i++)rect((i-1.5)*15,-h-9,13,4,v.hit?'#fff5b4':i<v.hull?'#7ce4bc':'#4a4238');
   if(v.z<s.z-.065){
     const fill=v.ram?'#8cfff3':'#ffce75';
     rect(-34,4,68,6,'#162322');rect(-33,5,66*v.cover/coverTime,4,fill);
     for(const side of [-1,1])poly([[side*26,23],[0,13],[0,18],[side*26,28]],fill);
     if(v.ram)ovalLine(0,-h*.5,68,h*.55,'#8cfff3',2,'#83ffff17')
   }
 }
 g.restore()
}
