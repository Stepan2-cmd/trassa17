const stages=[
 ['Периметр','land',2,55,'choir'],['Сухой док','depot',5,66,'warden'],['Низина','marsh',8,69,'borer'],
 ['Красный мост','bridge',11,72,'choir'],['Мёртвый эфир','station',14,74,'warden'],['Рубеж','haven',17,72,'boss']
];
const exits={
 medic:['Лазарет','лечение','depot','#a7f3c7'],works:['Арсенал','турбо','station','#ffd277'],relay:['Радиоузел','дрон','land','#a4e7fc'],
 convoy:['Колонна','эскорт','bridge','#e8f4ce'],bog:['Болото','две мины','marsh','#c8ef75']
};
const pools=[['walker','needle','runner','hound'],['runner','needle','brute','siren','hound'],['spore','runner','needle','hound','brute'],['needle','walker','hound','plate','runner'],['runner','plate','siren','sac','hound'],['hound','needle','sac','plate','brute','runner']];
const bossNames={choir:'Хор',warden:'Сторож',borer:'Бур',boss:'Вожак'};
const pick=a=>a[Math.floor(Math.random()*a.length)];
function shuffle(a){a=a.slice();for(let i=a.length-1;i;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function region(){return {sky:s.sky||'land'}}
function setSky(k){s.prevSky=s.sky||'land';s.sky=k;s.local=0}
const forkWindow=depth=>depth===0?2.1:Math.max(1.25,1.8-depth*.1);
const roadPace=()=>.215+.035*s.pressure;
const lapLength=stages.at(-1)[2];
function postKm(depth){
 return Math.floor(depth/stages.length)*lapLength+stages[depth%stages.length][2]
}
function bossOrder(first){
 const group=['choir','warden','borer'];
 const order=first?group:shuffle(group);
 const rest=shuffle(group);
 if(order[2]===rest[0])rest.reverse();
 return [...order,...rest.slice(0,2),'boss']
}
function sector(depth){
 // Only scenery loops. Distance, encounters and difficulty use the absolute post number.
 const i=depth%stages.length;
 s.depth=depth;s.stage=i;s.chapter=i;s.trip=depth+1;s.at=0;
 s.startKm=depth?postKm(depth-1):0;s.km=s.startKm;s.goalKm=postKm(depth);
 s.pressure=Math.min(1,depth/12);
 if(!i){s.scars=0;s.order=bossOrder(depth===0)}
 s.route={weather:depth?pick(['sun','night','rain'].filter(w=>w!==s.route.weather)):'sun'};
 s.trophyAt=0;s.ally=null;s.extraMine=false;s.arcs=[];s.bullets=[];s.focusUntil=0;s.streak=0;s.lastKill=-10;s.shot=0;
 s.events=[];s.fork=null;s.hunt=null;s.branch='';s.radio=null;s.elite=null;s.convoy=null;s.done=0;s.bossAt=0;s.chill=0;
 s.adrenaline=0;s.mercy=false;s.rushUntil=0;s.nextRush=rand(4,6);s.speedGoal=roadPace();s.spawn=.8;s.box=5;s.actors=[];s.hazards=[];s.stains=[];s.aid=[];clearFlight();s.jumpReady=0;s.falls=[];s.noteUntil=0;s.mod='';s.droneUntil=0;s.inv=.68;
 if(s.build.shell||s.kit===0&&depth%2===0)s.shield=true;
 setSky(stages[i][1]);
 const end=stages[i][3];
 const deck=shuffle(['ramp','pack','chain','rock','howl',...(depth?['relay','bloom','storm']:[]),...(depth>1?['armour','rush']:[])]);
 const event=(t,n)=>s.events.push([t,n]);
 const fork=depth?rand(15,19):17,chase=end-rand(17.5,20.5);
 // The first jump is a low-risk way to learn the ramp before the fork.
 if(!depth)deck.splice(deck.indexOf('ramp'),1);
 event(depth?3.5:4.3,depth?deck.pop():'ramp');
 event(fork-7,deck.pop());
 event(fork,'fork');
 if(depth)event(chase-7.5,deck.pop());
 if(depth>=6&&chase-fork>26)event(fork+11,deck.pop());
 event(chase,'chase');
 // Past the first lap, the pack can attack through the gaps in the Choir's waves.
 // Reserve this stretch so a random gate or a storm can't block the escape lane.
 if(depth>=6 && (depth%2===0||Math.random()<.5)){
   event(chase+7.5,'ambush');
   event(chase+9.65,'echo');
   if(depth>=12)event(chase+11.8,'echo')
 }else event(chase+8,deck.pop());
 event(end,'elite');
 s.events.sort((a,b)=>a[0]-b[0]);s.pauseTill=0;s.signUntil=s.time+3.4;
 if(!depth)hint('move',typeof matchMedia!=='undefined'&&matchMedia('(pointer:fine)').matches?'Стрелки для движения · Пробел для огня':'Держи палец на дороге и веди вбок',2.4);
 nextBeat=0
}
function breakRoad(){s.bullets=[];s.focusUntil=0;s.hazards.length=0;s.actors=s.actors.filter(a=>a.type==='van'&&a.exit);s.stains.length=0;s.radio=null;clearFlight()}
function eventCard(kind){
 const d=pick([-1,1]),add=(type,x,z=.12)=>s.actors.push({type,x,z}),stop=n=>s.pauseTill=Math.max(s.pauseTill,s.at+n);
 switch(kind){
 case 'fork':{
 breakRoad();s.trophy=null;s.ally=null;
 let roads=shuffle(Object.keys(exits).filter(k=>k!==s.lastBranch));
 if(s.hp===s.hearts)roads=roads.filter(k=>k!=='medic');
 if(s.hp===1&&s.lastBranch!=='medic'&&!roads.slice(0,2).includes('medic'))roads[1]='medic';
 s.fork={roads:roads.slice(0,2),start:s.at,duration:forkWindow(s.depth),side:s.x>0?1:0};sfx('gate');break}
 case 'branch':{
 const k=s.branch=s.lastBranch=s.fork.roads[s.fork.side];s.fork=null;setSky(exits[k][2]);sfx('pick');stop(.3);
 if(k==='convoy'){beginConvoy();stop(2)}
 else if(k==='medic'){add('medic',d*.55);spawn('spore',-d*.7,.19)}
 else if(k==='works'){s.mod='ТУРБО';s.until=s.time+11;spawn('brute',.64);spawn('brute',-.64);spawn('brute',0,-.55)}
 else if(k==='relay'){s.droneUntil=s.time+15;s.droneShot=0;s.droneX=s.x;eventCard('relay')}
 else if(k==='bog'){s.extraMine=true;spawn('sac',d*.57,.13);spawn('needle',-d*.63)}
 break}
 case 'ramp':hint('jump','Забеги на трамплин или прыгни сам',2.2);add('ramp',d*.66,.32);s.actors.push({type:'gate',x:0,z:.32-rampLength-.046,gap:-d});stop(1.7);break;
 case 'rock':if(!s.hazards.length)rockfall();break;
 case 'storm':if(!s.hazards.length)callStorm(s.x);break;
 case 'chain':add('coil',d*.32,.36);for(const off of [-.38,-.19,.18,.38])spawn('walker',d*.32+off,rand(.24,.36));stop(2);break;
 case 'pack':spawn('hound',d*.83,.01);spawn('hound',-d*.83,-.43);break;
 case 'rush':for(let x of [-.64,0,.64])spawn('runner',x,rand(-.44,.02));stop(2);break;
 case 'howl':spawn('siren',d*.67,.02);spawn('brute',-d*.6,.1);break;
 case 'relay':s.radio={count:0};for(let i=0;i<3;i++)add('battery',d*[-.52,0,.52][i],.31-i*.17);stop(2.4);break;
 case 'bloom':spawn('sac',d*.39,.12);spawn('spore',-d*.66,-.16);break;
 case 'armour':spawn('plate',d*.36,.04);spawn('needle',-d*.75,-.31);break;
 case 'ambush':{
   stop(s.depth>=12?6.6:4.5);
   s.gap=d;
   s.hazards.push({kind:'echo',gap:d,age:0,fired:false});
   spawn('hound',d*.76,.05);
   break}
 case 'echo':{
   s.gap=pick([-1,0,1].filter(lane=>lane!==s.gap));
   spawn('runner',s.gap*.67,.04);
   s.hazards.push({kind:'echo',gap:s.gap,age:0,fired:false});
   break}
 case 'chase':{
   if(s.convoy)finishConvoy(s.convoy);
   breakRoad();setSky(stages[s.stage][1]);s.noteUntil=0;
   if(s.events[0]?.[1]==='ambush')s.pauseTill=s.events[0][0];
   s.hunt={strike:1,total:s.depth>=2?2:1};
   startLunge(s.hunt,false);
   break}
 case 'elite':breakRoad();spawnElite(s.order[s.stage]);break
 }
}
const lanes=[-1,0,1],laneX=lane=>lane*.67,laneRadius=.31;
const inLane=lane=>Math.abs(laneX(lane)-s.x)<=laneRadius;
const scarDamage=()=>Math.min(48,s.scars*7);
function huntPhase(h,phase,duration){
 h.phase=phase;h.start=s.time;h.duration=duration
}
function startLunge(h,retry){
 // Force a move, but allow a keyboard player to cross from the far shoulder.
 h.gap=pick(lanes.filter(l=>l!==h.gap&&!inLane(l)));
 const warning=s.depth===0?1.65:Math.max(1.16,1.44-.05*s.depth);
 huntPhase(h,retry?'retry':'dodge',retry?Math.max(1.12,warning-.14):warning);
 sfx('alarm')
}
function tickHunt(h){
 if(s.time-h.start<h.duration)return;
 if(h.phase==='hit'||h.phase==='escape'){s.hunt=null;return}
 if(h.phase==='counter'){
   for(const a of s.actors)if(a.mine)a.gone=true;
   startLunge(h,true);
   return
 }
 s.shake=.26;sfx('blast');
 if(!inLane(h.gap))damage();
 if(mode!=='play')return;
 if(h.phase==='retry'){
   huntPhase(h,'escape',.52);
   spawn('hound',s.x>0?-.76:.76,.1);
   return
 }
 if(h.strike<h.total){
   const previous=h.gap;
   h.strike++;startLunge(h,false);
   // The hound leaps from the remaining lane as the player aims for a mine.
   const flank=lanes.find(l=>l!==previous&&l!==h.gap);
   spawn('hound',laneX(flank),.05);
   return
 }
 // The mines appear off the escape lane only after the last strike.
 const options=lanes.filter(l=>l!==h.gap);
 const targets=(s.extraMine?options:[pick(options.filter(l=>!inLane(l)))]).map(laneX);
 for(const x of targets)s.actors.push({type:'coil',mine:true,x,z:.06});
 s.extraMine=false;
 // A late dodge can leave the hero still moving towards the shoulder.
 // Budget for reversing from the destination as well as the current position.
 const travel=Math.min(...targets.map(x=>Math.max(Math.abs(x-s.x),Math.abs(x-s.aim))))/steerSpeed;
 huntPhase(h,'counter',s.depth===0?1.5:Math.max(.98,travel+.62));
 tone(880,1100,.22,.21)
}
function detonate(e){
 const h=s.hunt;
 if(e.gone||h?.phase!=='counter')return;
 const before=scarDamage();
 huntPhase(h,'hit',.85);
 // Swamp mines are linked. Resolve both before the next shot.
 for(const mine of s.actors)if(mine.mine&&!mine.gone){
   s.scars++;gain(250);emp(mine)
 }
 h.damage=scarDamage()-before;
 charge(3);s.shake=.44
}
function director(dt){
 s.local+=dt;s.at+=dt;pulse();
 if(s.done){s.speedGoal=s.stage===5?.29:.145;if(s.time-s.done>(s.stage===5?4.6:2)){completeStage()}return}
 if(s.elite){s.speedGoal=.002;return}
 let total=stages[s.stage][3];s.km=s.startKm+(s.goalKm-s.startKm)*Math.min(1,s.at/total);
 while(s.events.length&&s.events[0][0]<=s.at)eventCard(s.events.shift()[1]);
 if(s.elite)return;
 if(s.fork){
   if(Math.abs(s.x)>.08)s.fork.side=s.x>0?1:0;
   s.speedGoal=roadPace();
   if(s.at-s.fork.start>=s.fork.duration)eventCard('branch');
   return
 }
 if(s.hunt){
   s.speedGoal=.25;
   tickHunt(s.hunt);
   return
 }
 const remaining=s.events[0]?.[0]-s.at;
 const quiet=['elite','fork','chase'].includes(s.events[0]?.[1])&&remaining<3;
 if(quiet)s.pauseTill=Math.max(s.pauseTill,s.at+.2);
 if(s.at>s.nextRush&&s.at>s.pauseTill&&!s.convoy){
   s.nextRush=s.at+rand(5,8)-s.pressure;
   if(s.time-s.lastDamage>6&&s.at>4&&remaining>2.4&&!quiet){
      s.rushUntil=s.time+3.4;
      let side=s.x>0?-1:1;
      spawn(pick(s.depth?['hound','runner','spore','needle']:['runner','hound']),side*.8,-.25);
      if(s.hp>=2)spawn(s.depth>3?'sac':'runner',-side*.64,-.17);
      if(s.time-s.lastDamage>9&&!s.hazards.length&&!s.actors.some(e=>e.type==='gate'||e.type==='ramp')&&!s.airborne)callStorm(s.x)
   }
 }
 s.speedGoal=roadPace()
}
function spawnElite(type){
 spawn(type,0,.24);const b=s.elite=s.actors.at(-1);
 const max={choir:s.depth?43:29,warden:s.depth===1?44:54,borer:s.depth>2?48:38,boss:125}[type];
 let hp=Math.round(max*(1+.23*s.pressure));
 Object.assign(b,{hp,maxHp:hp,grazes:0,cycle:0,round:0,pattern:0,shieldCue:0,double:s.depth>=3,trapX:s.x>0?-.63:.63,aimX:s.x,open:false});
 s.bossAt=s.time;s.hazards=[];sfx('alarm');s.noteUntil=0;
 if(type==='warden'){for(let x of [-.7,.7])s.actors.push({type:'fuse',hp:4,maxHp:4,x,z:.48,hit:0});hint(type,'Разбей катушки и держись в просвете',3)}
 if(type==='choir')hint(type,'Встань в разрыв волны',2.15);
 if(type==='borer')hint(type,'Наведи бур на решётку и отскочи',3);
 if(type==='boss'){b.hp-=scarDamage();b.firstHp=b.hp;hint(type,'Уйди от удара, затем бей в грудь',2.8)}
}
function defeated(e){
 s.trophy=e.type;s.finish={...oval(e),age:0};
 particles(s.finish,'#ffb554',42,228);particles(s.finish,'#98fff2',24,176);
 s.done=s.time;s.elite=null;s.shake=.48;s.surge=1.3;s.hazards=[];sfx('blast');sfx('gate');s.noteUntil=0;
 for(let a of s.actors)if(a!==e)a.gone=true
}
