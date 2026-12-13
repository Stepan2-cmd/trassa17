function eventCard(kind){
 const sign=Math.random()<.5?-1:1;if(evolvedEvent(kind,sign))return;
 if(kind==='rock'){
   rockfall();if(s.trip>=2)s.aftershock=s.time+1.58;
   if(s.chapter===0)msg(s.trip>=2?'Двойной обвал':'Обвал! Уйди из круга',1.25);
   return
 }
 if(kind==='pincer'){for(const side of [-1,1]){spawn('hound',side*.88,-.03);s.actors[s.actors.length-1].flank=true}return}
 if(kind==='convoy'){beginConvoy();return}
 if(kind==='ramp'){s.actors.push({type:'ramp',x:sign*.66,z:.32},{type:'gate',x:0,z:.32-rampLength-.046,gap:-sign});msg('Трамплин или пролом');return}
 if(kind==='ambush'){const x=sign*.34;s.actors.push({type:'coil',x,z:.38},{type:'coil',x:-x,z:.31});
 for(const offset of [-.36,-.17,.19,.39])spawn('walker',x+offset,.36+rand(-.055,.055));
 msg('Стреляй по разряднику');return}
 if(kind==='drone'){s.actors.push({type:'beacon',x:sign*.53,z:.26});spawn('brute',-sign*.33,.30);msg('Подбери маяк дрона');return}
 if(kind==='medic'){s.actors.push({type:'medic',x:sign*.81,z:.12});msg('Медик на обочине');return}
 if(kind==='relay'){s.radio={count:0};for(let i=0;i<3;i++)s.actors.push({type:'battery',x:sign*[-.47,0,.49][i],z:.31-i*.15});msg('Собери 3 батареи для брони',2.8);return}
 s.actors.push({type:'gate',x:0,z:.15,gap:Math.floor(Math.random()*3)-1});msg('Блокпост')
}
// Stage ids stay fixed. Only the detour is optional.
const roadPace=[.185,.18,.175,.19];
const openings=[
 {name:'Периметр',sky:'land',call:'Бери трамплин или ищи пролом',roster:['walker','runner','hound'],events:[[.1,'ramp'],[2.5,'pincer'],[4.4,'rock']]},
 {name:'Заражённая пойма',sky:'marsh',call:'Не наступай в слизь',roster:['spore','hound','walker'],events:[[.1,'bloom'],[2.7,'ambush'],[4.3,'pack']]},
 {name:'Железный пояс',sky:'station',call:'Дождись рывка панцирника',roster:['plate','runner','walker'],events:[[.1,'armour'],[2.8,'drone'],[4.3,'pincer']]},
 {name:'Мёртвый меридиан',sky:'bridge',call:'Гроза идёт за тобой',roster:['needle','runner','brute'],events:[[.1,'storm'],[2.2,'pack'],[4.4,'rock']]}
];
const nests=[
 {name:'Виадук',sky:'bridge',roster:['runner','hound'],boss:'boss'},
 {name:'Гнездо Хора',sky:'marsh',roster:['spore','siren'],boss:'choir'},
 {name:'Подстанция',sky:'station',roster:['brute','runner'],boss:'warden'},
 {name:'Разлом',sky:'land',roster:['hound','needle'],boss:'borer'}
];
const escorts=[
 {name:'Эвакуация',sky:'depot',roster:['walker','runner','siren']},
 {name:'Карантинный коридор',sky:'bridge',roster:['spore','runner','hound']},
 {name:'Чёрный конвой',sky:'depot',roster:['sac','hound','needle']}
];
// Right-hand detours change the fight that follows. A missed objective never blocks the road.
const detours=[
 {kind:'convoy',sign:'СКОРАЯ',events:[[.35,'convoy']]},
 {kind:'relay',sign:'БРОНЯ',name:'Радиовышка',sky:'station',roster:['hound','walker','runner'],
  events:[[.2,'relay'],[2.15,'pincer'],[4.4,'ambush']]},
 {kind:'hunt',sign:'ДРОН',name:'Чёрный ящик',sky:'marsh',roster:['spore','walker','runner'],
  events:[[.15,'hunt'],[2.1,'hunt'],[4.05,'hunt']]}
];
const crossings=[
 {name:'Грозовой фронт',sky:'bridge',call:'Подбери маяк дрона',roster:['brute','spore','runner','hound'],events:[[.2,'drone'],[2.4,'bloom'],[4.5,'storm']]},
 {name:'Инкубатор',sky:'marsh',call:'Сбей разрядник в центре стаи',roster:['sac','brute','needle'],events:[[.1,'ambush'],[2.7,'pack'],[4.4,'rock']]},
 {name:'Карьер',sky:'land',call:'Обвал! Уходи из круга',roster:['plate','needle','siren'],events:[[.1,'rock'],[2.25,'armour'],[4.1,'medic']]}
];
const bossNames={boss:'ВОЖАК',choir:'ХОР',warden:'СТОРОЖ',borer:'БУР'};
const pick=items=>items[Math.floor(Math.random()*items.length)];
// Keep the bag across restarts and page reloads. Storage may be disabled in file viewers.
let rotations={};
try{
 const saved=JSON.parse(localStorage.getItem('trassa17-routes'));
 if(saved&&typeof saved==='object')rotations=saved
}catch{}
function drawRoute(key,items){
 const previous=rotations[key],all=items.map((_,i)=>i);
 const pool=Array.isArray(previous?.remaining)?all.filter(i=>previous.remaining.includes(i)):[];
 if(!pool.length)pool.push(...all);
 const options=pool.filter(i=>i!==previous?.last),last=pick(options.length?options:pool);
 rotations[key]={last,remaining:pool.filter(i=>i!==last)};
 try{localStorage.setItem('trassa17-routes',JSON.stringify(rotations))}catch{}
 return items[last]
}
function planTrip(){
 const start=drawRoute('opening',[...openings,...crossings]);
 const boss=drawRoute('arena',nests),job=drawRoute('job',detours);
 const detour=job.kind==='convoy'?{...pick(escorts),...job}:job;
 // Vary the middle wave independently of the landmark and its signature event.
 const tempo=drawRoute('tempo',['sprint','standard','swarm']);
 const events=start.events.slice();
 events[1]=[events[1][0],pick(['pincer','pack','ambush','drone','bloom','armour']
   .filter(name=>!events.some(([,event])=>event===name)||name===events[1][1]))];
 // Keep three full seconds to steer even on a short approach.
 if(tempo==='sprint')events.pop();
 if(tempo==='swarm')events.push([6.55,'ambush']);
 const forkAt={sprint:4.7,standard:6.5,swarm:8.6}[tempo];
 s.route={order:[0,1,3],forkAt,weather:drawRoute('weather',['rain','embers','night']),stages:[
   {...start,events},{...boss,events:[[.85,boss.boss]]},detour,
   {name:'Эфир чист',sky:'haven',roster:[],events:[]}
 ]};
 s.savedVan=false;s.linked=false;s.shortcut=false;s.hits=0;s.hunt=0;s.report=''
}
function region(i){return s.route.stages[i]}
function pressure(){
 const sectors=(s.trip-1)*3+s.route.order.indexOf(s.chapter);
 return 1.12+1.23*(1-Math.exp(-sectors/13))
}
function evolvedEvent(kind,side){
 switch(kind){
 case 'pack':spawn('needle',side*.64,.02);spawn('hound',-side*.76,-.22);msg('Шипогон · сбей его до залпа');return true;
 case 'bloom':spawn('sac',side*.32,.08);spawn('spore',-side*.62,-.13);msg('Кислотник · следи за местом плевка');return true;
 case 'armour':spawn('plate',side*.40,.05);spawn('needle',-side*.78,-.31);msg('Панцирник · ядро открывается перед рывком');return true;
 default:return false
 }
}

function enterChapter(i){
 s.prevSky=region(s.chapter).sky;s.chapter=i;s.local=0;s.eventIndex=0;
 s.aftershock=0;s.reinforceAt=0;s.watchTime=0;s.radio=null;
 s.spawn=i===1||i===3?Infinity:.62;s.hazards.length=0;
 if(i===1||i===3){
   // Remove stragglers before a telegraphed boss pattern starts.
   s.actors=s.actors.filter(e=>e.type==='van'||lootKinds.includes(e.type));
   s.stains.length=0;s.slowUntil=0;
   if(i===1){s.hits=0;s.ally=null;s.crack=null}
   else{s.box=Infinity;s.surge=.45}
 }
 msg(i===3?s.report:region(i).name,1.55)
}

function director(dt){
 s.local+=dt;
 const i=s.chapter,ch=region(i);
 if(s.aftershock&&s.time>=s.aftershock){s.aftershock=0;rockfall()}
 while(s.eventIndex<ch.events.length&&ch.events[s.eventIndex][0]<=s.local){
   const kind=ch.events[s.eventIndex++][1];
   if(bossNames[kind])spawnElite(kind);
   else if(kind==='hunt'){
     spawn('runner',[-.62,.62,0][s.eventIndex-1],.05);
     const target=s.actors.at(-1);
     target.marked=true;target.intercept=target.x;
     if(s.eventIndex===1)msg('Сбей трёх с меткой, получишь дрон',2.5)
   }
   else if(kind==='storm'){callStorm(s.x);msg('Разряды бьют по отмеченным полосам')}
   else eventCard(kind);
   if(i===0&&s.eventIndex===1)msg(ch.call,1.9)
 }
 if(i===0&&s.local>=s.route.forkAt){
   s.fork={left:Math.max(0,s.route.forkAt+3-s.local)};
   if(!s.fork.left){
     s.shortcut=s.x<0;
     if(!s.shortcut)s.route.order.splice(1,0,2);
     s.fork=null
   }
 }
 if(i===0){
   if(Math.abs(s.x-s.watchX)>.34){s.watchTime=0;s.watchX=s.x}
   s.watchTime+=dt;
   if(s.watchTime>Math.max(1.35,2.65-.24*s.trip)&&!s.hazards.length&&!s.fork){
     callStorm(s.x);s.watchTime=0
   }
   if(!s.fork&&s.trip>=2&&s.local>=(s.reinforceAt||3.3)){
     s.reinforceAt=s.local+Math.max(2.8,5.6-.42*s.trip);
     spawn(pick(['plate','sac','needle']),s.x>.1?-.82:.82,-.20)
   }
   if(s.local<s.route.forkAt+3)return
 }else if(i===2){
   if(ch.kind==='convoy'){
     if(!s.vanFinished||s.time-s.vanFinished<=1.35)return
   }else if(s.local<8)return
 }else if(i===1){
   if(!s.midClear||s.time-s.midClear<1.05)return
 }else{
   if(s.local<1.65)return;
   saveBest();nextTrip();return
 }
 enterChapter(s.route.order[s.route.order.indexOf(i)+1])
}
function nextTrip(){
 s.trip++;s.midClear=0;s.vanFinished=0;s.box=2.2;
 planTrip();enterChapter(0)
}
