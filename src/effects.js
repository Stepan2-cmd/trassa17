const reducedMotion=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
let ac,master,noise,nextBeat=0;
function wake(){
 if(!profile.audio)return;
 try{
 if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=.29;master.connect(ac.destination);noise=ac.createBuffer(1,ac.sampleRate*.6,ac.sampleRate);let v=noise.getChannelData(0);for(let n=0;n<v.length;n++)v[n]=Math.random()*2-1}
 if(ac.state==='suspended')ac.resume().catch(()=>{});master.gain.value=.29
 }catch{ac=null}
}
function tone(hz,end,len,vol,kind='sine',delay=0){
 if(!ac||!profile.audio||ac.state!=='running')return;
 const t=ac.currentTime+delay,a=ac.createGain();let v;
 if(kind==='noise'){v=ac.createBufferSource();v.buffer=noise;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(hz,t);f.frequency.exponentialRampToValueAtTime(end,t+len);v.connect(f);f.connect(a)}
 else{v=ac.createOscillator();v.type=kind;v.frequency.setValueAtTime(hz,t);v.frequency.exponentialRampToValueAtTime(end,t+len);v.connect(a)}
 a.gain.setValueAtTime(.0001,t);a.gain.linearRampToValueAtTime(vol,t+.006);a.gain.exponentialRampToValueAtTime(.0001,t+len);a.connect(master);v.start(t);v.stop(t+len+.01)
}
function sfx(id){
 if(!ac||!profile.audio)return;
 if(id==='engine'){tone(56,123,.56,.15,'sawtooth');tone(350,840,.54,.35,'noise');tone(85,52,.78,.27,'triangle',.24)}
 if(id==='dent'){tone(314,51,.29,.26,'square');tone(3300,132,.34,.26,'noise')}
 if(id==='static'){tone(490,2950,.56,.14,'noise');tone(160,1050,.91,.063,'triangle')}
 if(id==='thunder'){tone(5700,270,.27,.68,'noise');tone(145,26,.68,.53);tone(730,65,.58,.48,'noise',.085);tone(130,40,.43,.27,'noise',.39)}
 if(id==='spit')tone(1650,285,.27,.23,'noise');
 if(id==='lift'){tone(430,1900,.24,.21,'noise');tone(110,225,.12,.14)}
 if(id==='land'){tone(130,43,.23,.33);tone(820,120,.19,.28,'noise')}
 if(id==='parry'){tone(720,1830,.18,.23,'triangle');tone(2000,530,.135,.28,'noise')}
 if(id==='lunge'){tone(480,53,.38,.28,'sawtooth');tone(2900,390,.26,.29,'noise')}
 if(id==='shot'){tone(2700,230,.087,.23,'noise');tone(160,47,.076,.18)}
 if(id==='kill')tone(450,90,.105,.15,'triangle');
 if(id==='heal'||id==='pick'){tone(440,440,.17,.22);tone(660,660,.29,.19,'sine',.075)}
 if(id==='hit'){tone(178,32,.39,.56,'sawtooth');tone(1400,65,.4,.6,'noise')}
 if(id==='blast'){tone(155,24,.66,.65);tone(1800,90,.56,.63,'noise')}
 if(id==='alarm'){tone(105,62,1.1,.38,'sawtooth');tone(97,48,1.33,.33,'triangle');tone(780,120,.58,.41,'noise')}
 if(id==='win'||id==='gate'||id==='over')(id==='over'?[294,220,147]:id==='gate'?[220,330,440]:[196,294,392,494,587,784]).forEach((n,i)=>tone(n,n,.8,.27,'triangle',i*.135))
}
function pulse(){
 if(s.time<nextBeat||s.done)return;let tense=s.elite||s.hunt;nextBeat=s.time+(tense?.43:.77);if(!profile.music)return;
 let bass=[55,55,82.4,55,49,49,73.4,65.4,43.65,65.4,87.3,65.4,49,73.4,98,73.4][s.beat++%16];
 tone(bass,bass,.57,.21,'triangle');tone(104,38,.22,.21);if(s.beat%4===0)tone(bass*4,bass*4,.85,.075);if(tense)tone(1600,200,.14,.08,'noise',.2)
}
function drawAid(){
 for(const p of s.aid){
   const t=clamp(p.age/.42,0,1),from=project(p.x,p.z,1.3),to=project(s.x,s.z,1.05);
   const x=from[0]+(to[0]-from[0])*t,y=from[1]+(to[1]-from[1])*t-Math.sin(t*Math.PI)*42;
   g.save();g.strokeStyle='#a1f5bd';g.lineWidth=1.5;g.setLineDash([3,5]);g.beginPath();g.moveTo(...from);g.lineTo(x,y);g.stroke();g.restore();
   g.save();g.translate(x,y);g.rotate(-.16+.32*t);rect(-9,-7,18,14,'#193d34');rect(-7,-5,14,10,p.boost?'#ffc475':'#b0ffd1');rect(-1.3,-4,2.6,8,'#285449');rect(-4,-1.3,8,2.6,'#285449');g.restore()
 }
}
function dust(){
 if(s.trip<2||s.chapter===5)return;
 const green=region(s.chapter).sky==='marsh',phase=s.time*(green?9:19);
 g.save();g.fillStyle=green?'#d9ed9b':'#f0c183';
 for(let i=0;i<22;i++){
   const x=(i*127+phase*(.5+(i%5)*.21))%414-7;
   const y=95+((i*71+phase*(green?.26:.48))%176)+Math.sin(i+phase*.025)*6;
   g.globalAlpha=.16+.18*(1+Math.sin(i*4+phase*.021));g.fillRect(x,y,green?1.8:3.2,1.3)
 }g.restore()
}
function ovalLine(x,y,r,h,c,w=2,fill=null){
 g.save();g.beginPath();g.ellipse(x,y,r,h,0,0,Math.PI*2);if(fill){g.fillStyle=fill;g.fill()}g.strokeStyle=c;g.lineWidth=w;g.stroke();g.restore()
}
function drawCaption(str,x,y,size,color='#ffebba',align='center'){
 g.save();g.font='900 '+size+'px system-ui, sans-serif';g.textAlign=align;g.fillStyle=color;g.fillText(str,x,y);g.restore()
}
function tell(e){
 if(!enemies[e.type]||e.gone)return;
 let b=pose(e),x=b.cx,y=b.cy-b.h*.66;
 if(e.pack&&e.z<s.z){
   const w=clamp(b.w*.68,19,36),left=x-w/2,top=b.cy-b.h-7;
   rect(left-1,top-1,w+2,5,'#261e19');
   rect(left,top,w*e.hp/e.maxHp,3,e.hit>0?'#fff5cd':'#ff8454');
   for(let i=1;i<e.maxHp;i++)rect(left+i*w/e.maxHp-.4,top,.8,3,'#261e19')
 }
 if(e.type==='siren'&&e.called&&!e.sung){
 for(let i=0;i<3;i++){let p=((e.age-e.howlAt)*2+i/3)%1;ovalLine(x,y,6+22*p,4+10*p,'rgba(255,201,87,'+(1-p)+')',2)}
 }
 if(e.type==='plate'&&!plateOpen(e)){ovalLine(x,y+3,b.w*.46,b.h*.26,'#84eafa',1.8,'#43dad837')}
 if(e.type==='boss'){
   let p=localPoint(b,.5,.52);
   if(e.open){ovalLine(p.x,p.y,12+2*Math.sin(s.time*16),11,'#ffe97b',2,'#ffd3538c')}
   else if(e.round%3===0&&e.cycle<.88){const [tx,ty]=project(e.target,s.z);ovalLine(tx,ty,39,11,'#ffb068',2,'#ea631337')}
 }
}
function roadFx(){
 for(const e of s.actors){
 if(e.type==='van')drawTracks(e);
 drawAttackCue(e);
 if(e.type==='gate'&&!e.passed){let [x,y]=project(e.gap*.68,e.z);poly([[x-10,y+6],[x,y-4],[x+10,y+6],[x,y+1]],'#9bf8c3')}
 if(e.mine&&!e.gone){
   const {x,y}=hurtbox(e),r=17+2*Math.sin(s.time*8);
   strip(e.x,e.z,s.z+.05,.14,'#ffc84439');
   ovalLine(x,y,r,r,'#352716',5);ovalLine(x,y,r,r,'#ffde82',2.5);
   for(const side of [-1,1])rect(x+side*(r+5)-3,y-1.5,6,3,'#ffde82')
 }
 }
 const h=s.hunt;
 if(h&&(h.phase==='dodge'||h.phase==='retry')){
   // The mirror gives the first warning. Only show the impact on the road
   // during the last part of the charge.
   const left=h.duration-(s.time-h.start);
   if(left<.48){
     const x=laneX(h.gap),lo=x-laneRadius,hi=x+laneRadius;
     strip(x,.32,.96,laneRadius,'#72ffc32e');
     for(const [a,b] of [[-1.04,lo],[hi,1.04]]){
       strip((a+b)/2,.32,.96,(b-a)/2,'#ee402c68');
       strip((a+b)/2,s.z+left*.30,s.z+left*.30+.008,(b-a)/2,'#ffaf72')
     }
     for(const edge of [lo,hi])strip(edge,.32,.96,.01,'#acffdb')
   }
 }
 if(s.fork){
 let j=s.fork.side;
 for(let i=0;i<2;i++){
 let x=i?.53:-.53;strip(x,-.1,.95,.448,j===i?'#9df4b632':'#161f212d');
 for(let n=0;n<4;n++){let z=.20+(n*.16+s.distance%.16),p=project(x,z),k=roadHalf(z)*.18;
 poly([[p[0]-k,p[1]+.45*k],[p[0],p[1]-.3*k],[p[0]+k,p[1]+.45*k],[p[0],p[1]+.13*k]],i===j?'#fff5b4':'#fff3cc7a')}
 }}
}
function plate(x,y,w,h,body,edge){
 g.save();g.beginPath();g.moveTo(x+5,y);g.lineTo(x+w-5,y);g.lineTo(x+w,y+5);g.lineTo(x+w,y+h-5);g.lineTo(x+w-5,y+h);g.lineTo(x+5,y+h);g.lineTo(x,y+h-5);g.lineTo(x,y+5);g.closePath();g.fillStyle=body;g.fill();g.strokeStyle=edge;g.lineWidth=1.6;g.stroke();g.restore()
}
function mirror(){
 const h=s.hunt,p=clamp((s.time-h.start)/h.duration,0,1);
 const dodge=h.phase==='dodge'||h.phase==='retry',hit=h.phase==='hit';
 const color=dodge?'#91ffd1':hit?'#a1f5bd':'#ffce68';
 g.save();g.translate(200,114);
 if(hit||h.phase==='escape')g.globalAlpha=Math.min(1,(1-p)*4);
 plate(-96,-38,192,103,'#101e20','#c5b790');
 g.save();g.beginPath();g.rect(-91,-33,182,65);g.clip();
 const sky=art[s.sky];if(sky?.naturalWidth)g.drawImage(sky,-91,-35,182,91);
 rect(-91,-33,182,65,'#31171399');
 const k=dodge ? .65+.72*p : hit ? 1.3-p : 1.26;
 const dx=reducedMotion?0:Math.sin(s.time*11)*3;
 if(art.boss.naturalWidth)g.drawImage(art.boss,dx-48*k,-33,96*k,102*k);
 if(hit)rect(-91,-33,182,65,'rgba(255,199,80,'+Math.max(0,.92-2*p)+')');
 g.restore();
 let caption;
 if(dodge){
   for(const lane of lanes){
     const x=lane*61,safe=lane===h.gap;
     rect(x-30,-33,60,65,safe?'#46ffc531':'#9e191453');
     if(safe){
       rect(x-30,-33,60,3,color);
       for(const edge of [-30,27])rect(x+edge,-33,3,65,color);
       poly([[x-12,21],[x,10],[x+12,21],[x+12,27],[x,17],[x-12,27]],color)
     }else label('×',x,19,23,'#ff976f')
   }
   const pos=s.x*90;
   rect(pos-4,28,8,4,inLane(h.gap)?'#ffffff':'#ffaf72');
   const lane=['ВЛЕВО','В ЦЕНТР','ВПРАВО'][h.gap+1];
   if(h.phase==='retry')caption='ЕЩЁ УДАР  ·  '+lane;
   else caption=h.total>1?lane+'   '+h.strike+'/'+h.total:'УХОДИ '+lane
 }else if(hit)caption=h.damage?'ВОЖАК  −'+h.damage+' ОЗ':'ВОЖАК ОТСТАЛ';
 else caption=h.phase==='counter'?'СТРЕЛЯЙ В МИНУ':'ГОНЧАЯ ВПЕРЕДИ';
 label(caption,0,46,15,color,'center',174);
 if(dodge||h.phase==='counter'){
   rect(-87,57,174,4,'#4e4b40');rect(-87,57,174*(1-p),4,color)
 }else if(hit){
   for(let i=0;i<7;i++)rect(-86+25*i,57,22,4,i<s.scars?color:'#4e4b40')
 }
 g.restore()
}
function overlay(){
 if(s.stage===5&&s.done)finishLights();
 if(s.green>s.time)rect(0,0,400,700,'rgba(131,252,159,'+((s.green-s.time)*.31)+')');
 if(s.slowUntil>s.time){const p=project(s.x,s.z);ovalLine(p[0],p[1],28,6,'#bbec4c',2,'#aad2415c')}
 if(s.fork){
 let k=s.fork;for(let i=0;i<2;i++){
 let a=exits[k.roads[i]],sel=k.side===i,x=16+i*191;
 rect(x+82,208,10,48,'#292e28');plate(x,145,176,68,sel?'#224738':'#172724ed',sel?'#ffde8c':'#969478');
 drawCaption((i?'':'‹  ')+a[0]+(i?'  ›':''),x+88,174,19,sel?'#fff0c1':'#c2caba');drawCaption(a[1],x+88,197,14,a[3]);
 if(sel)rect(x+5,206,166*clamp(1-(s.at-k.start)/k.duration,0,1),4,'#ffcc68')
 }
 }else if(s.hunt)mirror();
 else if(s.elite){
 let e=s.elite;plate(103,77,194,30,'#10231fe6','#726751');drawCaption(bossNames[e.type].toUpperCase(),200,92,11);
 rect(111,97,178,4,'#5b483e');rect(111,97,178*e.hp/e.maxHp,4,isOpen(e)?'#ffcd68':'#8bdadf');
 if(e.type==='boss'&&e.hp===e.firstHp&&s.scars)rect(111+178*e.hp/e.maxHp,97,178*(1-e.hp/e.maxHp),4,'#c95338')
 }else if(s.time<s.signUntil&&s.at>0){
 let f=s.time-s.signUntil+3.4;g.save();g.globalAlpha=clamp((3.4-f)*2,0,1);g.translate(13-f*2,154+f*10);
 rect(44,34,5,45,'#463828');plate(0,0,98,37,'#244437','#ffda91');drawCaption(stages[s.stage][0],49,15,11);drawCaption(s.startKm+' км',49,29,10,'#ffc873');g.restore()
 }
 let x=22;
 function badge(kind,left,c){
 g.save();g.translate(x+7,85);ovalLine(0,0,11,11,'#2a342c',2,'#162623d9');g.beginPath();g.strokeStyle=c;g.lineWidth=2;g.arc(0,0,11,-Math.PI/2,Math.PI*(2*clamp(left,0,1)-.5));g.stroke();g.scale(.52,.52);g.translate(-12,-12);g.lineWidth=3;g.stroke(new Path2D(icons[kind]));g.restore();x+=28
 }
 if(s.mod)badge(s.mod==='ТУРБО'?'fast':'ammo',(s.until-s.time)/(s.build.cells?13:8),'#ffd270');
 if(s.droneUntil>s.time||s.build.bot)badge('drone',s.build.bot?1:(s.droneUntil-s.time)/15,'#96edff');
 if(s.adrenaline>s.time)badge('bolt',(s.adrenaline-s.time)/6,'#9bffb4');
 if(!s.radio&&(s.charge||electrified())){
   const level=electrified()?(s.thunder-s.time)/2.25:s.charge/fullCharge;
   for(let i=0;i<fullCharge;i++)rect(319+i*7,81,5,7,i<level*fullCharge?'#93fbff':'#18312f')
 }
 if(s.radio)for(let i=0;i<3;i++){rect(340+14*i,78,10,15,'#152c27');rect(342+14*i,80,6,11,i<s.radio.count?'#81ffcc':'#728778')}
}
function drawSurge(){if(s.surge>0){g.save();g.globalAlpha=Math.min(.48,s.surge*.9);lightning(0,33,200,215,4.7,1.5);lightning(400,33,200,215,7.3,1.5);g.restore()}}
function finishLights(){
 let t=s.time-s.done;
 g.save();g.globalCompositeOperation='lighter';
 for(let i=0;i<28;i++){
 let z=-1.42+.088*i,k=worldScale(z);let alpha=clamp((t-.05*i)*4,0,1);
 for(let side of [-1,1]){
 let [x,y]=project(side*1.04,z);let r=14*k;g.globalAlpha=alpha;
 const grad=g.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,'#ffeda1');grad.addColorStop(.24,'#ed923f82');grad.addColorStop(1,'#fb802800');rect(x-r,y-r,r*2,r*2,grad)
 }}
 for(let i=0;i<5;i++){let p=clamp((t-1.2-i*.47)/1.5,0,1);
 if(p===0||p===1)continue;g.globalAlpha=(1-p)*.67;ovalLine(200,114,11+128*p,10+86*p,'#9bffe3',2)}
 g.restore()
}

function glow(x,y,r,color){
 const light=g.createRadialGradient(x,y,0,x,y,r);
 light.addColorStop(0,color);light.addColorStop(1,'rgba(0,0,0,0)');
 rect(x-r,y-r,r*2,r*2,light)
}
function atmosphere(){
 const weather=s.route.weather,night=weather==='night',rain=weather==='rain';
 g.save();
 const tint=g.createLinearGradient(0,0,0,H);
 tint.addColorStop(0,night?'#091939ee':rain?'#193142bf':'#8c33114a');
 tint.addColorStop(.26,night?'#17324abf':rain?'#21475565':'#f8a43225');
 tint.addColorStop(1,night?'#0c15307a':rain?'#061b3145':'#69271112');
 rect(0,0,W,H,tint);
 g.globalCompositeOperation='lighter';
 if(night){
   glow(220,102,110,'#82edff42');
   for(let i=1;i<=53;i++)rect(i*71%400,i*47%114,1.3,1.3,'#bbfaff88');
   for(const side of [-1,1]){
     strip(side*.97,.08,1.04,.008,'#58ddfc6a');
     groundMarks(.22,(_,z)=>{
       if(z<-.65||z>1.02)return;
       const [x,y]=project(side*.97,z),r=worldScale(z);
       glow(x,y,13*r,'#59eeffbd');rect(x-2*r,y-r,4*r,2*r,'#b3fffd')
     })
   }
 }else if(!rain)glow(104,136,137,'#ff934578');
 if(!reducedMotion&&!night){
   g.lineWidth=.85;g.strokeStyle=rain?'#b8e3ff56':'#ffb8539a';g.beginPath();
   for(let i=0;i<(rain?95:38);i++){
     const v=.65+(i%7)*.105,t=s.time*v;
     const x=(i*127+(rain?83:29)*t)%428-14;
     const y=rain?(i*73+540*t)%735-25:640-(i*51+84*t)%545;
     g.moveTo(x,y);g.lineTo(x+(rain?3:1.9)*v,y+(rain?17:-3.2)*v)
   }
   g.stroke()
 }
 g.restore()
}
function drawArcade(){
 if(s.ally){
   g.save();g.globalCompositeOperation='lighter';g.globalAlpha=.78;
   const p=project(s.ally.x,s.ally.z);
   glow(p[0],p[1]-12,40,'#20afffc0');
   sprite(s.ally);g.restore()
 }
 if(electrified()){
   const tip=muzzle();
   g.save();g.globalCompositeOperation='lighter';
   glow(tip.x,tip.y,32,'#59e8ffb0');
   const p=project(s.x,s.z);
   g.strokeStyle='#7efaff';g.lineWidth=1.5;g.beginPath();
   g.ellipse(p[0],p[1],32+3*Math.sin(s.time*8),8,0,0,7);g.stroke();
   g.restore()
 }
 for(const a of s.arcs)lightning(a.from.x,a.from.y,a.to.x,a.to.y,Math.floor(s.time*24),2);
 if(!s.finish)return;
 const {x,y,age}=s.finish,t=age/.86;
 g.save();g.globalAlpha=(1-t)**2;g.globalCompositeOperation='lighter';
 glow(x,y,135,'#ffcc6dba');
 if(!reducedMotion){
   for(let i=0;i<26;i++){
     const a=i*2.4,r=(1-(1-t)**3)*(90+80*Math.sin(i*37)**2);
     const dx=Math.cos(a),dy=Math.sin(a);
     g.strokeStyle=i%2?'#ffb841':'#79e5ff';g.lineWidth=i%3+1;
     g.beginPath();g.moveTo(x+dx*r*.65,y+dy*r*.65);g.lineTo(x+dx*r,y+dy*r);g.stroke()
   }
   g.strokeStyle='#fff2ca';g.lineWidth=5*(1-t);
   g.beginPath();g.arc(x,y,12+180*t,0,7);g.stroke()
 }
 g.restore()
}
