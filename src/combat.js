// Shots are simulated in road coordinates. The target only influences the
// launch vector. Changing lanes after a shot cannot steer it into an enemy.
const shotSpeed=6.9;
function fire(offset){
 let nearest=null;
 for(const e of s.actors){
   if(e.gone||!targetable(e)||e.z<-.64||e.z>s.z+.018)continue;
   if(Math.abs(e.x-s.x-offset)<.17&&(!nearest||e.z>nearest.z))nearest=e
 }
 const reach=nearest?Math.max(.09,s.z-nearest.z):.72;
 const lead=nearest?clamp((nearest.lateral||0)*reach/shotSpeed,-.12,.12):0;
 const aimX=nearest?nearest.x+lead:s.x+offset;
 const mark=nearest?hurtbox(nearest):null;
 if(!offset){
   const pivot=weapon(heroPose()).pivot;
   const [x,y]=project(aimX,s.z-reach,.75);
   s.flashDir=clamp(Math.atan2((mark?.y??y)-pivot.y,(mark?.x??x)+lead*roadHalf(s.z-reach)-pivot.x),-2.67,-.46)
 }
 const charged=s.focusRound===s.rounds;
 const a=muzzle(),slope=clamp((aimX-s.x)/reach,-1.7,1.7);
 const shot={a,b:a,z:s.z,x:s.x,depth:s.z,slope,round:s.rounds,
   charged,precise:s.precisionRound===s.rounds,blue:charged||electrified(),pierce:!!s.build.pierce,ttl:.255};
 s.bullets.push(shot)
}
function hitRadius(e){
 if(elite(e))return isOpen(e)?.172:.34;
 return ({brute:.203,hound:.175,coil:.117,fuse:.113,node:.126,plate:.17})[e.type]??.133
}
function tickBullets(dt){
 for(const b of s.bullets){
   b.ttl-=dt;
   // Drone beams and short-lived impact trails have no physical projectile.
   if(b.z==null||b.stopped)continue;
   const step=shotSpeed*dt,dx=b.slope*step;
   const nextZ=b.z-step;
   let hit=null,best=Infinity;
   for(const e of s.actors){
     if(e.gone||e===b.through||!targetable(e)||e.z>b.z+.018||e.z<nextZ-.018)continue;
     const t=clamp((b.z-e.z)/step,0,1);
     if(t<best&&Math.abs(e.x-b.x-t*dx)<=hitRadius(e)){best=t;hit=e}
   }
   // A deliberate first shot after releasing the trigger (or an electric
   // round) can destroy an incoming missile before it reaches the road.
   if(b.blue||b.precise)for(const h of s.hazards){
     if(!h.launch||h.fired||h.cancel)continue;
     const pos=missilePoint(h);
     if(pos.z>b.z+.018||pos.z<nextZ-.018)continue;
     const t=clamp((b.z-pos.z)/step,0,1);
     if(t>=best||Math.abs(pos.x-b.x-t*dx)>.164)continue;
     h.cancel=true;best=t;hit=null;
     const [x,y]=project(pos.x,pos.z,pos.height);
     b.b={x,y};b.stopped=true;b.ttl=.055;
     particles(b.b,'#92ffff',12,108);charge(1);sfx('parry');feedback('ПЕРЕХВАТ');
     break
   }
   if(b.stopped)continue;
   b.x+=dx;b.z=nextZ;
   const [x,y]=project(b.x,b.z,.82);
   // Ease out from the actual muzzle instead of drawing a shoulder-to-road ray.
   const blend=clamp((b.depth-b.z)/.37,0,1);
   b.b={x:b.a.x+(x-b.a.x)*blend,y:b.a.y+(y-b.a.y)*blend};
   if(!hit)continue;
   const pt=hurtbox(hit);
   pt.x+=clamp((b.x-(1-best)*dx-hit.x)*roadHalf(hit.z),-pt.rx*.65,pt.rx*.65);
   if(hit.type==='coil'){if(hit.mine)detonate(hit);else emp(hit)}
   else{
     const close=hit.type==='warden'&&isOpen(hit)&&b.depth<=.79;
     const blocked=hit.type==='plate'&&!plateOpen(hit)||elite(hit)&&!isOpen(hit);
     applyShot(hit,pt,close,b);
     if(!blocked&&b.pierce&&enemies[hit.type]&&!elite(hit)){
       b.through=hit;b.pierce=false;b.a=pt;b.depth=b.z;b.b=pt;
       continue
     }
   }
   b.b=pt;b.stopped=true;b.ttl=.055
 }
 s.bullets=s.bullets.filter(b=>b.ttl>0)
}
function drawTracer(ray){
 const physical=ray.z!=null,age=physical?(ray.stopped?1-ray.ttl/.055:0):clamp(1-ray.ttl/.088,0,1);
 const dx=ray.b.x-ray.a.x,dy=ray.b.y-ray.a.y,len=Math.hypot(dx,dy);
 if(len<.5)return;
 const tail=Math.min(1,(ray.charged?114:74)/len)*(1-age);
 g.save();g.globalAlpha=clamp(1-age,0,1);g.lineCap='round';
 const x=ray.b.x-dx*tail,y=ray.b.y-dy*tail;
 const grad=g.createLinearGradient(x,y,ray.b.x,ray.b.y);
 grad.addColorStop(0,ray.blue?'#56eaff00':'#ffb93800');
 grad.addColorStop(1,ray.blue?'#5cefff':'#ffb039');
 for(const [color,width,f] of [[grad,ray.charged?6:3.2,1],[ray.blue?'#d2ffff':'#ffffcb',1.45,.58]]){
   g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(ray.b.x-dx*tail*f,ray.b.y-dy*tail*f);g.lineTo(ray.b.x,ray.b.y);g.stroke()
 }
 glow(ray.b.x,ray.b.y,10,ray.blue?'#85fcffad':'#ffcf6ea6');g.restore()
}
function feedback(text){
 s.feedback={text,start:s.time}
}
function drawFeedback(){
 const f=s.feedback;
 if(!f||s.time-f.start>.72||s.fork||s.hunt)return;
 const u=(s.time-f.start)/.72;
 g.save();g.globalAlpha=Math.min(1,4*(1-u));
 const x=clamp(project(s.x,s.z)[0],75,325),y=project(s.x,s.z)[1]+40-(reducedMotion?0:12*u);
 g.font='900 12px system-ui, sans-serif';g.lineJoin='round';g.textAlign='center';
 g.strokeStyle='#142523';g.lineWidth=3.5;g.strokeText(f.text,x,y);
 g.fillStyle='#b8fff0';g.fillText(f.text,x,y);g.restore()
}

function missileLaunch(e){
 const b=pose(e);
 return {x:e.x,z:e.z,height:b.h*.62*metreWidth/roadHalf(e.z)}
}
function missilePoint(h,back=0){
 const acid=h.kind==='acid',due=acid?1.26:1.04,wind=h.ricochet?0:due*.47;
 const t=clamp((h.age-wind-back)/(due-wind),0,1);
 const src=h.launch||missileLaunch(h.owner);
 return {x:src.x+(h.x-src.x)*t,z:src.z+(h.z-src.z)*t,
   height:src.height*(1-t)+(acid?5.3:.85)*t*(1-t)}
}
function drawMissile(h){
 if(h.cancel||h.fired||(!h.launch&&(!h.owner||h.owner.gone)))return;
 const acid=h.kind==='acid',color=acid?'#c3ef66':'#ffb25e';
 const [x,y]=project(h.x,h.z),r=(acid?.22:.18)*roadHalf(h.z);
 const head=missilePoint(h),[px,py]=project(head.x,head.z,head.height);
 g.save();
 ovalLine(x,y,r,9,color,1.5,acid?'#b4e23a30':'#ffaf6838');
 if(!h.launch){
   glow(px,py,22,color+'b5');
   g.setLineDash([4,6]);g.strokeStyle=color;g.beginPath();g.moveTo(px,py);
   g.quadraticCurveTo((px+x)/2,(y+py)/2-(acid?118:12),x,y);g.stroke()
 }else{
   const k=worldScale(head.z);
   ovalLine(...project(head.x,head.z),9*k,3*k,'#2b1d1240',1,'#2b1d1250');
   const prev=missilePoint(h,.09),[ax,ay]=project(prev.x,prev.z,prev.height);
   const length=Math.hypot(px-ax,py-ay);
   g.translate(px,py);g.rotate(Math.atan2(py-ay,px-ax));
   glow(0,0,20*k,color+'98');
   if(acid){
     for(let i=5;i>=0;i--)ovalLine(-i*length*.18,Math.sin(i*7)*4,(8-i)*k,(7-i)*k,'#d7f694',1,'#9cc62a')
   }else{
     for(const dy of [-6,0,6]){
       poly([[-length,dy],[-5,dy-2],[7,dy],[-5,dy+2]],'#ffac49af');
       poly([[-10,dy-2],[7,dy],[-10,dy+2]],'#fff4c8')
     }
   }
 }
 g.restore()
}

// Reward firing on the opening beat. One bonus per shield cycle, even
// with several pellets in the air or an extra fan from the Choir.
const coreWindow=.34;
function trackCore(e){
 if(!isOpen(e)){e.vulnerableAt=null;return}
 if(e.vulnerableAt!=null)return;
 e.vulnerableAt=s.time;e.countered=false;
 tone(550,830,.13,.09,'triangle')
}
function coreReady(e){
 return e.vulnerableAt!=null&&!e.countered&&s.time-e.vulnerableAt<=coreWindow
}
function drawCore(e,b,p){
 const t=(s.time-e.vulnerableAt)/coreWindow;
 const r=(.17+.19*(1-t))*b.w;
 g.save();g.strokeStyle='#ffea95';g.lineWidth=2;
 glow(p.x,p.y,31,'#ffb23594');
 for(let i=0;i<4;i++){
   const a=i*Math.PI/2;
   g.beginPath();g.arc(p.x,p.y,r,a-.41,a+.41);g.stroke()
 }
 g.restore()
}
