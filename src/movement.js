// Hero movement. A ramp and a manual jump share a ballistic arc, but only
// the higher ramp jump can clear standing enemies and stagger them on landing.
const jumpDelay=2.65;
function requestJump(){
 if(mode!=='play'||s.fork||s.done||s.airborne)return;
 s.jumpBuffer=s.time+.12
}
function startJump(speed,ramp){
 s.ride=null;s.airborne=true;s.jumpBuffer=0;s.rampJump=ramp;
 // Inherit the incline's vertical velocity at take-off.
 s.rise=speed+grade(s.distance+restDepth-s.z)*s.pace;
 if(!ramp)s.jumpReady=s.time+jumpDelay;
 const [x,y]=project(s.x,s.z);
 particles({x,y},'#efd4a1',ramp?10:4,66);sfx('lift')
}
function stepHeight(dt,ds){
 s.landing=Math.max(0,s.landing-dt);
 if(s.ride){
   const u=(s.ride.z-s.z)/rampLength;
   s.altitude=rampRise*clamp(u,0,1);
   if(u>=1)startJump(3.42+s.pace*rampRise/rampLength,true);
   else if(Math.abs(s.x-s.ride.x)>rampWidth+.028)startJump(.4,false);
   return
 }
 if(!s.airborne){
   if(s.jumpBuffer>s.time&&s.jumpReady<=s.time&&!s.done&&!s.fork)startJump(3.91,false);
   return
 }
 const q=s.distance+restDepth-s.z;
 s.altitude+=s.rise*dt-4.905*dt*dt-(elevation(q)-elevation(q-ds));
 s.rise-=9.81*dt;
 if(s.altitude>0)return;
 const heavy=s.rampJump;
 s.altitude=s.rise=0;s.airborne=s.rampJump=false;s.landing=.18;
 const [x,y]=project(s.x,s.z);
 particles({x,y},s.route.weather==='rain'?'#addde4':'#d6b081',heavy?17:8,heavy?102:64);
 sfx('land');
 if(!heavy)return;
 s.shake=Math.max(s.shake,.21);s.blasts.push({x:s.x,z:s.z,age:0});
 for(const e of s.actors){
   if(e.gone||!enemies[e.type]||elite(e)||Math.abs(e.x-s.x)>.62||Math.abs(e.z-s.z)>.17)continue;
   damageTarget(e,3,oval(e));e.stagger=.38
 }
}
function steerHero(dt,ds){
 const forward=Number(keys.has('ArrowDown')||keys.has('KeyS'))-Number(keys.has('ArrowUp')||keys.has('KeyW'));
 if(forward)s.aimZ=clamp(s.aimZ+forward*dt*.30,minDepth,maxDepth);
 if(!s.ride&&!s.airborne)s.z+=clamp((s.aimZ-s.z)*(1-Math.exp(-dt*16)),-.25*dt,.25*dt);
 const direction=Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'));
 if(direction)s.aim=clamp(s.aim+direction*dt*steerSpeed,-.98,.98);
 const lateral=s.aim-s.x,grip=s.airborne?.68:s.time<s.slowUntil?.50:1;
 const desired=clamp(lateral*18,-3.9,3.9)*grip,accel=(s.airborne?19:38)*dt;
 const braking=Math.abs(s.vx)>1.65&&s.vx*lateral<0&&!s.airborne;
 s.vx+=clamp(desired-s.vx,-accel,accel);
 const dx=s.vx*dt;
 if(Math.abs(dx)>=Math.abs(lateral)&&dx*lateral>=0){s.x=s.aim;s.vx=0}
 else s.x=clamp(s.x+dx,-.98,.98);
 s.lean+=(s.vx-s.lean)*(1-Math.exp(-dt*13));
 if(!s.airborne){
   const old=s.stride;
   s.stride+=Math.hypot(ds-(s.z-s.prevZ),dx*.060)*65;
   if((Math.floor(old/Math.PI)!==Math.floor(s.stride/Math.PI)||braking)&&s.time>s.stepAt){
     s.stepAt=s.time+.095;
     const [x,y]=project(s.x+.075*Math.sign(Math.cos(s.stride)),s.z,s.altitude);
     const rain=s.route.weather==='rain';
     if(!reducedMotion)for(let i=0;i<(braking||rain?6:3);i++){
       s.sparks.push({x,y,dx:-s.vx*18+18*Math.sin(i*4),dy:-16-i*6,ttl:.18+i*.016,
         r:rain?1.2:1.75,color:rain?'#b8e4ed':'#d8b484',glob:true})
     }
   }
 }
}
function clearFlight(){
 s.ride=null;s.airborne=s.rampJump=false;
 s.altitude=s.rise=s.jumpBuffer=s.landing=0
}
