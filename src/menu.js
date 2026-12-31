// The poster and its HTML controls share a single 400 × 700 coordinate system.
const ink='#101e20',paper='#fff0c8',gold='#ffc257',mint='#84e1ce';
let controls=[],confirmNew=false;
function slotBox(i){
 return {x:16+i%2*187,y:507+Math.floor(i/2)*55,w:181,h:49}
}
// Keep the tap targets and keyboard focus in place while picking a trade.
function markReward(key){
 s.pending=key;
 $('.panel').setAttribute('aria-label',rewardSummary());
 s.offers.forEach((offer,i)=>{
   if(!instant(offer))$('#perk'+i).setAttribute('aria-pressed',String(offer===key))
 });
 s.slots.forEach((old,i)=>{
   const el=$('#slot'+i);
   el.disabled=key==null;
   el.setAttribute('aria-label',key==null?perkText(old,true):
     'Заменить «'+perks[old][0]+'» на «'+perks[key][0]+'» и продолжить заезд. Потеряешь эффект. '+gearHints[old])
 });
 drawMenu()
}
function rewardType(key){
 return instant(key)?'Разово':s.slots.length===capacity?'Обмен':'В рюкзак'
}
// Show the ongoing effect, not the one-off bonus from picking up the item.
const gearHints={
 pierce:'Пробивает цель',crit:'Двойной урон раз в 4 залпа',
 turbo:'Пауза короче на 18%',splash:'Взрыв при убийстве',
 chain:'Ток раз в 6 залпов',spark:'Веер раз в 3 залпа',
 bot:'Дрон стреляет сам',boots:'Защита после удара',
 heart:'+1 к запасу здоровья',shell:'Щит на каждом посту',
 cells:'Бонусы оружия на 13 с',focus:'Урон по боссу вблизи'
};
function perkText(key,equipped=false){
 return perks[key][0]+'. '+(equipped?gearHints[key]:perks[key][1].replace('|',' '))
}
function rewardSummary(){
 if(s.pending!=null)return 'Выбрано «'+perks[s.pending][0]+'». Нажми на усиление в рюкзаке для замены и продолжения заезда.';
 return s.km+' км. До развилки получено «'+trophies[s.trophy]+'». Выбери одну награду. '+
   'В рюкзаке '+s.slots.length+' из '+capacity+'. '+s.slots.map(k=>perks[k][0]).join(', ')+
   '. Все усиления действуют вместе. Способность героя не занимает место.'
}
function configureMenu(){
 controls=[];confirmNew=false;
 function add(id,x,y,w,h,label,click,pressed){
   controls.push({id,x,y,w,h,label,click,pressed})
 }
 if(mode==='intro'){
   kits.forEach(([name,desc],i)=>add('kit'+i,16+188*(i%2),364+92*Math.floor(i/2),180,84,
     name+'. '+desc.replace('|',' '),()=>selectKit(i),i===profile.kit));
   if(profile.resume){
     add('action',16,557,368,59,'Продолжить с '+profile.resume.km+' км, '+kits[profile.resume.kit][0],play);
     add('restart',16,625,368,48,'Новый заезд',()=>{
       if(confirmNew){start();return}
       confirmNew=true;$('#restart').setAttribute('aria-label','Заменить сохранение?');drawMenu()
     })
   }else add('action',16,566,368,66,'В путь',start)
 }else if(mode==='choice'){
   const full=s.slots.length===capacity;
   s.offers.forEach((key,i)=>add('perk'+i,16,207+i*88,368,81,rewardType(key)+'. '+perkText(key),()=>choose(i),
     full&&!instant(key)?false:undefined));
   if(full)s.slots.forEach((key,i)=>{
     const {x,y,w,h}=slotBox(i);
     add('slot'+i,x,y,w,h,perkText(key,true),()=>chooseSlot(i))
   });
   add('home',90,642,220,52,'В меню',home)
 }else{
   add('action',16,510,368,66,mode==='paused'?'Продолжить':'Ещё заезд',play);
   add('home',80,586,240,54,'В меню',home)
 }
 const summary=mode==='choice'?rewardSummary():
   mode==='intro'?'Выбери героя':(mode==='over'?'Сигнал потерян. ':'Пауза. ')+kmText()+'. Очки '+s.score;
 $('.panel').setAttribute('aria-label',summary);
 $('.panel').innerHTML=controls.map(c=>'<button id="'+c.id+'" style="left:'+c.x/4+'%;top:'+c.y/7+'%;width:'+c.w/4+'%;height:'+c.h/7+'%"></button>').join('');
 for(const c of controls){
   const el=$('#'+c.id);
   if(c.id.startsWith('slot'))el.disabled=true;
   el.onclick=c.click;el.setAttribute('aria-label',c.label);
   if(c.pressed!==undefined)el.setAttribute('aria-pressed',String(c.pressed))
 }
}
function label(text,x,y,size,color=paper,align='center',limit=370,weight=800){
 g.font=weight+' '+size+'px Arial, "Liberation Sans", sans-serif';g.textAlign=align;g.textBaseline='middle';
 g.fillStyle=color;g.fillText(text,x,y,limit)
}
function emblem(key,x,y,size,color){
 g.save();g.translate(x,y);g.scale(size/24,size/24);g.translate(-12,-12);
 g.strokeStyle=color;g.lineWidth=2;g.lineJoin=g.lineCap='round';g.stroke(new Path2D(icons[key]));g.restore()
}
function cutCard(x,y,w,h,color,corner=8){
 poly([[x+corner,y],[x+w,y],[x+w,y+h-corner],[x+w-corner,y+h],[x,y+h],[x,y+corner]],color)
}
function lines(text,x,y,size,color,width){
 text.split('|').forEach((line,i)=>label(line,x,y+i*(size+3),size,color,'left',width,600))
}
function posterImage(key,x,y,w,h){
 const img=art[key];if(img?.width)g.drawImage(img,x,y,w,h)
}
function fade(y,h){
 const shade=g.createLinearGradient(0,y,0,y+h);
 shade.addColorStop(0,'#101e2000');shade.addColorStop(.68,'#101e20e8');shade.addColorStop(1,ink);
 rect(0,y,400,h,shade)
}
function trigger(y,h,title){
 cutCard(16,y+4,368,h,'#99471f',12);cutCard(16,y,368,h,gold,12);
 for(let i=0;i<3;i++){
   const x=29+i*10;
   poly([[x,y+h-8],[x+10,y+8],[x+15,y+8],[x+5,y+h-8]],'#e69b39')
 }
 label(title,200,y+h/2+1,23,ink,'center',255,900);
 emblem('fast',349,y+h/2,24,ink)
}
function introPoster(){
 // Keep the rider's helmet above the selection grid.
 posterImage('cover',0,-66,400,700);fade(216,149);
 rect(0,365,400,335,ink);
 posterImage('wordmark',39,67,322,59);
 cutCard(91,131,218,24,ink,5);
 label('БЕСКОНЕЧНЫЙ ЗАЕЗД',200,144,13,gold);
 label('ВЫБЕРИ ГЕРОЯ',17,342,17,paper,'left');
 const best=Math.floor(profile.max*10)/10;
 if(profile.resume)label('На посту  ·  '+kits[profile.resume.kit][0],383,342,14,mint,'right',190);
 else if(best)label('Рекорд  '+String(best).replace('.',',')+' км',383,342,14,gold,'right',190);
 kits.forEach(([name,desc,,icon],i)=>{
   const {x,y,w,h}=controls[i],active=profile.kit===i;
   cutCard(x,y,w,h,active?gold:'#52635d');
   if(!active)cutCard(x+1.5,y+1.5,w-3,h-3,'#213333');
   emblem(icon,x+22,y+22,23,active?ink:gold);
   label(name,x+40,y+23,17,active?ink:paper,'left',118);
   if(active){
     cutCard(x+w-25,y,25,24,ink,5);
     poly([[x+w-21,y+12],[x+w-18,y+9],[x+w-14,y+13],[x+w-7,y+5],[x+w-4,y+8],[x+w-14,y+19]],gold)
   }
   lines(desc,x+12,y+49,14,active?ink:'#d9e3d6',158)
 });
 if(profile.resume){
   const cp=profile.resume;
   trigger(557,59,'Продолжить  ·  '+cp.km+' км');
   cutCard(16,625,368,48,'#25403d');
   label(confirmNew?'Заменить сохранение?':'Новый заезд  ·  '+kits[profile.kit][0],200,649,17,confirmNew?'#ff9b72':paper)
 }else{
   trigger(566,66,'В ПУТЬ');
   const keyboard=window.matchMedia?.('(pointer:fine)').matches;
   label(keyboard?'WASD или стрелки  ·  Огонь — пробел  ·  Прыжок — Shift':'Веди пальцем  ·  Коснись вторым для прыжка',200,665,14,'#c4cec0')
 }
}
function supplyTicket(key,{x,y,w,h},tag){
 const [name,desc,icon]=perks[key];
 const selected=s.pending===key;
 const color=selected?gold:instant(key)?'#a6e38b':tag==='Обмен'?'#ffad7e':gold;
 cutCard(x,y+4,w,h,'#060f12',10);cutCard(x,y,w,h,selected?'#ffda88':paper,10);
 cutCard(x,y,78,h,color,10);
 g.save();g.translate(x+39,y+31);
 for(let n=0;n<16;n++){g.rotate(Math.PI/8);poly([[0,0],[-3,30],[3,30]],'#ffffff46')}
 g.beginPath();g.arc(0,0,22,0,Math.PI*2);g.fillStyle=ink;g.fill();g.restore();
 emblem(icon,x+39,y+31,28,color);
 label(selected?'ВЫБРАНО':tag.toUpperCase(),x+39,y+68,12,ink,'center',70,900);
 for(let j=7;j<h;j+=8)rect(x+83,y+j,1,4,'#b7a785');
 label(name,x+96,y+20,19,ink,'left',244);
 lines(desc,x+96,y+44,15,'#2b3935',244);
 if(selected){
   const cx=x+w-18,cy=y+41;
   poly([[cx-9,cy],[cx-6,cy-3],[cx-2,cy+1],[cx+6,cy-7],[cx+9,cy-4],[cx-2,cy+7]],ink)
 }else emblem('fast',x+w-18,y+42,19,ink)
}
function stopPoster(){
 posterImage(stages[s.stage][1],0,-26,400,200);
 posterImage(s.trophy,235,6,144,153);
 const shade=g.createLinearGradient(0,0,310,0);
 shade.addColorStop(0,'#071b1deb');shade.addColorStop(1,'#071b1d00');rect(0,0,400,174,shade);
 fade(61,113);
 label('ПОСТ '+String(s.depth+1).padStart(2,'0')+'   /   '+s.km+' КМ',17,75,22,paper,'left',221,900);
 label('Дальше  ·  '+stages[(s.stage+1)%stages.length][0],18,99,15,paper,'left');
 cutCard(16,117,368,30,'#173937',5);
 label('От босса до развилки',26,133,14,mint,'left',166);
 label('+ '+trophies[s.trophy],374,133,15,paper,'right',173);
 const full=s.slots.length===capacity,trading=s.pending!=null;
 label(trading?'ЧТО ЗАМЕНИТЬ?':'ВЫБЕРИ 1 НАГРАДУ',16,167,22,gold,'left',270,900);
 label(s.hp+' / '+s.hearts+' ♥',381,167,17,'#ffb299','right');
 const tip=trading?'Нажми на предмет в рюкзаке. Заезд продолжится.':
   full?'Выбери усиление для обмена или разовый бонус.':'Усиления действуют до замены или конца заезда.';
 label(tip,17,191,14,paper,'left',366,600);
 s.offers.forEach((key,i)=>supplyTicket(key,controls[i],rewardType(key)));
 label('РЮКЗАК   '+s.slots.length+' / '+capacity,17,487,15,trading?gold:mint,'left');
 label(trading?'Остальные три сохранятся':'Все усиления работают вместе',382,487,13,trading?gold:'#c4cec0','right',216);
 for(let i=0;i<capacity;i++){
   const key=s.slots[i],{x,y,w,h}=slotBox(i);
   const accent=trading?gold:mint;
   cutCard(x,y,w,h,trading?gold:key?'#21413e':'#192e30',6);
   if(trading)cutCard(x+2,y+2,w-4,h-4,'#352e22',5);
   if(key)emblem(perks[key][2],x+18,y+25,20,accent);
   else label('+',x+18,y+25,18,'#8ba69f');
   const warn=trading&&key==='heart';
   label(key?perks[key][0]:'Свободно',x+35,y+(key?16:25),14,key?paper:'#9cb3ac','left',139);
   if(key)label(warn?'Останется максимум 3 ♥':gearHints[key],x+35,y+34,12,warn?'#ffb299':'#d0dbd2','left',139,600)
 }
 label(trading?'Чтобы отменить, нажми на выбранную карту ещё раз':kits[s.kit][0]+'  ·  Навык героя не занимает место',200,631,14,'#c4cec0');
 label('В меню',200,669,16,paper)
}
function resultPoster(){
 posterImage('cover',0,-121,400,700);fade(65,250);rect(0,315,400,385,ink);
 label(mode==='over'?'СИГНАЛ ПОТЕРЯН':'ПАУЗА',200,254,26,gold);
 label(kmText(),200,310,50,paper);
 label(s.score+' очков   ·   Рекорд '+profile.record,200,363,18,mint);
 label('Врагов '+s.kills+'   /   Лучшая серия '+s.longest+'   /   Фургонов '+s.saves,200,400,15);
 label(kits[s.kit][0],200,450,18,gold);
 label(s.slots.map(k=>perks[k][0]).join(' · '),200,478,14,paper);
 trigger(510,66,mode==='over'?'Ещё заезд':'Продолжить');
 label('В меню',200,615,17)
}
function drawMenu(){
 if(mode==='play')return;
 g.save();g.setTransform(2,0,0,2,0,0);rect(0,0,400,700,ink);
 if(mode==='intro')introPoster();else if(mode==='choice')stopPoster();else resultPoster();
 cutCard(142,19,116,32,ink,6);rect(154,32,7,7,'#ff794d');label('FM  87.1',207,36,15,paper);
 g.restore()
}
window.addEventListener('load',drawMenu);
