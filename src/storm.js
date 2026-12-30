// The stripe stays fixed after the warning. Bait a pack onto it and sidestep.
// Never advance the gameplay RNG when a frame is painted.
const strikeAt=1.12,boltRadius=.245;
function callStorm(x){
 const lane=clamp(x,-.86,.86);
 s.hazards.push({kind:'bolt',x:lane,age:0,fired:false,seed:s.time*31+lane*67});
 sfx('static');
 if(!s.elite)hint('storm','Молния бьёт и врагов. Уведи их под удар',1.8)
}
function discharge(h){
 h.impactZ=s.z;
 const [x,y]=project(h.x,h.impactZ);
 s.shake=Math.max(s.shake,.23);
 sfx('thunder');particles({x,y},'#a1fcff',23,152);
 addStain({x:h.x,z:s.z},'#2c2823',false);
 for(const stain of s.stains){
   if(stain.danger&&Math.abs(stain.x-h.x)<boltRadius&&stain.z>.15){
     stain.danger=false;stain.color='#423b2c';stain.ttl=.65
   }
 }
 for(const e of s.actors){
   if(e.gone||elite(e)||Math.abs(e.x-h.x)>boltRadius||e.z<.15||e.z>s.z+.05)continue;
   if(e.type==='coil'&&!e.mine){emp(e);continue}
   if(!enemies[e.type])continue;
   const to=oval(e);
   s.arcs.push({from:{x,y},to,ttl:.23});
   if(e.type==='plate')e.armour=0;
   damageTarget(e,5,to);
   if(!e.gone)e.stagger=.56
 }
}
function drawStormLane(h){
 const t=clamp(h.age/strikeAt,0,1),x=h.x,edge=h.fired?'#b8ffff':'#ffb366';
 const hot=smoothUnit((t-.58)/.42);
 g.save();
 strip(x,.15,1.02,boltRadius,h.fired?'#9bfcff55':'#f4612137');
 for(const sign of [-1,1]){
   strip(x+sign*boltRadius,.15,1.02,.006,edge);
   for(let j=0;j<7;j++){
     const z=.31+j*.092;
     const a=project(x+sign*boltRadius,z),b=project(x+sign*(boltRadius-.055),z+.009);
     g.strokeStyle=edge;g.lineWidth=1.35;g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke()
   }
 }
 if(!h.fired){
   const [px,py]=project(x,s.z),r=roadHalf(s.z)*boltRadius;
   ovalLine(px,py,r,12,edge,1.5,'#ffb44d38');
   ovalLine(px,py,r*(1-t),12*(1-t),'#ffedab',2);
   for(let i=0;i<5;i++){
     const z=.17+((i/5+.79*t)%1)*.79;
     const [a,b]=project(x,z);
     glow(a,b,13+hot*12,'#ffc55477')
   }
   if(hot>0){
     g.globalAlpha=hot;
     for(const side of [-1,1])lightning(px+side*r,py,px+side*r*.5,py-49*hot,h.seed+side+Math.floor(h.age*17),.95)
   }
 }
 g.restore()
}
// Fractal channel with fixed endpoints, broad corona and a white-hot filament.
function channel(x1,y1,x2,y2,seed,width,branches){
 const dx=x2-x1,dy=y2-y1,length=Math.hypot(dx,dy)||1;
 const steps=branches?64:Math.max(5,Math.min(24,Math.ceil(length/8)));
 const points=[];
 const noise=n=>{const a=Math.sin(seed+n*91.73)*43758.54;return (a-Math.floor(a))*2-1};
 for(let i=0;i<=steps;i++){
   const f=i/steps;
   let zig=0;
   for(let j=2;j<=steps;j*=2){
     const u=f*j,k=Math.floor(u);
     zig+=(noise(k+j*3)*(1-u+k)+noise(k+1+j*3)*(u-k))/Math.pow(j,.72)
   }
   zig*=Math.sin(f*Math.PI)**.45*Math.min(94,length*.22);
   points.push([x1+dx*f+dy/length*zig,y1+dy*f-dx/length*zig])
 }
 if(branches){
   for(let i=8;i<57;i+=7){
     const [a,b]=points[i],side=i%2?1:-1;
     channel(a,b,a+side*(29+58*Math.abs(noise(i))),b+(23+66*Math.abs(noise(i+1))),seed+i,width*.32,false)
   }
 }
 g.save();g.lineJoin='round';g.lineCap='round';g.beginPath();
 for(const [x,y] of points)g.lineTo(x,y);
 for(const [color,w] of [['#39a6ff27',8],['#64e4ff64',3],['#edffff',1]]){
   g.strokeStyle=color;g.lineWidth=width*w;g.stroke()
 }
 g.restore()
}
function lightning(x1,y1,x2,y2,seed,width=2){
 channel(x1,y1,x2,y2,seed,width,false)
}
function drawSkyStrike(h){
 const t=h.age-strikeAt,origin=200+114*Math.sin(h.seed);
 const [x,y]=project(h.x,h.impactZ??s.z);
 g.save();
 if(!h.fired){
   const progress=smoothUnit((h.age-.62)/.5);
   if(progress>0){
     glow(origin,16,134,'#9bdaff88');
     g.globalAlpha=progress*.84;
     channel(origin,-5,origin+(x-origin)*progress*.61,progress*y*.61,h.seed,1.25,true)
   }
 }else{
   const strength=clamp(1-t/.36,0,1);
   const flash=reducedMotion?.22:Math.max(.14,1-7*t,.68-Math.abs(t-.14)*12);
   rect(0,0,W,H,'rgba(81,168,250,'+flash*.19+')');
   g.globalAlpha=strength;
   glow(origin,20,180,'#c6f7ffcc');glow(x,y,115*strength,'#80eaffde');
   const seed=h.seed+(reducedMotion?0:Math.floor(t*13));
   channel(origin,-8,x,y,seed,2.1+flash*1.35,true);
   const r=roadHalf(h.impactZ)*boltRadius;
   for(let i=0;i<6;i++)lightning(x,y,x+Math.cos(i)*r,y+Math.sin(i)*17,seed+i,1.4);
   ovalLine(x,y,r*(1+2*t),12+37*t,'#c6ffff',2.4)
 }
 g.restore()
}
