function eventCard(kind){
 s.lastCard=kind;const sign=Math.random()<.5?-1:1;if(evolvedEvent(kind,sign))return;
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
const chapters=[
 {name:'Периметр',sky:'land',pace:.165,roster:['walker','walker','runner','hound'],events:[[4.8,'ramp'],[9.2,'rock'],[11,'ambush'],[14,'medic'],[16.1,'pincer']]},
 {name:'Споровая низина',sky:'marsh',pace:.162,roster:['spore','spore','hound','walker'],events:[[1,'spores'],[3.5,'rock'],[6,'relay'],[9.6,'pack'],[13,'choir']]},
 {name:'Эвакуация',sky:'depot',pace:.169,roster:['walker','runner','siren'],events:[[.6,'convoy']]},
 {name:'Грозовой фронт',sky:'bridge',pace:.18,roster:['brute','spore','runner','hound'],events:[[1,'drone'],[4,'bloom'],[6,'storm'],[9,'medic'],[11,'rock'],[13,'ramp']]},
 {name:'Подстанция',sky:'station',pace:.146,roster:['spore','brute'],events:[[2.2,'warden']]},
 {name:'Последний эфир',sky:'haven',pace:.17,roster:[],events:[]}
];
const laterRoads=[
 [
 {name:'Заражённая пойма',sky:'marsh',roster:['sac','needle','runner','spore'],events:[[1,'bloom'],[5,'drone'],[9,'pincer'],[13,'relay'],[16,'medic']]},
 {name:'Разлом',sky:'land',roster:['needle','spore','hound'],events:[[1,'pack'],[5,'rock'],[9,'borer']]},
 {name:'Карантинный коридор',sky:'depot',roster:['needle','runner','walker'],events:[[.6,'convoy']]},
 {name:'Инкубатор',sky:'marsh',roster:['sac','sac','brute','needle'],events:[[1,'bloom'],[5,'ambush'],[9,'medic'],[13,'pack']]},
 {name:'Гнездо Хора',sky:'station',roster:['sac','siren'],events:[[2,'choir']]}
 ],[
 {name:'Железный пояс',sky:'station',roster:['plate','needle','brute','runner'],events:[[1,'armour'],[5,'ramp'],[9,'drone'],[13,'rock'],[16,'medic']]},
 {name:'Литейная',sky:'depot',roster:['plate','needle','spore'],events:[[1,'pack'],[5,'ambush'],[9,'warden']]},
 {name:'Бронеколонна',sky:'bridge',roster:['plate','runner','hound'],events:[[.6,'convoy']]},
 {name:'Карьер',sky:'land',roster:['plate','needle','sac','siren'],events:[[1,'rock'],[5,'armour'],[9,'medic'],[13,'ramp']]},
 {name:'Глубокая шахта',sky:'station',roster:['sac','plate'],events:[[2,'borer']]}
 ],[
 {name:'Мёртвый меридиан',sky:'bridge',roster:['plate','sac','needle','runner'],events:[[1,'pack'],[4,'drone'],[8,'bloom'],[12,'armour'],[16,'medic']]},
 {name:'Радиомогильник',sky:'station',roster:['needle','plate','siren'],events:[[1,'relay'],[6,'rock'],[10,'choir']]},
 {name:'Чёрный конвой',sky:'depot',roster:['sac','plate','needle'],events:[[.6,'convoy']]},
 {name:'Пепельная дельта',sky:'marsh',roster:['sac','plate','needle','spore'],events:[[1,'bloom'],[5,'ramp'],[9,'medic'],[13,'armour']]},
 {name:'Перегруженная сеть',sky:'station',roster:['plate','brute'],events:[[2,'warden']]}
 ]
];
function region(i){
 if(s.trip===1||i===5)return chapters[i];
 if(s.trip<=4)return laterRoads[s.trip-2][i];
 // In the deep zone, entrances, nests and escort roads are selected independently.
 const depth=s.trip-5,gate=(depth+1)%3,nest=(2*depth+Math.floor(depth/3)+1)%3;
 const exit=(nest+Math.floor(depth/2)%2)%3;
 const layout=[gate,nest,(gate+1+Math.floor(depth/3))%3,(gate+2+Math.floor(depth/2))%3,exit];
 // A nest and its exit should always have different bosses.
 const final=layout[4],midBoss=laterRoads[nest][1].events.slice(-1)[0][1];
 if(i===4&&laterRoads[final][4].events.slice(-1)[0][1]===midBoss)return laterRoads[(final+1)%3][4];
 return laterRoads[layout[i]][i]
}
function pressure(){
 const sectors=(s.trip-1)*5+Math.min(4,s.chapter);
 return 1+.72*(1-Math.exp(-sectors/12))+.055*Math.log1p(sectors)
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
 s.prevSky=region(s.chapter).sky;s.chapter=i;s.local=0;s.eventIndex=0;s.aftershock=0;s.reinforceAt=0;s.wave=i+1;s.radio=null;
 s.spawn=i===5?1e6:2;s.hazards.length=0;
 if(i===5){s.actors=s.actors.filter(e=>e.type==='van');s.box=1e6;s.surge=3.5;s.shake=.23}
 msg(region(i).name,i===5?2.8:1.55)
}

function director(dt){
 s.local+=dt;
 if(s.trip>=4&&s.chapter!==2&&s.chapter<4&&!s.elite&&s.local>=(s.reinforceAt||6.6)){
   s.reinforceAt=s.local+Math.max(4.4,8-.35*(s.trip-4));
   spawn(['plate','sac','needle'][(s.trip+s.chapter+Math.floor(s.local))%3],s.x>.1?-.82:.82,-.38)
 }
 if(s.aftershock&&s.time>=s.aftershock){s.aftershock=0;rockfall()}
 if(s.trip>1&&s.chapter>0&&s.chapter<4&&!s.convoy&&!s.elite){s.nextStorm=(s.nextStorm||9)-dt;if(s.nextStorm<=0){if(!s.hazards.length)callStorm(s.x);s.nextStorm=Math.max(5.5,9-.5*s.trip)}}
 const i=s.chapter,ch=region(i);
 while(s.eventIndex<ch.events.length&&ch.events[s.eventIndex][0]<=s.local){
 const kind=ch.events[s.eventIndex++][1];
 if(['choir','warden','borer'].includes(kind))spawnElite(kind);
 else if(kind==='spores'){spawn('spore',-.36,.22);spawn('spore',.51,.06);msg('Споры лопаются. Обходи слизь',2.4)}
 else if(kind==='storm'){callStorm(.65);msg('Разряды бьют по отмеченным полосам')}
 else eventCard(kind)
 }
 if(i===0&&s.local>=18)enterChapter(1);
 else if(i===1&&s.choirDone&&s.time-s.choirDone>1.3)enterChapter(2);
 else if(i===2&&s.vanFinished&&s.time-s.vanFinished>3.6)enterChapter(3);
 else if(i===3&&s.local>=19)enterChapter(4);
 else if(i===4&&s.finalClear&&s.time-s.finalClear>1.1)enterChapter(5);
 else if(i===5&&s.local>3.7){
   saveBest();s.trip++;s.choirDone=0;s.vanFinished=0;s.finalClear=0;s.nextStorm=8;s.box=2.8;
   enterChapter(0);msg('Рубеж '+s.trip+' · '+region(0).name,2.4)
 }
}
