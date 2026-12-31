const storeKey='trassa17.fm3';
function getSave(k){try{return JSON.parse(localStorage.getItem(k))||{}}catch{return {}}}
let profile={hints:{},max:0,wins:0,kit:0,audio:true,music:true,record:0,saved:0,...getSave(storeKey)};
function persist(){try{localStorage.setItem(storeKey,JSON.stringify(profile))}catch{}}
function hint(k,txt,len=2.3){
 if(profile.hints[k]||s.time<s.noteUntil)return;
 s.note=txt;s.noteUntil=s.time+len;profile.hints[k]=1;persist()
}
function hud(){
 const jump=$('#jump'),ready=clamp(1-(s.jumpReady-s.time)/jumpDelay,0,1);
 jump.hidden=mode!=='play'||!!s.fork||!!s.done;
 jump.style.setProperty?.('--ready',Math.round(100*ready));
 jump.setAttribute('aria-disabled',String(ready<1||s.airborne||!!s.ride));
 const val=String(s.score),score=$('#score');if(score.dataset.n!==val){score.dataset.n=val;score.textContent=val.replace(/\B(?=(\d{3})+(?!\d))/g,' ')}
 const km=(Math.floor(s.km*10)/10).toFixed(1).replace('.',',')+' / '+s.goalKm+' км';
 if($('#metres').textContent!==km)$('#metres').textContent=km;
 $('#track i').style.width=((s.km-s.startKm)/(s.goalKm-s.startKm)*100).toFixed(2)+'%';
 const hp=$('#life'),key=s.hp+'-'+s.shield+'-'+s.hearts;if(hp.dataset.state!==key){hp.dataset.state=key;hp.innerHTML=Array.from({length:s.hearts},(_,n)=>'<span class="'+(n<s.hp?'full':'empty')+'">'+(n<s.hp?'♥':'♡')+'</span>').join('')+(s.shield?'<em>◆</em>':'');hp.setAttribute('aria-label','Здоровье '+s.hp+' из '+s.hearts)}
 const txt=s.time<s.noteUntil?s.note:'';if($('.notice').textContent!==txt)$('.notice').textContent=txt;$('.notice').style.top=s.hunt?'22%':s.elite?'16.1%':'14%'
}

const icons={
 bolt:'M15 1 4 14h7l-2 9 11-13h-7z',
 cross:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
 aim:'M2 12h6m8 0h6M12 2v6m0 8v6M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0',
 bomb:'M11 7a7 7 0 1 0 1 0l1-3 3 2 2-3m2 3 2-1m-4-3 1-2',
 drone:'M1 4h8m6 0h8M5 4v5l5 4h4l5-4V4M7 10h10l-2 6H9zM8 16l-3 4m11-4 3 4',
 shield:'M12 2 3 6l2 10 7 6 7-6 2-10zM8 12l3 3 5-6',
 fast:'m3 5 7 7-7 7m10-14 7 7-7 7',
 fan:'M12 21V3m-2 15L2 6m12 12 8-12',
 ammo:'M4 20V8l3-5 3 5v12zM14 20V8l3-5 3 5v12zM4 16h6m4 0h6'
};

const perks={
 pierce:['Сквозной выстрел','Пуля пробивает цель и ранит|следующего врага.','aim'],
 crit:['Тяжёлый патрон','Каждая четвёртая очередь|наносит двойной урон.','ammo'],
 turbo:['Газоотвод','Пауза между выстрелами|короче на 18%.','fast'],
 splash:['Осколки','Враг, убитый пулей, наносит|соседям 2 ед. урона.','bomb'],
 chain:['Дуга','Каждая шестая очередь|бьёт током ещё две цели.','bolt'],
 spark:['Картечь','Каждая третья очередь|летит веером.','fan'],
 bot:['Спутник','Дрон автоматически|стреляет по ближней цели.','drone'],
 boots:['Сапоги','Слизь тормозит всего на 0,3 с.|После удара защита дольше.','fast'],
 heart:['Травмпакет','+1 к запасу здоровья.|Сразу лечит на 2 сердца.','cross'],
 shell:['Кевлар','На каждом привале получаешь|щит на один удар.','shield'],
 cells:['Конденсатор','Бонусы оружия длятся 13 с.|Сразу включает турбо.','bolt'],
 focus:['Прицел','Вблизи босса каждая вторая|очередь наносит +1 урона.','aim'],
 repair:['Перевязка','+1 сердце сейчас.|Все усиления останутся.','cross'],
 supply:['Форсаж','Турбо на первые 15 секунд.|Все усиления останутся.','fast']
};
const kits=[
 ['Патруль','Щит на старте и|каждые два поста','','shield'],
 ['Подрывник','Убитые пулей враги|ранят соседей','splash','bomb'],
 ['Механик','Дрон стреляет|по ближней цели','bot','drone'],
 ['Стрелок','Каждая 4-я очередь|бьёт вдвое сильнее','crit','ammo']
];
const capacity=4;
const instant=key=>key==='supply'||key==='repair';
profile.record=Math.max(profile.record,Number(getSave('trassa17-best'))||0);
if(!kits[profile.kit])profile.kit=0;
function structuredCopy(v){return JSON.parse(JSON.stringify(v))}
function clearInput(){if(pointer!==null&&canvas.hasPointerCapture(pointer))canvas.releasePointerCapture(pointer);pointer=null;keys.clear();s.aimZ=s.z;s.aim=s.x;s.vx=s.lean=s.jumpBuffer=0}
const kmText=()=>(Math.floor(s.km*10)/10).toFixed(1).replace('.',',')+' км';
function saveBest(){
 profile.record=Math.max(profile.record,s.score);profile.max=Math.max(profile.max,s.km);profile.saved=Math.max(s.saves,profile.saved);persist()
}
function soundIcon(){
 $('#sound').innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M3 9h4l5-4v14l-5-4H3z '+(profile.audio?'M16 8q4 4 0 8m3-11q7 7 0 14':'M16 9l6 6m0-6-6 6')+'"/></svg>';
 $('#sound').setAttribute('aria-pressed',String(profile.audio))
}
function menuKey(e){
 if(!$('#book').hidden){if(e.code==='Escape')$('#book').hidden=true;return true}
 if(e.repeat&&mode!=='play')return true;
 if(mode==='intro'&&/^Digit[1234]$/.test(e.code)){selectKit(Number(e.code.slice(-1))-1);return true}
 if(mode==='choice'){
   if(/^Digit[1234]$/.test(e.code)){
     const i=Number(e.code.slice(-1))-1;
     if(s.pending!=null)chooseSlot(i);else choose(i);
     return true
   }
   if(s.pending!=null&&e.code==='Escape'){cancelSwap();return true}
   if(s.pending!=null&&e.code==='Enter'&&document.activeElement?.tagName!=='BUTTON'){
     e.preventDefault();confirmSwap();return true
   }
 }
 if(mode==='paused'&&e.code==='Escape'){e.preventDefault();play();return true}
 if(e.code==='Enter'&&mode!=='play'&&mode!=='choice'&&document.activeElement?.tagName!=='BUTTON'){e.preventDefault();play();return true}
 return false
}

function selectKit(i){
 if(mode!=='intro'||!kits[i])return;
 confirmNew=false;profile.kit=i;persist();
 if(profile.resume)$('#restart').setAttribute('aria-label','Новый заезд');
 kits.forEach((_,n)=>$('#kit'+n).setAttribute('aria-pressed',String(n===i)));
 drawMenu()
}
function panel(){
 const playing=mode==='play';
 $('#jump').hidden=$('.hud').hidden=$('#track').hidden=$('.notice').hidden=!playing;
 $('#sound').hidden=$('#manual').hidden=$('.panel').hidden=playing;
 $('#book').hidden=true;soundIcon();document.activeElement?.blur?.();
 if(!playing){configureMenu();drawMenu()}
 else $('.panel').innerHTML='';
}
function book(){
 let data=$('#book');data.hidden=false;

 data.innerHTML='<small class="meta">ПАТРУЛЬ · FM 87.1</small><h2>Путевой лист</h2>'+
 '<h3>Дорога</h3><p>Держи палец на дороге для огня. Веди вбок, вперёд и назад. Отпусти, чтобы прекратить огонь. На старте выбери героя клавишами 1–4. В пути используй стрелки или WASD и пробел. Esc ставит игру на паузу.</p><p>На развилке займи нужную половину шоссе до конца жёлтой полосы. После победы над боссом игра сохраняет привал в этом браузере. После гибели забег начинается заново. В лазарете подбери аптечку. В колонне стреляй по отмеченным врагам. Продержись за фургоном чуть больше секунды, пока полоса под ним не заполнится. Голубой контур означает, что фургон протаранит следующего нападающего без потери прочности. За спасение получишь щит и ускорение огня.</p><p>Три батарейки дают щит и ускоряют стрельбу.</p>'+
 '<h3>Прыжки</h3><p>Коснись дороги вторым пальцем, нажми кнопку со стрелками или Shift. Перепрыгивай барьеры, волны, кислоту и гончих. Кольцо на кнопке покажет, когда снова можно прыгнуть.</p><p>Забеги на трамплин и удержись до края. С него можно перелететь через толпу. Приземление оглушит врагов рядом и нанесёт 3 ед. урона.</p>'+
 '<h3>Погоня</h3><p>Зелёная стрелка в зеркале показывает безопасную полосу. Займи её до удара. С третьего участка Вожак бьёт дважды. При втором ударе смени полосу и следи за гончей.</p><p>После последнего удара перестройся и выстрели в золотую мину. Взрыв остановит гончую и даст три деления заряда. Если упустишь момент, Вожак ударит ещё раз и позовёт гончую. Перед боем на каждом 17-м километре Вожак теряет по 7 ед. здоровья за мину, до 48 за круг. На Болоте взрываются сразу две мины.</p>'+
 '<h3>Награды на посту</h3><p>Выбери одну карточку. В рюкзаке четыре места. Все взятые усиления действуют вместе до замены или конца заезда. Способность героя места не занимает.</p><p>Когда рюкзак полон, выбери новое усиление, отметь, что снять, и подтверди обмен. Можно вернуться к карточкам или взять разовую награду и оставить все четыре усиления. На клавиатуре выбирай награду цифрами 1–3, место для обмена цифрами 1–4. Enter подтверждает обмен, Esc возвращает к наградам.</p><p>Атаку босса получаешь автоматически. Она действует до следующей развилки и не занимает место.</p>'+
 '<h3>Заряд</h3><p>Убийства и близкие уклонения заряжают молнию. После уклонения выстрели в течение 1,35 с, чтобы нанести ещё 1 ед. урона. При полном заряде выстрелы бьют по соседней цели.</p>'+
 '<h3>В бою</h3><p>Враги с оранжевой полоской атакуют группой. Пока один держит центр, бегуны заходят с обочин. Красные метки показывают, куда они уже нацелились. Уйди с линии атаки и следи за подкреплением.</p><p>Когда метка гончей краснеет, она уже выбрала место для прыжка. Уходи в сторону. Подведи врагов под грозу и покинь оранжевую полосу до вспышки. Молния поражает врагов и выжигает кислоту. Прыжок от неё не спасёт.</p><p>Чтобы сбить иглу или сгусток кислоты, прерви огонь на треть секунды и выстрели навстречу. Под зарядом молнии перехватить снаряд можно любой пулей. Голубая броня Панцирника отражает выстрел. По открытой цели бей в золотой круг. Если на треть секунды отпустить огонь и попасть в ядро, пока вокруг него сжимается кольцо, босс получит 2 ед. дополнительного урона.</p><p>Хор. Вставай в разрыв волны. Выстрел в резонатор оглушает Хор.</p><p>Сторож. Разбей катушки, двигайся по просвету между разрядами. Подойди ближе для двойного урона.</p><p>Бур. Встань на решётку. Когда прицел покраснеет, отскочи. Вернись и стреляй в пасть.</p><p>Вожак. Уходи с линии удара, затем стреляй в грудь.</p>'+
 (mode!=='intro'?'<h3>Герой · '+kits[s.kit][0]+'</h3><p>'+kits[s.kit][1].replace('|',' ')+'</p><h3>Рюкзак · '+s.slots.length+' из '+capacity+'</h3>'+s.slots.map(k=>'<p>'+perkText(k,true)+'</p>').join(''):'')+
 '<h3>Настройки</h3><button class="simple" id="music">Ритм · '+(profile.music?'вкл.':'выкл.')+'</button><button class="simple" id="hints">Повторить подсказки при встрече</button><button class="simple" id="close">Назад</button>';
 data.scrollTop=0;$('#close').onclick=()=>data.hidden=true;
 $('#music').onclick=()=>{profile.music=!profile.music;persist();$('#music').textContent='Ритм · '+(profile.music?'вкл.':'выкл.')};
 $('#hints').onclick=()=>{profile.hints={};persist();$('#hints').textContent='Подсказки восстановлены'};
}
function completeStage(){
 clearInput();s.done=0;s.km=s.goalKm;
 if(s.stage===5){profile.wins++;gain(2500+s.hp*200);sfx('win')}
 const choices=Object.keys(perks).filter(k=>!instant(k)&&!s.build[k]&&!(k==='shell'&&s.kit===0));
 s.offers=shuffle(choices).slice(0,3);
 if(s.slots.length===capacity)s.offers[2]=s.hp<s.hearts?'repair':'supply';
 else if(s.hp===1&&!s.build.heart&&!s.offers.includes('heart'))s.offers[2]='heart';
 mode='choice';
 // Snapshot before the choice so resuming never rerolls or duplicates upgrades.
 const checkpoint={};
 for(const k of ['depth','stage','km','order','hp','hearts','score','time','scars','kills','saves','distance','offers','build','shield','kit','rounds','slots','lastBranch','charge','longest','route','trophy']){
   if(s[k]!==undefined)checkpoint[k]=structuredCopy(s[k])
 }
 profile.resume=checkpoint;saveBest();panel()
}
// Keep the draft out of the checkpoint. Only confirmation can remove gear.
function choose(i){
 if(mode!=='choice'||s.pending!=null||!s.offers[i])return;
 const key=s.offers[i];
 if(!instant(key)&&s.slots.length===capacity){
   s.pending=key;s.swap=null;panel();return
 }
 takeReward(key)
}
function cancelSwap(){
 if(mode!=='choice'||s.pending==null)return;
 s.pending=s.swap=null;panel()
}
function confirmSwap(){
 if(mode!=='choice'||s.pending==null||s.swap==null||!s.slots[s.swap])return;
 takeReward(s.pending,s.swap)
}
function takeReward(key,slot){
 wake();
 if(!instant(key)){
   if(slot==null)s.slots.push(key);
   else{
     delete s.build[s.slots[slot]];
     s.slots[slot]=key
   }
   s.build[key]=true;
   s.hearts=3+Number(!!s.build.heart);
   s.hp=Math.min(s.hp+(key==='heart'?2:0),s.hearts)
 }else if(key==='repair')heal();
 s.pending=s.swap=null;
 sector(s.depth+1);
 if(key==='cells'||key==='supply'){s.mod='ТУРБО';s.until=s.time+(key==='cells'?13:15)}
 sfx('gate');mode='play';panel();hud();last=performance.now()
}
function initRun(){clearInput();s=fresh();s.kit=profile.kit;nextBeat=0}
function start(){
 if(mode==='over')profile.kit=s.kit;
 wake();initRun();profile.resume=null;persist();
 const bonus=kits[s.kit][2];if(bonus)s.build[bonus]=true;
 sector(0);mode='play';panel();hud();sfx('gate');last=performance.now()
}
function play(){
 wake();
 if(mode==='intro'&&profile.resume){
   initRun();const cp=structuredCopy(profile.resume);
   // Original six-post saves used stage alone and included the hero's perk in build.
   if(cp.depth===undefined){
     cp.depth=cp.stage;cp.slots=Object.keys(cp.build).filter(k=>k!==kits[cp.kit][2]);
     cp.hearts=3+Number(!!cp.build.heart);cp.hp=Math.min(cp.hp,cp.hearts);
     cp.trophy=cp.order[cp.stage];
     if(cp.slots.length===capacity)cp.offers[2]=cp.hp<cp.hearts?'repair':'supply'
   }
   Object.assign(s,cp);s.sky=stages[s.stage][1];s.local=2;mode='choice';panel();return
 }
 if(mode!=='paused'){start();return}
 clearInput();mode='play';panel();hud();last=performance.now()
}
function pause(){if(mode!=='play')return;saveBest();clearInput();mode='paused';panel()}
function end(){clearInput();sfx('over');profile.resume=null;saveBest();mode='over';panel()}
function home(){if(mode==='paused')saveBest();clearInput();mode='intro';s=fresh();panel()}
