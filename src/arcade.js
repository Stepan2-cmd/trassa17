// One charge per kill, two for a close dodge. No extra button on touch screens.
const fullCharge=9;
function electrified(){return s.thunder>s.time}
function charge(n=1){
 if(electrified())return;
 s.charge=Math.min(fullCharge,s.charge+n);
 if(s.charge<fullCharge)return;
 s.charge=0;s.thunder=s.time+2.25;
 const tip=muzzle();
 particles(tip,'#73f8ff',17,110);
 tone(260,960,.26,.18)
}
function graze(){
 if(s.inv>0||s.lastGraze+.4>s.time)return;
 // Boss patterns repeat until the player attacks. Limit points for stalling.
 if(s.elite&&++s.elite.grazes>3)return;
 s.lastGraze=s.time;
 s.focusUntil=s.time+1.35;
 feedback('УКЛОНЕНИЕ  +45');
 charge(2);gain(45);
 tone(440,660,.1,.11)
}
function arcShot(hit,point){
 if(!electrified())return;
 let next,dist=Infinity;
 for(const e of s.actors){
   if(e.gone||e===hit||!enemies[e.type]||elite(e)||e.z<-.3||e.z>s.z)continue;
   const b=oval(e),d=Math.hypot(b.x-point.x,b.y-point.y);
   if(d<dist){dist=d;next=e}
 }
 if(!next)return;
 const to=oval(next);
 s.arcs.push({from:point,to,ttl:.14});
 damageTarget(next,2,to)
}
// A defeated boss lends its signature attack until the next fork.
const trophies={
 choir:'Залп веером',
 warden:'Удар с неба',
 borer:'Пролом полосы',
 boss:'Союзная гончая'
};
function trophyActive(){return s.trophy&&!s.fork}
function useTrophy(){
 if(!trophyActive()||s.time<s.trophyAt)return;
 const kind=s.trophy;
 if(kind==='choir'){
   fire(-.48);fire(.48);s.trophyAt=s.time+.42;return
 }
 const targets=s.actors.filter(e=>enemies[e.type]&&!e.gone&&e.z<s.z&&e.z>-.12);
 if(!targets.length)return;
 const nearest=targets.reduce((a,b)=>a.z>b.z?a:b);
 if(kind==='warden'){
   const to=oval(nearest);
   s.arcs.push({from:{x:to.x*.4+120,y:38},to,ttl:.21});
   damageTarget(nearest,4,to);
 }else if(kind==='borer'){
   s.crack={x:s.x,until:s.time+.45};
   for(const e of targets)if(Math.abs(s.x-e.x)<.31)damageTarget(e,5,oval(e))
 }else{
   s.ally={type:'hound',age:0,x:s.x,z:s.z-.04,target:nearest,facing:nearest.x<s.x?-1:1}
 }
 s.trophyAt=s.time+2.3
}
function tickAlly(dt){
 const a=s.ally;
 if(!a)return;
 a.age+=dt;a.z-=dt*1.35;
 a.x+=clamp(a.target.x-a.x,-dt*4,dt*4);
 for(const e of s.actors){
   if(e.gone||elite(e)||!enemies[e.type]||Math.abs(e.x-a.x)>.23||Math.abs(e.z-a.z)>.052||e.bit)continue;
   e.bit=true;damageTarget(e,4,oval(e))
 }
 if(a.z<-.2)s.ally=null
}
