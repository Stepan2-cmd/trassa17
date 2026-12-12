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
 if(kind==='boss'){spawn('boss',0,.23);msg('Вожак перекрыл виадук',2.4);return}
 if(kind==='medic'){s.actors.push({type:'medic',x:sign*.81,z:.12});msg('Медик на обочине');return}
 if(kind==='relay'){s.radio={count:0};for(let i=0;i<3;i++)s.actors.push({type:'battery',x:sign*[-.47,0,.49][i],z:.31-i*.15});msg('Депо без связи. Собери 3 батареи',2.8);return}
 s.actors.push({type:'gate',x:0,z:.15,gap:Math.floor(Math.random()*3)-1});msg('Блокпост')
}
// Chapter numbers identify encounters. The fork chooses their order, independently of scenery.
const roadPace=[.185,.18,.175,.195,.16,.19];
const openings=[
 {name:'Периметр',sky:'land',call:'Бери трамплин или ищи пролом',roster:['walker','runner','hound'],events:[[.1,'ramp'],[2.5,'pincer'],[4.4,'rock']]},
 {name:'Заражённая пойма',sky:'marsh',call:'Не наступай в слизь',roster:['spore','hound','walker'],events:[[.1,'bloom'],[2.7,'ambush'],[4.3,'pack']]},
 {name:'Железный пояс',sky:'station',call:'Дождись рывка панцирника',roster:['plate','runner','walker'],events:[[.1,'armour'],[2.8,'drone'],[4.3,'pincer']]},
 {name:'Мёртвый меридиан',sky:'bridge',call:'Гроза идёт за тобой',roster:['needle','runner','brute'],events:[[.1,'storm'],[2.2,'pack'],[4.4,'rock']]}
];
const nests=[
 {name:'Гнездо Хора',sky:'marsh',roster:['spore','siren'],boss:'choir',lead:'spores'},
 {name:'Подстанция',sky:'station',roster:['brute','runner'],boss:'warden',lead:'ambush'},
 {name:'Разлом',sky:'land',roster:['hound','needle'],boss:'borer',lead:'pack'}
];
const escorts=[
 {name:'Эвакуация',sky:'depot',roster:['walker','runner','siren']},
 {name:'Карантинный коридор',sky:'bridge',roster:['spore','runner','hound']},
 {name:'Чёрный конвой',sky:'depot',roster:['sac','hound','needle']}
];
const crossings=[
 {name:'Грозовой фронт',sky:'bridge',roster:['brute','spore','runner','hound'],events:[[.3,'drone'],[2.8,'bloom'],[5,'storm'],[7.2,'ramp']]},
 {name:'Инкубатор',sky:'marsh',roster:['sac','brute','needle'],events:[[.3,'bloom'],[2.8,'relay'],[6.1,'pack'],[8,'rock']]},
 {name:'Карьер',sky:'land',roster:['plate','needle','siren'],events:[[.3,'rock'],[2.6,'armour'],[5.4,'medic'],[7.5,'ambush']]}
];
const dispatches=[
 '«Приём. Ни одна машина не вышла на связь. Я оставлю маяк включённым».',
 '«Вижу одни фары. Открывайте ворота. Остальных будем ждать до рассвета».',
 '«Обе бригады на месте. Третья машина ещё в пути. Не гасите огни».',
 '«Все три бригады дома. Патруль, ты последний. Дорога свободна».'
];
const bossNames={choir:'ХОР',warden:'СТОРОЖ',borer:'БУР'};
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
 const start=drawRoute('start',openings),mid=drawRoute('mid',nests);
 const end=pick(nests.filter(n=>n!==mid)),road=pick(crossings.filter(r=>r.sky!==end.sky));
 const van=pick(escorts),lead=pick([mid.lead,'pincer','rock']);
 s.route={order:[0,1,2,3,4,5],stages:[
   start,{...mid,events:[[.32,lead],[4.6,mid.boss]]},
   {...van,events:[[.5,'convoy']]},road,{...end,events:[[1.3,end.boss]]},
   {name:'Последний эфир',sky:'haven',roster:[],events:[]}
 ]}
}
function region(i){return s.route.stages[i]}
function pressure(){
 const sectors=(s.trip-1)*5+Math.min(4,s.route.order.indexOf(s.chapter));
 return 1.14+.92*(1-Math.exp(-sectors/12))+.055*Math.log1p(sectors)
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
 s.prevSky=region(s.chapter).sky;s.chapter=i;s.local=0;s.eventIndex=0;s.aftershock=0;s.reinforceAt=0;s.watchTime=0;s.radio=null;
 s.spawn=i===5?1e6:.62;s.hazards.length=0;
 if(i===5){s.actors=s.actors.filter(e=>e.type==='van');s.box=1e6;s.surge=3.5;s.shake=.23}
 const radio=s.trip===1?'«Первый пост на связи. Осталось два»':'«Второй на связи. Остался один пост»';
 msg(i===5&&s.trip<3?radio:region(i).name,i===5?2.6:1.55)
}

function director(dt){
 s.local+=dt;
 const i=s.chapter,ch=region(i);
 if(s.aftershock&&s.time>=s.aftershock){s.aftershock=0;rockfall()}
 while(s.eventIndex<ch.events.length&&ch.events[s.eventIndex][0]<=s.local){
   const kind=ch.events[s.eventIndex++][1];
   if(bossNames[kind])spawnElite(kind);
   else if(kind==='spores'){spawn('spore',-.36,.22);spawn('spore',.51,.06);msg('Споры лопаются. Обходи слизь',2)}
   else if(kind==='storm'){callStorm(s.x);msg('Разряды бьют по отмеченным полосам')}
   else eventCard(kind);
   if(i===0&&s.eventIndex===1)msg(ch.call,1.9)
 }
 if(i===0&&s.local>=6.5){
   s.fork??={};s.fork.left=Math.max(0,9.5-s.local);
   if(s.fork.left===0){
     if(s.x>=0){
       s.route.order.splice(1,2,2,1);
       // Rescue first: keep the medics' bonus active for the opening of the fight.
       region(1).events=[[2.25,region(1).boss]]
     }
     s.fork=null
   }
 }
 // The signal homes in on anyone holding one lane. Don't stack it with a scripted attack.
 if(i===0||i===3){
   if(Math.abs(s.x-s.watchX)>.34){s.watchTime=0;s.watchX=s.x}
   s.watchTime+=dt;
   if(s.watchTime>Math.max(1.35,2.65-.24*s.trip)&&!s.hazards.length&&!s.fork){
     callStorm(s.x);s.watchTime=0
   }
   if(s.trip>=2&&s.local>=(s.reinforceAt||3.3)){
     s.reinforceAt=s.local+Math.max(2.8,5.6-.42*s.trip);
     spawn(pick(['plate','sac','needle']),s.x>.1?-.82:.82,-.20)
   }
 }
 switch(i){
   case 0: if(s.local<9.5)return;break;
   case 1: if(!s.midClear||s.time-s.midClear<=1.15)return;break;
   case 2: if(!s.vanFinished||s.time-s.vanFinished<=1.65)return;break;
   case 3: if(s.local<11.5)return;break;
   case 4: if(!s.finalClear||s.time-s.finalClear<=1.1)return;break;
   case 5: if(s.local<=2.65)return;break
 }
 if(i!==5){enterChapter(s.route.order[s.route.order.indexOf(i)+1]);return}
 saveBest();
 if(s.trip===3){clearInput();mode='complete';panel();return}
 nextTrip()
}
function nextTrip(){
 s.trip++;s.midClear=0;s.vanFinished=0;s.finalClear=0;s.box=2.2;
 planTrip();enterChapter(0);msg('Рубеж '+s.trip+' · '+region(0).name,2.2)
}
