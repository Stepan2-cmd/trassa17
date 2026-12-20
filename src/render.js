function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
function poly(p,c){g.fillStyle=c;g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill()}
function strip(x,a,b,width,color){poly([project(x-width,a),project(x+width,a),project(x+width,b),project(x-width,b)],color)}
const farDepth=-12,cameraZ=1.24,lens=70.8,eye=2.19,metreWidth=2.5;
const roadHalf=z=>lens/Math.max(.055,cameraZ-z),worldScale=z=>roadHalf(z)/149;
const groundY=z=>horizon+eye*roadHalf(z),depthAtY=y=>cameraZ-lens*eye/Math.max(.001,y-horizon);
function project(x,z,metres=0){const k=roadHalf(z);return [200+x*k,horizon+k*(eye-metres/metreWidth)]}
function groundMarks(spacing,draw){for(let i=Math.ceil((farDepth-s.distance)/spacing);i*spacing+s.distance<1.14;i++)draw(i,i*spacing+s.distance)}
const raster=document.createElement('canvas'),rw=400,rh=350;raster.width=rw;raster.height=rh;
const rg=raster.getContext('2d'),pixels=rg.createImageData(rw,rh),rows=[];
function prepareRoad(){
 if(!art.pavement.naturalWidth)return;const levels=new Map();
 function mip(w,h){let key=w+','+h;if(levels.has(key))return levels.get(key);let c=document.createElement('canvas');c.width=w;c.height=h;let ctx=c.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(art.pavement,0,0,w,h);let data=ctx.getImageData(0,0,w,h).data;levels.set(key,data);return data}
 const level=n=>clamp(Math.round(Math.log2(Math.max(1,n))),0,8);
 for(let j=0;j<rh;j++){
 const y=horizon+(j+.5)*(H-horizon)/rh,z=depthAtY(y),k=roadHalf(z);
 const w=1024>>level(1024/(8*k)),h=1024>>level(1024*Math.abs(depthAtY(y+(H-horizon)/rh)-z)/.92);
 const xs=new Uint16Array(rw),fx=new Uint8Array(rw);
 for(let x=0;x<rw;x++){let u=(x+.5-200)/k;if(Math.abs(u)>3.9)u=Math.sign(u)*(2.2+Math.abs(((Math.abs(u)-3.9)%3.4)-1.7));const sx=clamp((u/8+.5)*w,0,w-1.001);xs[x]=Math.floor(sx)*4;fx[x]=(sx%1)*256;pixels.data[(j*rw+x)*4+3]=255*clamp((y-horizon-2)/30,0,1)}
 rows.push({src:mip(w,h),xs,fx,w,h,z})}}
function drawGround(){
 if(!rows.length)prepareRoad();if(!rows.length)return;
 const out=pixels.data;
 for(let j=0;j<rh;j++){const {src,xs,fx,w,h,z}=rows[j];let v=(z-s.distance)/.92;v=(v-Math.floor(v))*h;const row=Math.floor(v),a=row*w*4,b=((row+1)%h)*w*4,fy=(v-row)*256|0;
 for(let x=0,ptr=j*rw*4;x<rw;x++,ptr+=4){const p=a+xs[x],q=b+xs[x],f=fx[x];for(let c=0;c<3;c++){const t=(src[p+c]<<8)+(src[p+c+4]-src[p+c])*f,u=(src[q+c]<<8)+(src[q+c+4]-src[q+c])*f;out[ptr+c]=((t<<8)+(u-t)*fy)>>16}}}
 rg.putImageData(pixels,0,0);g.drawImage(raster,0,horizon,W,H-horizon)}
function road(t){
 const key=region(s.chapter).sky,fade=clamp(s.local/1.35,0,1);rect(0,0,W,H,'#665d4b');
 const vp={land:.81,bridge:.81,depot:.81,marsh:.753,station:.864,haven:.759};
 function layer(k,a){const im=art[k];if(im.naturalWidth){g.globalAlpha=a;g.drawImage(im,0,0,W,horizon/vp[k]);g.globalAlpha=1}}
 if(fade<1)layer(s.prevSky,1);layer(key,fade);
 if(s.chapter===(campaignMode?5:3)&&s.local<3.6){
 const edge=(W+160)*clamp((s.local-.45)/2.9,0,1)-80;
 const night=g.createLinearGradient(edge-70,0,edge+70,0);
 night.addColorStop(0,'rgba(9,18,30,0)');night.addColorStop(1,'rgba(9,18,30,.78)');
 g.save();g.globalAlpha=fade;rect(0,0,W,horizon+2,night);g.restore()
 }
 drawGround();
 // Follow the painted centre line to its vanishing point, then resolve into moving dashes.
 const wash=g.createLinearGradient(0,horizon-1,0,horizon+42);wash.addColorStop(0,'rgba(215,183,117,.66)');wash.addColorStop(.58,'rgba(200,171,109,.42)');wash.addColorStop(1,'rgba(200,171,109,0)');
 poly([[199.84,horizon-1],[200.16,horizon-1],[200.65,horizon+42],[199.35,horizon+42]],wash);
 if(s.chapter===1||(campaignMode?s.chapter>=4:s.chapter===3)){const shade=g.createLinearGradient(0,horizon,0,H);shade.addColorStop(0,'rgba(28,51,46,0)');shade.addColorStop(.4,s.chapter===1?'rgba(26,75,53,.13)':'rgba(24,30,65,.19)');rect(0,horizon,W,H-horizon,shade)}
}
function roadside(){
 const out=[];groundMarks(.24,(i,z)=>{if(z < -3.2 || z>.997)return;const hash=Math.abs(Math.sin(i*53.17)*937)%1,side=i%2?-1:1;
 out.push({type:'scenery',key:'marker',x:side*1.26,z,w:7,h:27});
 if(i%3===0)out.push({type:'scenery',key:'scrub',x:-side*(1.38+hash*.5),z,w:32,h:17});
 if(i%5===0)out.push({type:'scenery',key:'pole',x:side*1.66,z,w:62,h:165});
 if(Math.abs(i%11)===5)out.push({type:'scenery',key:'wreck',x:-side*1.72,z,w:97,h:50})});return out}

const heights={needle:65,sac:72,plate:124,borer:157,spore:54,choir:143,warden:165,hero:99,walker:83,runner:74,brute:105,hound:50,siren:87,boss:135,medic:64};
const frames={hero:['hero0','hero1','hero2'],walker:['walker0','walker1'],runner:['runner0','runner1'],brute:['brute0','brute1']};
const muzzleUV=[[0.702247191011236, 0.22950819672131148, 0.9550561797752809, 0.06147540983606557], [0.699438202247191, 0.22950819672131148, 0.9550561797752809, 0.06147540983606557], [0.6966292134831461, 0.23770491803278687, 0.9382022471910112, 0.07377049180327869]];
function pose(e){
 const hero=e.type==='hero',phase=hero?s.stride:(e.walk||0)+(e.base||0)*2,step=Math.sin(phase),recoil=hero?clamp(s.flash/.1,0,1):0,hit=Math.max(0,e.hit||0);
 const frame=Math.floor(((phase/(Math.PI*2)%1+1)%1)*16),img=art[frames[e.type]?e.type+'Step'+frame:e.type];
 const p=project(e.x,e.z),scale=worldScale(e.z),h=(heights[e.type]||70)*scale*(hero?1-.035*Math.sin(Math.PI*clamp(s.landing/.13,0,1)):1),w=h*(img?.naturalWidth&&img.naturalHeight?img.naturalWidth/img.naturalHeight:.68);
 const angle=hero?clamp(s.vx*.022,-.06,.06):(e.side||1)*Math.min(.075,hit*.4)+clamp((e.lateral||0)*.05,-.055,.055);
 return {cx:p[0],cy:p[1]-(hero?jumpHeight():e.type==='hound'&&e.leap>1?Math.sin(clamp((e.leap-1)/.49,0,1)*Math.PI)*24*scale:e.type==='spore'?Math.max(0,Math.sin(clamp(((e.age||0)%2.1-.46)/.64,0,1)*Math.PI))*14*scale:0),h,w,img,angle,index:0,hit,scale,step,recoil}}
function localPoint(b,u,v){let x=(u-.5)*b.w,y=(v-1)*b.h,c=Math.cos(b.angle),si=Math.sin(b.angle);return {x:b.cx+x*c-y*si,y:b.cy+x*si+y*c}}
function heroPose(){return pose({type:'hero',x:s.x,z:s.z})}
function weapon(b){
 const [pu,pv0,tu,tv0]=muzzleUV[b.index],kick=.016*b.recoil,pv=pv0+kick,tv=tv0+kick,pivot=localPoint(b,pu,pv),tip=localPoint(b,tu,tv);
 const base=Math.atan2(tip.y-pivot.y,tip.x-pivot.x),reach=Math.hypot(tip.x-pivot.x,tip.y-pivot.y);
 const far=project(s.x,.025),neutral=Math.atan2(far[1]-pivot.y,far[0]-pivot.x);
 const direction=s.flash>0?s.flashDir:neutral;
 return {pu,pv,angle:direction-base,tip:{x:pivot.x+reach*Math.cos(direction),y:pivot.y+reach*Math.sin(direction)},pivot}
}
function muzzle(){return weapon(heroPose()).tip}
function oval(e){
 const b=pose(e),p=localPoint(b,.5,e.type==='hound'?.53:.52);
 return {x:p.x,y:p.y,rx:Math.max(3,b.w*(e.type==='hound'?.39:.30)),ry:Math.max(4,b.h*.42)}
}
const glints=new WeakMap();function glint(im){if(glints.has(im))return glints.get(im);let c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;let ctx=c.getContext('2d');ctx.drawImage(im,0,0);ctx.globalCompositeOperation='source-in';ctx.fillStyle='#ffe9a7';ctx.fillRect(0,0,c.width,c.height);glints.set(im,c);return c}
const poseSheets=new Map(),poseQueue=[];
let building=false,worker=null,workerUnavailable=false;
function warpFrame(src,width,height,px,py,flow,frame){
 const cw=width+2*px,ch=height+2*py,out=new Uint8ClampedArray(cw*ch*4);
 const left=[],frac=[];
 for(let x=0;x<cw;x++){const u=x*24/(cw-1),lo=Math.min(23,Math.floor(u));left[x]=lo*2;frac[x]=u-lo}
 for(let y=0;y<ch;y++){
 const v=y*24/(ch-1),row=Math.min(23,Math.floor(v)),fy=v-row,base=frame*1250+row*50;
 for(let x=0;x<cw;x++){
   const k=base+left[x],f=frac[x],a=(1-f)*(1-fy),b=f*(1-fy),c=(1-f)*fy,d=f*fy;
   const u=x-px-.25*(a*flow[k]+b*flow[k+2]+c*flow[k+50]+d*flow[k+52]);
   const v0=y-py-.25*(a*flow[k+1]+b*flow[k+3]+c*flow[k+51]+d*flow[k+53]);
   if(u<0||v0<0||u>width-1||v0>height-1)continue;
   const ix=Math.floor(u),iy=Math.floor(v0),sx=u-ix,sy=v0-iy;
   const p=(iy*width+ix)*4,q=ix+1<width?p+4:p,r=iy+1<height?p+4*width:p,t=r+q-p;
   const w0=(1-sx)*(1-sy)*src[p+3],w1=sx*(1-sy)*src[q+3],w2=(1-sx)*sy*src[r+3],w3=sx*sy*src[t+3],alpha=w0+w1+w2+w3;
   if(alpha<1)continue;
   const dest=(y*cw+x)*4;out[dest+3]=alpha;
   for(let z=0;z<3;z++)out[dest+z]=(w0*src[p+z]+w1*src[q+z]+w2*src[r+z]+w3*src[t+z])/alpha
 }}
 return out
}
function poseWorker(){
 if(worker||workerUnavailable)return worker;
 try{
 const code=warpFrame.toString()+';onmessage=function(ev){const {src,w,h,px,py,flow}=ev.data;for(let i=0;i<16;i++){const pixels=warpFrame(src,w,h,px,py,flow,i);postMessage({i,pixels},[pixels.buffer])}}';
 const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
 try{worker=new Worker(url)}finally{URL.revokeObjectURL(url)}
 }catch(_){workerUnavailable=true}
 return worker
}
async function nextSheet(){
 if(building||!poseQueue.length)return;
 const key=poseQueue.shift(),im=art[key],p=motionPadding[key];
 if(!im.naturalWidth){poseSheets.delete(key);nextSheet();return}
 building=true;
 let flow;
 try {
   const response = await fetch(p[6]);
   if (!response.ok) throw new Error(`HTTP ${response.status}`);
   const buffer = await response.arrayBuffer();
   if (buffer.byteLength !== 16 * 25 * 25 * 2) throw new Error('Invalid motion data size');
   flow = new Int8Array(buffer);
 } catch (error) {
   console.warn(`Could not load motion data for ${key}`, error);
   building = false;
   nextSheet();
   return;
 }
 const w=p[2],h=p[3],px=p[4],py=p[5],cw=w+px*2,ch=h+py*2,source=document.createElement('canvas'),sheet=document.createElement('canvas');
 source.width=w;source.height=h;sheet.width=cw*4;sheet.height=ch*4;
 const ctx=source.getContext('2d'),dest=sheet.getContext('2d');
 ctx.imageSmoothingQuality='high';ctx.drawImage(im,0,0,w,h);
 const src=ctx.getImageData(0,0,w,h).data;
 function receive(i,pixels){
   dest.putImageData(new ImageData(pixels,cw,ch),(i%4)*cw,Math.floor(i/4)*ch);
   if(i===15){poseSheets.set(key,sheet);building=false;nextSheet()}
 }
 function fallback(i){setTimeout(()=>{receive(i,warpFrame(src,w,h,px,py,flow,i));if(i<15)fallback(i+1)},16)}
 const thread=poseWorker();
 if(!thread){fallback(0);return}
 function recover(){workerUnavailable=true;thread.terminate();worker=null;fallback(0)}
 thread.onmessage=event=>receive(event.data.i,event.data.pixels);thread.onerror=recover;
 try{thread.postMessage({src,w,h,px,py,flow})}catch(_){recover()}
}
function prepareSheet(key){
 if(!poseSheets.has(key)&&art[key].naturalWidth){
   poseSheets.set(key,null);poseQueue.push(key);nextSheet()
 }
 return poseSheets.get(key)
}

const flashTile=document.createElement('canvas');
flashTile.width=336;flashTile.height=336;
const flashContext=flashTile.getContext('2d');
function smoothUnit(t){t=clamp(t,0,1);return t*t*(3-2*t)}
function accent(e){
 const age=e.age||0;
 switch(e.type){
 case 'medic':return smoothUnit((e.z-.48)/.25)*(.70+.30*Math.sin(s.time*4));
 case 'hound':return smoothUnit((e.z-.49)/.19)*smoothUnit((.87-e.z)/.15);
 case 'needle':case 'sac':{
   if(e.volleyAt===undefined)return 0;
   const t=age-e.volleyAt;return smoothUnit(t/.21)*smoothUnit((.67-t)/.33)
 }
 case 'spore':{const t=age%2.1;return smoothUnit(t/.24)*smoothUnit((.69-t)/.25)}
 case 'siren':return e.howlAt===undefined?0:smoothUnit((age-e.howlAt)/.14)*smoothUnit((.92-age+e.howlAt)/.36);
 case 'boss':return smoothUnit((age-.67)/.41)*smoothUnit((1.53-age)/.19);
 case 'plate':{const t=age%2.85;return smoothUnit((t-1.28)/.26)*smoothUnit((2.79-t)/.33)}
 case 'choir':return (campaignMode?e.stun>0:e.open)?.25:smoothUnit((e.cycle-.05)/.33)*smoothUnit((1.94-e.cycle)/.35);
 case 'warden':return smoothUnit((e.cycle-.04)/.41)*smoothUnit((2.80-e.cycle)/.42);
 case 'borer':return smoothUnit((e.cycle-1.75)/.60)*smoothUnit(((e.trapped?5:3.58)-e.cycle)/.38);
 default:return 0
 }
}
function spriteFrames(e){
 const p=motionPadding[e.type];if(!p)return null;const sheet=prepareSheet(e.type);if(!sheet)return null;
 const idle=e.type==='medic'?s.time*2.15+e.x:elite(e)?e.age*2.9:(e.walk||0)+(e.base||0)*2;
 const a=e.drop?0:accent(e);
 return {sheet,p,step:Math.floor(((idle/(Math.PI*2)%1+1)%1)*12),action:11+Math.max(1,Math.round(a*4)),blend:smoothUnit(a/.36)}
}
function drawMotion(ctx,b,sequence){
 const {sheet,p,step,action,blend}=sequence,sw=sheet.width/4,sh=sheet.height/4;
 function paint(frame){ctx.drawImage(sheet,(frame%4)*sw,Math.floor(frame/4)*sh,sw,sh,-(.5+p[0])*b.w,-(1+p[1])*b.h,(1+2*p[0])*b.w,(1+2*p[1])*b.h)}
 if(blend<1)paint(step);
 if(blend>0){ctx.save();ctx.globalAlpha*=blend;paint(action);ctx.restore()}
}
function motionFlash(b,seq){
 // Tint only the current pose. A shared small buffer avoids allocating a second copy of every sheet.
 const f=flashContext;f.setTransform(1,0,0,1,0,0);f.clearRect(0,0,336,336);f.save();
 f.translate(168,305);const k=Math.min(270/b.h,270/b.w);f.scale(k,k);drawMotion(f,b,seq);f.restore();
 f.globalCompositeOperation='source-in';f.fillStyle='#ffe9a7';f.fillRect(0,0,336,336);f.globalCompositeOperation='source-over';
 g.drawImage(flashTile,-168/k,-305/k,336/k,336/k)
}

function sprite(e){
 const b=pose(e),im=b.img;if(!im||!im.naturalWidth)return;
 const drop=e.drop?clamp((.65-e.ttl)/.43,0,1):0;
 const surface=e.type==='hero'&&s.ride?s.altitude:0,shadowY=project(e.x,e.z,surface)[1];
 g.save();g.translate(b.cx,shadowY);const lifted=e.type==='hero'?s.altitude-surface:0;
 const shade=g.createRadialGradient(0,0,.03,0,0,1);shade.addColorStop(0,'rgba(27,26,17,.36)');shade.addColorStop(.58,'rgba(27,26,17,.22)');shade.addColorStop(1,'rgba(27,26,17,0)');
 g.save();g.translate(b.w*.12+lifted*7*b.scale,-b.scale);g.scale(b.w*(.51+lifted*.09),6*b.scale+2+lifted*3);g.fillStyle=shade;g.fillRect(-1,-1,2,2);g.restore();
 if(!e.drop&&lifted<.12){g.save();const phase=e.type==='hero'?s.stride:(e.walk||0)+(e.base||0)*2,foot=e.type==='hero'?-.29+.63*(1-Math.cos(phase))*.5:Math.cos(phase)*.07;g.translate(foot*b.w,0);g.scale(b.w*.16,2.1*b.scale);g.fillStyle=shade;g.fillRect(-1,-1,2,2);g.restore()}
 g.translate(0,b.cy-shadowY);g.rotate(b.angle+(e.drop?e.side*drop*.52:0));g.globalAlpha*=e.drop?Math.min(1,e.ttl/.18):1;if(e.drop)g.scale(1+drop*.05,1-drop*.69);
 if(e.type==='borer'&&!e.drop){const rise=clamp((e.cycle-1.95)/.64,0,1)*clamp((5.15-e.cycle)/.4,0,1);g.beginPath();g.rect(-b.w,-b.h,b.w*2,b.h+1);g.clip();g.translate(0,b.h*(1-rise)*.88)}

 if(e.type==='hound'&&e.facing===-1)g.scale(-1,1);
 const seq=spriteFrames(e);if(seq)drawMotion(g,b,seq);else g.drawImage(im,-b.w/2,-b.h,b.w,b.h);
 if(e.type==='plate'&&!e.drop){const open=plateOpen(e),x=b.w*.027,y=-b.h*.69,r=b.h*.096;
 const glow=g.createRadialGradient(x,y,0,x,y,r);glow.addColorStop(0,open?'rgba(255,235,142,.84)':'rgba(55,40,33,.66)');glow.addColorStop(.52,open?'rgba(255,151,47,.36)':'rgba(55,40,33,.32)');glow.addColorStop(1,'rgba(136,82,30,0)');rect(x-r,y-r,r*2,r*2,glow)}
 if(e.type==='hero'){
 const gun=weapon(b),arm=art['arm'+b.index],px=(gun.pu-.5)*b.w,py=(gun.pv-1)*b.h;
 if(arm.naturalWidth){g.save();g.translate(px,py);g.rotate(gun.angle);g.drawImage(arm,-b.w/2-px,-b.h-py+.016*b.recoil*b.h,b.w,b.h);g.restore()}}
 if(b.hit>.07){g.globalAlpha=Math.min(.68,b.hit*4.5);if(seq)motionFlash(b,seq);else g.drawImage(glint(im),-b.w/2,-b.h,b.w,b.h)}
 g.restore()
}

function crate(e){if(e.type==='beacon'){prop(e,'cache',33,25);if(e.type==='beacon'&&!e.taken){let [x,y]=project(e.x,e.z);pickupSymbol('beacon',x,y-24*worldScale(e.z),worldScale(e.z)*.85)}return}let [x,y]=project(e.x,e.z),k=worldScale(e.z);g.save();g.translate(x,y);g.scale(k,k);
 const battery=e.type==='battery';const color={arms:'#df9e41',med:'#d8d1ad',mystery:'#d18e40',battery:'#6ad5b4'}[e.type],w=battery?9:15;
 g.fillStyle='#15292555';g.beginPath();g.ellipse(1,0,w+3,4,0,0,7);g.fill();rect(-w-1,-23,2*w+2,23,'#202d28');rect(-w+1,-21,2*w-2,18,color);poly([[-w-1,-23],[-w+3,-29],[w+3,-29],[w,-23]],'#ffe0a2');poly([[w,-23],[w+3,-29],[w+3,-7],[w,0]],'#6d563e');
 rect(-w,-6,w*2,3,'#765d43');g.fillStyle=e.type==='med'?'#ad3c29':'#2b362e';g.font='900 17px sans-serif';g.textAlign='center';if(e.type==='med'){rect(-2,-20,4,12,'#a33925');rect(-6,-16,12,4,'#a33925')}else if(e.type==='arms'){for(const dx of [-5,1]){rect(dx,-17,3,9,'#354136');poly([[dx,-17],[dx+1.5,-21],[dx+3,-17]],'#354136')}}else if(battery){poly([[1,-21],[-5,-13],[-1,-13],[-2,-7],[5,-15],[1,-15]],'#254438')}else g.fillText('?',0,-7);g.restore()
}
function barrier(e){for(const lane of [-1,0,1]){if(lane===e.gap)continue;
 const left=lane*.68-.328,right=lane*.68+.328,z=e.z,face=(pts,col)=>poly(pts.map(([x,offset,h])=>project(x,z+offset,h)),col);
 face([[left,-.012,0],[right,-.012,0],[right+.035,.012,0],[left+.015,.012,0]],'rgba(36,33,24,.34)');
 face([[left,.007,0],[right,.007,0],[right,.004,.37],[left,.004,.37]],'#626055');
 face([[left,.007,.13],[right,.007,.13],[right,.004,.37],[left,.004,.37]],'#cfa365');
 for(let i=0;i<5;i++){let x=left+.023+i*.127;face([[x,.007,.13],[x+.053,.007,.13],[x+.095,.004,.37],[x+.043,.004,.37]],'#353a34')}
 face([[left,.004,.37],[right,.004,.37],[right,-.009,.42],[left,-.009,.42]],'#c5b899');
 const end=lane>=0?left:right;face([[end,.007,0],[end,.004,.37],[end,-.009,.42],[end,-.012,0]],'#787565')}}
function render(){
 g.setTransform(2,0,0,2,0,0);if(mode==='intro')return;
 g.save();const t=s.time;if(s.shake>0&&!reducedMotion)g.translate(Math.sin(t*75)*s.shake*7,Math.cos(t*87)*s.shake*4);
 road(t);
 if(!campaignMode)atmosphere();
 dust();surfaces();
 if(campaignMode)roadFx();
 const things=[...roadside(),...s.actors,...s.falls,{type:'hero',x:s.x,z:s.z}].sort((a,b)=>paintDepth(a)-paintDepth(b));
 for(const e of things){if(e.z<farDepth||e.hidden||e.gone&&!e.drop)continue;
 if(e.type==='scenery')prop(e,e.key,e.w,e.h);else if(e.type==='van')drawVan(e);else if(e.type==='ramp')drawRamp(e);
 else if(e.type==='node')drawNode(e);else if(e.type==='fuse'){prop(e,'fuse',24,43);const p=project(e.x,e.z,.65);g.strokeStyle='#a1f2de';g.lineWidth=2;g.beginPath();g.arc(p[0],p[1],9+2*Math.sin(s.time*4),0,7);g.stroke()}
 else if(e.type==='coil')prop(e,'coil',28,35);else if(e.type==='shock'){const [x,y]=project(e.x,e.z),k=worldScale(e.z);
 g.fillStyle='rgba(254,89,44,'+(.35+.25*Math.sin(t*18))+')';g.fillRect(x-30*k,y-5*k,60*k,10*k);g.strokeStyle='#ffcb70';g.lineWidth=2;g.beginPath();g.moveTo(x-28*k,y);g.lineTo(x-13*k,y-6*k);g.lineTo(x,y+3*k);g.lineTo(x+27*k,y-2*k);g.stroke()}
 else if(e.type==='gate')barrier(e);else if(e.type==='beacon'||lootKinds.includes(e.type)||e.type==='battery'){
   crate(e);if(e.fieldKit){const [x,y]=project(e.x,e.z,.76);pickupSymbol('med',x,y-3*Math.sin(t*5),1.25)}
 }else {sprite(e);if(e.type==='medic'){
 const b=pose(e);pickupSymbol('medic',b.cx,b.cy-b.h-8*b.scale,clamp(b.scale*.9,.50,1.3))}
 if(!e.drop&&e.pursuit&&!e.pursuit.exit){const b=pose(e);poly([[b.cx-7,b.cy-b.h-12],[b.cx+7,b.cy-b.h-12],[b.cx,b.cy-b.h-2]],'#38271f');poly([[b.cx-5,b.cy-b.h-11],[b.cx+5,b.cy-b.h-11],[b.cx,b.cy-b.h-4]],e.lured?'#7ceaff':'#ffab60')}}
 if(campaignMode&&!e.drop)tell(e);
 if(elite(e)&&!e.drop)bossMark(e);
 if(!campaignMode&&!e.drop&&(e.guard||e.marked))targetMark(e);
 }
 if(campaignMode){
   campaignPower();drawAid()
 }else{
   powerShow();drawArcade();
   if(s.fork)drawFork();
   if(s.convoy)drawSignal(s.convoy);
   if(s.elite?.type==='choir'&&!s.elite.open)drawBeat(s.elite);
 }
 for(const blast of s.blasts)drawBlast(blast);
 if(s.droneUntil>s.time||s.build?.bot)drawDrone();
 for(const ray of s.bullets){let age=clamp(1-ray.ttl/.088,0,1),p=Math.max(0,age-.45);
 let x=ray.a.x+(ray.b.x-ray.a.x)*p,y=ray.a.y+(ray.b.y-ray.a.y)*p;
 g.globalAlpha=1-age*.9;g.lineCap='round';for(const [color,width] of [[ray.blue?'#45c6e7':'#f0a548',3.3],[ray.blue?'#d2ffff':'#fff5b1',1.25]]){g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(ray.b.x,ray.b.y);g.stroke()}}
 g.globalAlpha=1;
 for(const ring of s.rings){g.globalAlpha=ring.ttl/.16;g.strokeStyle='#ffe2a1';g.lineWidth=1.6;g.beginPath();g.arc(ring.x,ring.y,1+14*(1-ring.ttl/.16),0,7);g.stroke()}
 for(const p of s.sparks){g.globalAlpha=Math.min(1,p.ttl*6);if(p.glob){g.fillStyle=p.color;g.beginPath();g.ellipse(p.x,p.y,p.r,p.r*.74,Math.atan2(p.dy,p.dx),0,Math.PI*2);g.fill();continue}
 g.strokeStyle=p.color;g.lineWidth=p.r||2;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x-p.dx*.032,p.y-p.dy*.032);g.stroke()}g.globalAlpha=1;
 if(s.flash>.05){const m=muzzle(),k=s.flash/.1;g.save();g.translate(m.x,m.y);g.rotate(s.flashDir);g.scale(k,k);poly([[0,0],[4,-4],[7,-2],[18,0],[6,2],[4,5]],'#fc9f32');poly([[0,0],[4,-2],[12,0],[5,2]],'#fff9cd');g.restore()}
 if(s.shield){const b=heroPose();g.strokeStyle='#90e9cb';g.lineWidth=1.8;g.beginPath();g.ellipse(b.cx,b.cy-b.h*.5,b.w*.54,b.h*.55,0,0,7);g.stroke()}
 if(!campaignMode)for(const f of s.labels){g.save();g.globalAlpha=Math.min(1,f.ttl*4);g.font='italic bold 20px Arial, sans-serif';g.textAlign='center';g.lineWidth=4;g.strokeStyle='#28251e';g.strokeText(f.text,f.x,f.y);g.fillStyle=f.color;g.fillText(f.text,f.x,f.y);g.restore()}
 g.restore();
 if(campaignMode)overlay();
 if(s.time-s.hurtAt<.27){let v=g.createRadialGradient(200,350,55,200,350,390);v.addColorStop(0,'rgba(200,40,20,0)');v.addColorStop(1,'rgba(219,61,23,'+Math.min(.8,(.27-s.time+s.hurtAt)*3)+')');rect(0,0,400,700,v)}
}

function drawSignal(v){
 if(!v.signal)return;
 const [x,y]=project(v.signal.x,s.z),r=roadHalf(s.z)*.205;
 g.save();g.translate(x,y);g.scale(1,.38);
 g.fillStyle='#52f8fc44';g.strokeStyle='#b8ffff';g.lineWidth=4;
 g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.fill();g.stroke();
 g.strokeStyle='#46d9ff';g.lineWidth=8;
 g.beginPath();g.arc(0,0,r+8,-Math.PI/2,Math.PI*2*v.signal.left/1.65-Math.PI/2);g.stroke();
 g.restore()
}
function drawBeat(e){
 const h=e.echo,t=clamp(h.age/(h.duration??1.68),0,1);
 const [x,y]=project(h.gap*.67,s.z+.018);
 const w=roadHalf(s.z)*.30;
 g.save();g.translate(x,y);
 const ink=e.resonant&&e.clean?'#98f8cf':'#f9df97';
 // Brackets meet on the safe lane exactly when the wave reaches the player.
 for(const side of [-1,1]){
   const edge=side*w,tip=edge*(1-t);
   g.beginPath();g.moveTo(edge,-6);g.lineTo(edge,3);g.lineTo(tip,3);
   g.lineWidth=7;g.strokeStyle='#152a27';g.stroke();
   g.lineWidth=3;g.strokeStyle=ink;g.stroke()
 }
 g.restore()
}
function drawFork(){
 const f=s.fork;
 g.save();g.textAlign='center';g.font='900 14px monospace';
 for(const side of [-1,1]){
   const active=(s.x<0?-1:1)===side,x=200+side*76;
   const title=side<0?bossNames[region(1).boss]:region(2).sign;
   const ink=active?'#ffdb85':'#b5cbbf';
   rect(x-69,165,138,33,'#142421');rect(x-68,166,136,31,ink);
   rect(x-66,168,132,27,active?'#64432b':'#233432');
   g.fillStyle=ink;g.fillText(title,x,186);
   poly([[x+side*57,181],[x+side*47,175],[x+side*47,187]],ink);
   if(active)rect(x-68,199,136*f.left/3,3,ink)
 }
 g.restore()
}
function lightning(x1,y1,x2,y2,seed,width=2){
 g.save();g.lineJoin='round';const pts=[];
 const dx=x2-x1,dy=y2-y1,length=Math.hypot(dx,dy)||1;
 const amplitude=Math.min(13,length*.19);
 for(let i=0;i<=12;i++){
   const f=i/12,zig=Math.sin(seed+i*15.3)*Math.sin(f*Math.PI)*amplitude;
   pts.push([x1+dx*f+dy/length*zig,y1+dy*f-dx/length*zig])
 }
 for(const [col,w] of [['rgba(64,211,235,.30)',width*4],['#dafaf4',width]]){g.beginPath();g.strokeStyle=col;g.lineWidth=w;pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()}g.restore()
}
function surfaces(){
 if(s.crack?.until>s.time){
   const {x,until}=s.crack;
   g.save();g.globalAlpha=(until-s.time)/.45;
   strip(x,.02,s.z,.26,'#ffb74d65');
   for(let i=0;i<15;i++){
     const [px,py]=project(x+.07*Math.sin(i*4),s.z-.055*i),r=worldScale(s.z-.055*i);
     poly([[px-r*13,py],[px+r*6,py-r*29],[px+r*12,py]],'#5a3725');
     poly([[px-r*13,py],[px+r*6,py-r*29],[px,py-r*5]],'#ffd072')
   }
   g.restore()
 }
 if(s.elite&&s.elite.type==='borer')drillScene(s.elite);
 for(const a of s.stains){const p=project(a.x,a.z),k=worldScale(a.z)*a.size;g.save();g.globalAlpha=Math.min(.75,a.ttl*1.6);g.fillStyle=a.color;
 for(let i=0;i<5;i++){g.beginPath();g.ellipse(p[0]+Math.cos(a.seed+i*2.7)*6*k,p[1]+Math.sin(a.seed+i*2.7)*3*k,(7-i*.7)*k,(3.5-i*.36)*k,0,0,7);g.fill()}g.restore()}
 for(const h of s.hazards){
 if(h.kind==='fissure'){drawFissure(h);continue}
 if(h.kind==='quill'||h.kind==='acid'){drawMissile(h);continue}
 if(h.kind==='rail'||h.kind==='rock'){specialHazard(h);continue}
 if(h.kind==='bolt'){const lo=h.x-.235,hi=h.x+.235,z=.38;poly([project(lo,z),project(hi,z),project(hi,1.03),project(lo,1.03)],h.fired?'#b8ffff68':'#ffb94b38');
 strip(lo,.38,1.03,.005,'#ffb863');strip(hi,.38,1.03,.005,'#ffb863');
 if(h.fired){const [x,y]=project(h.x,s.z);lightning(200,40,x,y,Math.floor(h.age*11),2.6)}}
 else{const z=.34+clamp(h.age/(h.duration??1.68),0,1)*(s.z-.34);
 for(const lane of [-1,0,1]){if(lane===h.gap)continue;const x=lane*.67;
 poly([project(x-.32,.45),project(x+.32,.45),project(x+.32,s.z+.03),project(x-.32,s.z+.03)],'#ef9d6130');
 for(let i=0;i<3;i++){const a=project(x-.31,z-i*.019,.08),b=project(x+.31,z-i*.019,.08);g.beginPath();g.strokeStyle=i===0?'#ffe3ad':'#d78358';g.lineWidth=2;g.moveTo(...a);g.quadraticCurveTo((a[0]+b[0])/2,a[1]-10,...b);g.stroke()}}}}
}
function bossMark(e){if(e.type==='borer'&&e.cycle<2.28)return;
 const b=pose(e),p=localPoint(b,.5,e.type==='choir'?.36:e.type==='borer'?.29:.52),open=isOpen(e);
 g.save();g.strokeStyle=open?'#ffe991':'#91e6f4';g.lineWidth=open?2.6:1.3;g.globalAlpha=open?.8:.46;
 g.beginPath();g.ellipse(p.x,p.y,(open?.095:.48)*b.w,(open?.07:.50)*b.h,0,0,2*Math.PI);g.stroke();g.restore();
 if(campaignMode)return;
 rect(b.cx-28,b.cy-b.h-6,56,4,'#202824');rect(b.cx-27,b.cy-b.h-5,54*Math.max(0,e.hp)/e.maxHp,2,open?'#ffbf68':'#8accd6')
}
function powerShow(){
 if(s.surge>0){g.save();g.globalAlpha=Math.min(.80,s.surge*1.4);
 const p=project(0,.41);lightning(60,40,p[0],p[1]-58,4.7,2.4);lightning(343,68,p[0],p[1]-58,7.3,1.7);g.restore()}
 if(s.chapter===3){
 const n=Math.min(32,Math.floor(s.local*16));g.save();
 for(let i=0;i<n;i++){const z=-1.05+i*.064;for(const sign of [-1,1]){const [x,y]=project(sign*1.05,z);
 g.fillStyle='#ffcb73';g.beginPath();g.arc(x,y,Math.max(1.1,worldScale(z)*2.8),0,7);g.fill()}}g.restore()}
}
