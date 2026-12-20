const stages=[
 ['Периметр','land',2,55,'choir'],['Сухой док','depot',5,66,'warden'],['Низина','marsh',8,69,'borer'],
 ['Красный мост','bridge',11,72,'choir'],['Мёртвый эфир','station',14,74,'warden'],['Рубеж','haven',17,72,'boss']
];
const exits={
 medic:['Лазарет','лечение','depot','#a7f3c7'],works:['Арсенал','турбо','station','#ffd277'],relay:['Радиоузел','дрон','land','#a4e7fc'],
 convoy:['Колонна','эскорт','bridge','#e8f4ce'],bog:['Болото','мина','marsh','#c8ef75']
};
const pools=[['walker','walker','runner','hound'],['runner','walker','brute','siren','hound'],['spore','runner','needle','hound','brute'],['needle','walker','hound','plate','runner'],['runner','plate','siren','sac','hound'],['hound','needle','sac','plate','brute','runner']];
const bossNames={choir:'Хор',warden:'Сторож',borer:'Бур',boss:'Вожак'};
const pick=a=>a[Math.floor(Math.random()*a.length)];
function shuffle(a){a=a.slice();for(let i=a.length-1;i;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function region(){return {sky:s.sky||'land'}}
function setSky(k){s.prevSky=s.sky||'land';s.sky=k;s.local=0}
function sector(i){
 s.stage=i;s.chapter=i;s.trip=i+1;s.at=0;s.startKm=i?stages[i-1][2]:0;s.km=s.startKm;
 s.events=[];s.fork=null;s.hunt=null;s.branch='';s.radio=null;s.elite=null;s.convoy=null;s.done=0;s.bossAt=0;s.chill=0;s.nextRush=0;
 s.adrenaline=0;s.mercy=false;s.rushUntil=0;s.nextRush=rand(4,8);s.speedGoal=.17+i*.008;s.spawn=1.45;s.box=5;s.actors=[];s.hazards=[];s.stains=[];s.aid=[];s.ride=null;s.airborne=false;s.altitude=0;s.falls=[];s.noteUntil=0;s.mod='';s.droneUntil=0;s.ghost=0;s.inv=.68;
 if(s.build.shell)s.shield=true;
 setSky(stages[i][1]);
 let end=stages[i][3],deck=shuffle(['ramp','pack','chain','rock','howl',...(i?['relay','bloom','storm']:[]),...(i>1?['armour','rush']:[])]);
 const event=(t,n)=>s.events.push([t,n]);let fork=i?rand(15,21):17;
 const first=pick(['ramp','chain','pack']);event(i?3.5:4.3,i?deck.pop():first);event(fork-7,i?deck.pop():pick(['ramp','howl','rock','pack'].filter(e=>e!==first)));event(fork,'fork');
 event(fork+4.4,'branch');let chase=end-rand(17.5,20.5);event(chase,'chase');event(chase+8,deck.pop());event(end,'elite');
 if(i)event(chase-7.5,deck.pop());
 s.events.sort((a,b)=>a[0]-b[0]);s.pauseTill=0;s.signUntil=s.time+3.4;
 if(i===0)hint('move',typeof matchMedia!=='undefined'&&matchMedia('(pointer:fine)').matches?'Стрелки для движения · Пробел для огня':'Держи палец на дороге и веди вбок',2.4);
 nextBeat=0
}
function breakRoad(){s.hazards.length=0;s.actors=s.actors.filter(a=>a.type==='van'&&a.exit);s.stains.length=0;s.radio=null;s.ride=null;s.airborne=false;s.altitude=0}
function eventCard(kind){
 const d=pick([-1,1]),add=(type,x,z=.12)=>s.actors.push({type,x,z}),stop=n=>s.pauseTill=Math.max(s.pauseTill,s.at+n);
 switch(kind){
 case 'fork':{
 breakRoad();stop(4.7);
 let roads=shuffle(Object.keys(exits).filter(k=>k!==s.lastBranch));
 if(s.stage===0)roads=shuffle(s.hp<=2?['medic','works']:pick([['medic','works'],['relay','bog'],['works','convoy']]));else if(s.stage===1)roads=shuffle(['convoy',pick(['relay','bog'])]);else if(s.hp<s.hearts&&!roads.slice(0,2).includes('medic'))roads[1]='medic';
 s.fork={roads:roads.slice(0,2),start:s.time,side:s.x>0?1:0};sfx('gate');break}
 case 'branch':{
 const k=s.branch=s.lastBranch=s.fork.roads[s.fork.side];s.fork=null;setSky(exits[k][2]);sfx('pick');s.path.push(k);
 if(k==='convoy'){beginConvoy();stop(2)}
 else if(k==='medic'){add('medic',d*.55);add('med',-d*.38,-.47);spawn('spore',-d*.7,.19)}
 else if(k==='works'){s.mod='ТУРБО';s.until=s.time+11;spawn('brute',.64);spawn('brute',-.64);spawn('brute',0,-.55)}
 else if(k==='relay'){s.droneUntil=s.time+15;s.droneShot=0;s.droneX=s.x;eventCard('relay')}
 else if(k==='bog'){s.extraMine=true;spawn('sac',d*.57,.13);spawn('needle',-d*.63)}
 break}
 case 'ramp':add('ramp',d*.66,.32);s.actors.push({type:'gate',x:0,z:.32-rampLength-.046,gap:-d});stop(1.7);break;
 case 'rock':if(!s.hazards.length)rockfall();break;
 case 'storm':if(!s.hazards.length)callStorm(s.x);break;
 case 'chain':add('coil',d*.32,.36);for(const off of [-.38,-.19,.18,.38])spawn('walker',d*.32+off,rand(.24,.36));stop(2);break;
 case 'pack':spawn('hound',d*.83,.01);spawn('hound',-d*.83,-.43);break;
 case 'rush':for(let x of [-.64,0,.64])spawn('runner',x,rand(-.44,.02));stop(2);break;
 case 'howl':spawn('siren',d*.67,.02);spawn('brute',-d*.6,.1);break;
 case 'relay':s.radio={count:0};for(let i=0;i<3;i++)add('battery',d*[-.52,0,.52][i],.31-i*.17);stop(2.4);break;
 case 'bloom':spawn('sac',d*.39,.12);spawn('spore',-d*.66,-.16);break;
 case 'armour':spawn('plate',d*.36,.04);spawn('needle',-d*.75,-.31);break;
 case 'chase':{
 if(s.convoy)finishConvoy(s.convoy);breakRoad();setSky(stages[s.stage][1]);stop(7.5);sfx('alarm');
 s.hunt={start:s.time,side:d,hit:false,phase:0,arm:s.stage===0?1.13:1.55};
 let lane=s.stage===0?d*.66:pick([-.75,-.38,.38,.75]);
 s.actors.push({type:'coil',mine:true,x:lane,z:-.05,shielded:s.stage>1});
 if(s.stage>1)spawn(s.stage>=4?'plate':'brute',lane,.15);
 if(s.stage>2)spawn('hound',-Math.sign(lane)*.78,.09);
 if(s.extraMine)s.actors.push({type:'coil',mine:true,x:-Math.sign(lane)*.64,z:-.45});
 s.extraMine=false;hint('mine','Стреляй в мину, пока Вожак сзади',2.9);break}
 case 'elite':breakRoad();spawnElite(s.order[s.stage]);break
 }
}
function detonate(e){
 if(!s.hunt||e.armed)return;e.armed=true;s.hunt.hit=true;s.scars++;gain(250);s.shake=.44;sfx('blast');s.hunt.flash=s.time+.65;s.hazards.length=0
}
function director(dt){
 s.local+=dt;s.at+=dt;pulse();
 if(s.done){s.speedGoal=s.stage===5?.29:.145;if(s.time-s.done>(s.stage===5?4.6:2)){completeStage()}return}
 if(s.elite){
 const b=s.elite;s.speedGoal=.002;
 if(s.time-s.bossAt>52&&s.time-(s.lastPulse||0)>4.8&&!s.hazards.length&&b.type!=='borer'&&!isOpen(b)){callStorm(s.x);s.lastPulse=s.time}
 if(s.time-s.bossAt>35&&s.time-s.assist>13){
 s.assist=s.time;s.mod='ТУРБО';s.until=s.time+5;
 if(b.type==='borer'&&!b.trapped){b.cycle=1.59;b.aimX=b.trapX;b.pattern=0;b.x=b.trapX}
 if(b.type==='choir')b.stun=2.1;
 }
 return}
 let total=stages[s.stage][3];s.km=s.startKm+(stages[s.stage][2]-s.startKm)*Math.min(1,s.at/total);
 while(s.events.length&&s.events[0][0]<=s.at)eventCard(s.events.shift()[1]);
 if(s.elite)return;
 if(s.fork){if(Math.abs(s.x)>.08)s.fork.side=s.x>0?1:0;s.speedGoal=.104;return}
 if(s.hunt){
 let h=s.hunt,t=s.time-h.start;
 if(t>=h.arm&&!h.beep){h.beep=true;tone(880,1100,.22,.21)}
 if(t>2.45&&!h.phase){h.phase=1;if(!h.hit){h.x=s.x;sfx('alarm')}}
 if(t>3.74&&h.phase===1){h.phase=2;if(!h.hit){s.shake=.42;sfx('blast');if(Math.abs(h.x-s.x)<.335)damage()}}
 if(t>4.6&&!h.hit&&h.phase===2){h.phase=3;spawn('hound',-h.side*.76,.16)}
 if(t>5.5)s.hunt=null
 }
 const remaining=s.events[0]?.[0]-s.at;
 const quiet=['elite','fork','chase'].includes(s.events[0]?.[1])&&remaining<4.4;
 if(quiet)s.pauseTill=Math.max(s.pauseTill,s.at+.2);
 if(s.at>s.nextRush&&s.at>s.pauseTill&&!s.convoy){
   s.nextRush=s.at+rand(7,11);
   if(s.time-s.lastDamage>8&&s.at>4&&remaining>2.8&&!quiet){
      s.rushUntil=s.time+3.4;
      let side=s.x>0?-1:1;
      spawn(pick(s.stage?['hound','runner','spore','needle']:['runner','hound']),side*.8,-.25);
      if(s.stage>1&&s.hp>=3)spawn(s.stage>3?'sac':'runner',-side*.64,-.17);
      if(s.stage>2&&s.time-s.lastDamage>18&&!s.hazards.length&&!s.actors.some(e=>e.type==='gate'))callStorm(s.x)
   }
 }
 s.speedGoal=(.17+.007*s.stage)*(s.hunt?1.26:quiet?.86:1)*(s.hard?1.07:1)
}
function spawnElite(type){
 spawn(type,0,.24);const b=s.elite=s.actors.at(-1);
 const max={choir:s.stage?42:25,warden:s.stage===1?41:55,borer:s.stage>2?48:37,boss:116}[type];
 let hp=Math.round(max*(s.hard?1.22:1));
 Object.assign(b,{hp,maxHp:hp,cycle:0,round:0,pattern:0,shieldCue:0,double:s.stage>=3,trapX:s.x>0?-.63:.63,aimX:s.x,open:false});
 s.bossAt=s.time;s.assist=s.time;s.hazards=[];sfx('alarm');s.noteUntil=0;
 if(type==='warden'){for(let x of [-.7,.7])s.actors.push({type:'fuse',hp:4,maxHp:4,x,z:.48,hit:0});hint(type,'Разбей катушки и держись в просвете',3)}
 if(type==='choir')hint(type,'Встань в разрыв волны',2.15);
 if(type==='borer')hint(type,'Наведи бур на решётку и отскочи',3);
 if(type==='boss'){b.hp-=Math.min(48,s.scars*7);b.firstHp=b.hp;hint(type,'Уйди от удара, затем бей в грудь',2.8)}
}
function defeated(e){
 s.done=s.time;s.elite=null;s.shake=.48;s.surge=1.3;s.hazards=[];sfx('blast');sfx('gate');s.noteUntil=0;
 for(let a of s.actors)if(a!==e)a.gone=true
}
