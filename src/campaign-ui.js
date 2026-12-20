const storeKey='trassa17.fm3';
function getSave(k){try{return JSON.parse(localStorage.getItem(k))||{}}catch{return {}}}
let profile={hints:{},max:0,wins:0,kit:0,audio:true,music:true,hard:false,record:0,saved:0,...getSave(storeKey)};
function persist(){try{localStorage.setItem(storeKey,JSON.stringify(profile))}catch{}}
function hint(k,txt,len=2.3){
 if(profile.hints[k]||s.time<s.noteUntil)return;
 s.note=txt;s.noteUntil=s.time+len;profile.hints[k]=1;persist()
}
function hud(){
 const val=String(s.score),score=$('#score');if(score.dataset.n!==val){score.dataset.n=val;score.textContent=val.replace(/\B(?=(\d{3})+(?!\d))/g,' ')}
 const km=(Math.floor(s.km*10)/10).toFixed(1).replace('.',',')+' / 17 км';
 if($('#metres').textContent!==km)$('#metres').textContent=km;
 $('#track i').style.width=(s.km/17*100).toFixed(2)+'%';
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
 pierce:['Сквозной выстрел','Пуля пробивает обычного врага и ранит следующего.','aim'],
 crit:['Тяжёлый патрон','Каждая четвёртая очередь наносит двойной урон.','ammo'],
 turbo:['Газоотвод','Интервал между выстрелами короче на 18%.','fast'],
 splash:['Осколки','При гибели от пули враг наносит соседям 2 ед. урона.','bomb'],
 chain:['Дуга','Каждая шестая очередь бьёт током ещё две цели.','bolt'],
 spark:['Картечь','Каждая третья очередь летит веером.','fan'],
 bot:['Спутник','Дрон остаётся с тобой до конца забега.','drone'],
 boots:['Сапоги','Слизь замедляет лишь на 0,3 с. После ранения защита дольше.','fast'],
 heart:['Травмпакет','Ещё одно сердце и лечение на 2 ед.','cross'],
 shell:['Кевлар','Получай броню в начале каждого участка.','shield'],
 cells:['Конденсатор','Усиления оружия действуют 13 с. Сейчас получишь турбо.','bolt'],
 focus:['Прицел','Вблизи боссов каждая вторая очередь наносит ещё 1 ед. урона.','aim']
};
const kits=[['Патруль','Пистолет и броня на старте',''],['Подрывник','Осколки вместо стартовой брони','splash'],['Механик','Дрон вместо стартовой брони','bot'],['Стрелок','Тяжёлый патрон вместо брони','crit']];
const avail=()=>[0,...(profile.max>=2?[1]:[]),...(profile.saved?[2]:[]),...(profile.wins?[3]:[])];
function structuredCopy(v){return JSON.parse(JSON.stringify(v))}
function clearInput(){if(pointer!==null&&canvas.hasPointerCapture(pointer))canvas.releasePointerCapture(pointer);pointer=null;keys.clear();s.aimZ=s.z;s.aim=s.x;s.vx=0}
const ico=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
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
 if(mode==='choice'&&/^Digit[123]$/.test(e.code)){choose(Number(e.code.slice(-1))-1);return true}
 if(mode==='paused'&&e.code==='Escape'){e.preventDefault();play();return true}
 if(e.code==='Enter'&&mode!=='play'&&mode!=='choice'&&document.activeElement?.tagName!=='BUTTON'){e.preventDefault();play();return true}
 return false
}
function panel(){
 const intro=mode==='intro',paused=mode==='paused',over=mode==='over',playing=mode==='play',won=mode==='win',choice=mode==='choice';
 const p=$('.panel');p.dataset.mode=mode;p.hidden=playing;
 $('.hud').hidden=$('#track').hidden=!playing;$('.radio').hidden=true;$('.notice').hidden=!playing;
 $('#sound').hidden=$('#manual').hidden=!(intro||paused||choice);$('#book').hidden=true;
 soundIcon();$('#body').innerHTML='';
 if(playing)return;
 $('.state-title').hidden=intro;$('.state-title').textContent=paused?'Пауза':choice?'Привал':won?'Связь есть!':'Сигнал потерян';
 $('.stats').textContent=intro?(profile.record?'Рекорд '+profile.record+'  /  '+(Math.floor(profile.max*10)/10).toFixed(1).replace('.',',')+' км':'Доберись до передатчика на 17-м км'):choice?'':s.score+' очков';
 $('.story').hidden=intro;$('.story').textContent=choice?kmText()+' · '+bossNames[s.order[s.stage]]+' повержен. Выбери улучшение до конца пути.':paused?stages[s.stage][0]+'  ·  '+kmText()+'  ·  '+'Побеждено '+s.kills:won?(s.saves?'Фургон добрался до города. В эфире слышны голоса спасённых.':'Передатчик снова в сети. Из города ответили. В следующий раз проведи фургон.'):(s.elite?'На пути остался '+bossNames[s.elite.type]+'. ':'')+kmText()+'  ·  Побеждено '+s.kills+'  ·  Спасено фургонов '+s.saves;
 $('.hint').hidden=!intro;$('#action').hidden=choice;$('#action b').textContent=intro?(profile.resume?'К привалу':'В путь'):paused?'Продолжить':'Ещё заезд';
 $('#home').hidden=intro||choice;$('#restart').hidden=!paused&&!(intro&&profile.resume);$('#restart').textContent=intro?'Новый заезд':'Заново';
 if(intro){
 $('#body').innerHTML=profile.resume?'<small class="meta">Сохранено · '+profile.resume.km+' км</small>':'<button id="load"><span>‹</span>'+kits[profile.kit][0]+(profile.hard?' · Ночь':'')+'<span>›</span></button>';
 if($('#load'))$('#load').onclick=book
 }else if(choice){
 $('#body').innerHTML='<small class="meta">ДАЛЬШЕ · '+stages[s.stage+1][0].toUpperCase()+' / '+stages[s.stage+1][2]+' КМ</small>'+(s.unlock?'<small class="meta">'+s.unlock+'</small>':'')+s.offers.map((key,i)=>{
 const [title,desc,icon]=perks[key],color=['#ffd37e','#90e0d4','#ff9d79'][i];return '<button class="offer" style="--t:'+color+'" id="perk'+i+'">'+ico(icon)+'<span><strong>'+title+'</strong>'+desc+'</span></button>'
 }).join('')+'<button id="camp" class="simple">В меню</button>';
 s.offers.forEach((v,i)=>$('#perk'+i).onclick=()=>choose(i));$('#camp').onclick=home
 }else{
 let build=Object.keys(s.build).map(k=>perks[k][0]).join(' · ');
 $('#body').innerHTML='<small class="meta">'+(won?'17 км · Побеждено '+s.kills+' · '+Math.floor(s.time/60)+' мин '+Math.floor(s.time%60)+' с<br>':'')+'Мины '+s.scars+' · Фургоны '+s.saves+(build?'<br>'+build:'')+'</small>';
 if(s.unlock)$('#body').innerHTML+='<p style="color:#a7f3ca;margin:2cqw">'+s.unlock+'</p>'
 }
 document.activeElement?.blur?.()
}
function book(){
 let data=$('#book');data.hidden=false;
 const list=avail();
 data.innerHTML='<small class="meta">ПАТРУЛЬ · FM 87.1</small><h2>Путевой лист</h2>'+
 (mode==='intro'&&!profile.resume?'<h3>Снаряжение на старте</h3>'+kits.map(([n,d],i)=>'<button class="simple" id="kit'+i+'" '+(list.includes(i)?'':'disabled')+'>'+(i===profile.kit?'✓ ':'')+n+' · '+(list.includes(i)?d:['','Дойди до 2 км','Спаси фургон','Заверши заезд'][i])+'</button>').join('')+(profile.wins?'<button class="simple" id="hard">Ночной рейс · '+(profile.hard?'вкл.':'выкл.')+' · очки ×1,5</button>':''):'')+
 '<h3>Дорога</h3><p>Держи палец на дороге для огня. Веди вбок, вперёд и назад. Отпусти, чтобы прекратить огонь. На клавиатуре используй стрелки или WASD и пробел. Esc ставит игру на паузу.</p><p>На развилке займи нужную половину шоссе до конца жёлтой полосы. После победы над боссом игра сохраняет привал в этом браузере. После гибели забег начинается заново. В лазарете подбери аптечки. В колонне стреляй по отмеченным врагам. Целый фургон даёт броню.</p><p>Три батарейки дают щит и ускоряют стрельбу. Если в зеркале появился Вожак, выстрели в золотую мину. Каждый взрыв снимает 7 ед. его здоровья перед финалом, всего до 48.</p>'+
 '<h3>В бою</h3><p>Красное и оранжевое — зона удара. Голубая броня Панцирника отражает выстрел. По открытой цели бей в золотой круг.</p><p>Хор. Вставай в разрыв волны. Выстрел в резонатор оглушает Хор.</p><p>Сторож. Разбей катушки, двигайся по просвету между разрядами. Подойди ближе для двойного урона.</p><p>Бур. Встань на решётку. Когда прицел покраснеет, отскочи. Вернись и стреляй в пасть.</p><p>Вожак. Уходи с линии удара, затем стреляй в грудь.</p>'+
 (mode!=='intro'?'<h3>Твои улучшения</h3>'+Object.keys(s.build).map(k=>'<p>'+perks[k][0]+'. '+perks[k][1]+'</p>').join(''):'')+
 '<h3>Настройки</h3><button class="simple" id="music">Ритм · '+(profile.music?'вкл.':'выкл.')+'</button><button class="simple" id="hints">Повторить подсказки при встрече</button><button class="simple" id="close">Назад</button>';
 data.scrollTop=0;$('#close').onclick=()=>data.hidden=true;
 $('#music').onclick=()=>{profile.music=!profile.music;persist();$('#music').textContent='Ритм · '+(profile.music?'вкл.':'выкл.')};
 $('#hints').onclick=()=>{profile.hints={};persist();$('#hints').textContent='Подсказки восстановлены'};
 for(let i of list)if($('#kit'+i))$('#kit'+i).onclick=()=>{profile.kit=i;persist();panel()};
 if($('#hard'))$('#hard').onclick=()=>{profile.hard=!profile.hard;persist();panel()}
}
function completeStage(){
 clearInput();const was=avail().length,won=s.stage===5;
 if(won){profile.wins++;gain(2500+s.saves*500+s.hp*200);sfx('win')}
 saveBest();s.unlock=won&&profile.wins===1?'Открыты Стрелок и ночной рейс':avail().length>was?'Новое снаряжение в меню':'';s.done=0;s.km=stages[s.stage][2];
 if(won){mode='win';profile.resume=null}
 else{
 s.offers=shuffle(Object.keys(perks).filter(k=>!s.build[k])).slice(0,3);
 if(s.hp<=2&&!s.build.heart&&!s.offers.includes('heart'))s.offers[2]='heart';
 mode='choice';profile.resume={};
 for(let k of ['stage','km','order','hard','hp','hearts','score','time','scars','kills','saves','distance','path','offers','build','shield','kit','rounds'])profile.resume[k]=structuredCopy(s[k])
 }
 persist();panel()
}
function choose(i){
 if(mode!=='choice'||!s.offers[i])return;wake();let key=s.offers[i];s.build[key]=true;
 if(key==='heart'){s.hearts++;s.hp=Math.min(s.hp+2,s.hearts)}
 else if(s.hp<=2&&!s.hard)s.hp++;
 persist();s.unlock='';sector(s.stage+1);if(key==='cells'){s.mod='ТУРБО';s.until=s.time+13}
 sfx('gate');mode='play';panel();hud();last=performance.now()
}
function initRun(){
 clearInput();s=fresh();Object.assign(s,{path:[],rounds:0,beat:0,hard:profile.hard,kit:profile.kit,lastDamage:-10,green:0,ricochet:0,signUntil:0,scars:0,build:{}});nextBeat=0
}
function start(){
 if(mode==='paused')saveBest();wake();initRun();profile.resume=null;persist();
 s.order=stages.map(a=>a[4]);
 [s.order[3],s.order[4]]=shuffle(['choir','borer','warden']).filter((t,i,a)=>i!==0||t!=='borer').slice(0,2);
 let bonus=kits[s.kit][2];if(bonus)s.build[bonus]=true;else s.shield=true;
 sector(0);mode='play';panel();hud();sfx('gate');last=performance.now()
}
function play(){
 wake();if(mode==='intro'&&profile.resume){initRun();Object.assign(s,structuredCopy(profile.resume));s.sky=stages[s.stage][1];s.local=2;mode='choice';panel();return}
 if(mode!=='paused'){start();return}clearInput();mode='play';panel();hud();last=performance.now()
}
function pause(){if(mode!=='play')return;saveBest();clearInput();mode='paused';panel()}
function end(){clearInput();sfx('over');profile.resume=null;saveBest();mode='over';panel()}
function home(){if(mode==='paused')saveBest();clearInput();mode='intro';s=fresh();panel()}
