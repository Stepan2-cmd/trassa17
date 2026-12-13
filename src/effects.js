const reducedMotion=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Synthesis keeps the game offline-capable. Create audio only after a gesture.
let audio,enabled=false,noise;
function initSound(){
 const button=$('#sound');
 if(!window.AudioContext){button.hidden=true;return}
 try{enabled=localStorage.getItem('trassa17-sound')==='on'}catch{}
 function sync(){
   button.textContent=enabled?'Звук вкл.':'Звук выкл.';
   button.setAttribute('aria-pressed',String(enabled))
 }
 button.onclick=()=>{
   enabled=!enabled;sync();
   try{localStorage.setItem('trassa17-sound',enabled?'on':'off')}catch{}
   if(enabled){unlockSound();sound('graze')}
 };
 sync()
}
function unlockSound(){
 if(!enabled)return;
 try{
   if(!audio){
     audio=new window.AudioContext();
     noise=audio.createBuffer(1,Math.floor(audio.sampleRate*.06),audio.sampleRate);
     const data=noise.getChannelData(0);
     for(let i=0;i<data.length;i++)data[i]=Math.sin(i*i*1.713)
   }
   if(audio.state==='suspended')audio.resume().catch(()=>{})
 }catch{enabled=false;$('#sound').hidden=true}
}
function sound(cue){
 if(!audio||!enabled||audio.state!=='running')return;
 function playTone(hz,end,life,volume,delay=0){
   const t=audio.currentTime+delay,amp=audio.createGain();
   const source=hz?audio.createOscillator():audio.createBufferSource();
   if(hz){
     source.type='triangle';source.frequency.setValueAtTime(hz,t);
     source.frequency.exponentialRampToValueAtTime(end,t+life)
   }else source.buffer=noise;
   amp.gain.setValueAtTime(volume,t);amp.gain.exponentialRampToValueAtTime(.0001,t+life);
   source.connect(amp);amp.connect(audio.destination);source.start(t);source.stop(t+life)
 }
 switch(cue){
   case 'shot':playTone(0,0,.053,.048);playTone(electrified()?760:165,54,.11,.14);break;
   case 'hurt':playTone(180,32,.34,.23);break;
   case 'graze':playTone(630,1180,.18,.09);break;
   case 'charge':for(let i=0;i<4;i++)playTone(330*1.26**i,670*1.26**i,.22,.11,i*.065);break;
   case 'finish':playTone(0,0,.06,.22);playTone(230,33,.67,.34);
     for(const [i,hz] of [392,494,587,784].entries())playTone(hz,hz,.38,.12,.12+.079*i)
 }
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
function targetMark(e){
 const b=pose(e),x=b.cx,y=b.cy-b.h-12;
 g.save();g.translate(x,y);
 poly([[-10,-5],[0,0],[10,-5],[10,1],[0,7],[-10,1]],'#15222b');
 poly([[-9,-4],[0,1],[9,-4],[9,0],[0,5],[-9,0]],e.guard?'#ff9453':'#78ffe1');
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
