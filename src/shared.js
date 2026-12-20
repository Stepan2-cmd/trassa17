// Shared collision geometry, vehicles, projectiles and road obstacles.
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

function hurtbox(e){if(e.type==='node'){const [x,y]=project(e.x,e.z),k=worldScale(e.z);return {x,y:y-26*k,rx:13*k,ry:19*k}}if(e.type==='fuse'){const p=project(e.x,e.z),k=worldScale(e.z);return{x:p[0],y:p[1]-21*k,rx:11*k,ry:21*k}}
 if(elite(e)&&isOpen(e)){const b=pose(e),p=localPoint(b,.5,e.type==='choir'?.36:e.type==='borer'?.29:.52);return{x:p.x,y:p.y,rx:b.w*.17,ry:b.h*.15}}
 if(e.type!=='coil')return oval(e);
 const p=project(e.x,e.z),k=worldScale(e.z);return {x:p[0],y:p[1]-17*k,rx:13*k,ry:17*k}}

function drawBlast(b){const p=project(b.x,b.z),k=worldScale(b.z),r=b.age/.43;
 g.save();g.strokeStyle='rgba(132,255,225,'+(1-r)+')';g.lineWidth=4*(1-r)+1;g.beginPath();g.ellipse(p[0],p[1]-6*k,4+r*104*k,3+r*44*k,0,0,7);g.stroke();g.restore()}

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
   const t=h.ricochet?clamp(h.age/due,0,1):clamp((h.age-wind)/(due-wind),0,1),px=src.x+(x-src.x)*t,py=src.y+(y-src.y)*t-(acid?55:0)*Math.sin(t*Math.PI);
   if(acid){g.fillStyle='#a2d23e';g.beginPath();g.arc(px,py,4+t*4,0,7);g.fill();rect(px-2,py-3,3,2,'#f6ffba')}
   else for(const dx of [-5,0,5])poly([[px+dx-2,py-10],[px+dx+2,py-9],[px+dx,py+5]],'#ffe0a6')
 }g.restore()
}

function drawNode(e){
 const [x,y]=project(e.x,e.z),k=worldScale(e.z),b=pose(e.parent),p=localPoint(b,.5,.36);
 g.save();g.strokeStyle='#c78166';g.lineWidth=2;g.beginPath();g.moveTo(x,y-25*k);g.quadraticCurveTo((x+p.x)/2,y-14*k,p.x,p.y);g.stroke();
 g.translate(x,y);g.scale(k,k);poly([[-13,0],[-8,-17],[-12,-30],[0,-44],[12,-31],[7,-14],[12,0]],'#5b4741');
 g.fillStyle='#ffa36f';g.beginPath();g.ellipse(0,-29,6+Math.sin(s.time*8),10,0,0,7);g.fill();g.restore()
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

function railTime(reverse){return reverse?2.63:1.65}
function railCentre(h){
 const t=clamp((h.age-1.10)/railTime(h.reverse),0,1);
 if(h.reverse)return h.side*.66*Math.cos(2*Math.PI*t);
 return h.side*.70*(1-2*t*t*(3-2*t))
}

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

function addStain(e,color,danger){if(s.stains.length>=46)s.stains.shift();s.stains.push({x:e.x,z:e.z,color,danger,ttl:danger?6:2.5,size:danger?1.8:rand(.62,1.15),seed:Math.random()*6})}
