// The poster and its HTML controls share a single 400 × 700 coordinate system.
const ink='#101e20',paper='#fff0c8',gold='#ffc257',mint='#84e1ce';
let controls=[],confirmNew=false;
function chooseSlot(index){
 if(mode!=='choice'||s.pending==null||!s.slots[index])return;
 s.swap=index;
 s.slots.forEach((_,n)=>$('#slot'+n).setAttribute('aria-pressed',String(n===index)));
 const confirm=$('#confirm');
 confirm.disabled=false;
 confirm.setAttribute('aria-label','Снять «'+perks[s.slots[index]][0]+'» и взять «'+perks[s.pending][0]+'»');
 drawMenu()
}
function rewardType(key){
 return instant(key)?'Разово':s.slots.length===capacity?'Обмен':'В рюкзак'
}
function equippedEffect(key){
 // Acquisition bonuses have already been spent by the time we show the backpack.
 if(key==='heart')return 'Максимум здоровья выше|на одно сердце.';
 if(key==='cells')return 'Бонусы оружия длятся 13 с.|Без усиления — 8 с.';
 return perks[key][1]
}
function perkText(key,equipped=false){
 return perks[key][0]+'. '+(equipped?equippedEffect(key):perks[key][1]).replace('|',' ')
}
function rewardSummary(){
 if(s.pending!=null)return 'Новое усиление. '+perkText(s.pending)+'. Выбери, что снять, и подтверди обмен.';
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
   if(s.pending!=null){
     s.slots.forEach((key,i)=>add('slot'+i,16,232+i*78,368,71,'Снять '+perkText(key,true),()=>chooseSlot(i),false));
     add('confirm',16,560,368,59,'Подтвердить обмен',confirmSwap);
     add('back',65,636,270,50,'Назад к наградам',cancelSwap)
   }else{
     s.offers.forEach((key,i)=>add('perk'+i,16,214+i*93,368,84,rewardType(key)+'. '+perkText(key),()=>choose(i)));
     add('home',90,638,220,52,'В меню',home)
   }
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
   if(c.id==='confirm')el.disabled=true;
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
 const color=instant(key)?'#a6e38b':tag==='Обмен'?'#ffad7e':gold;
 cutCard(x,y+4,w,h,'#060f12',10);cutCard(x,y,w,h,paper,10);
 cutCard(x,y,78,h,color,10);
 g.save();g.translate(x+39,y+31);
 for(let n=0;n<16;n++){g.rotate(Math.PI/8);poly([[0,0],[-3,30],[3,30]],'#ffffff46')}
 g.beginPath();g.arc(0,0,22,0,Math.PI*2);g.fillStyle=ink;g.fill();g.restore();
 emblem(icon,x+39,y+31,28,color);
 label(tag.toUpperCase(),x+39,y+68,12,ink,'center',70,900);
 for(let j=7;j<h;j+=8)rect(x+83,y+j,1,4,'#b7a785');
 label(name,x+96,y+20,19,ink,'left',244);
 lines(desc,x+96,y+44,15,'#2b3935',244);
 if(tag!=='Новое')emblem('fast',x+w-18,y+42,19,ink)
}
function stopPoster(){
 if(s.pending!=null){swapPoster();return}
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
 label('ВЫБЕРИ 1 НАГРАДУ',16,170,22,gold,'left',270,900);
 label(s.hp+' / '+s.hearts+' ♥',381,170,17,'#ffb299','right');
 const full=s.slots.length===capacity;
 label(full?'Обменяй усиление или возьми разовый бонус.':'Усиления действуют до замены или конца заезда.',17,195,14,paper,'left',366,600);
 s.offers.forEach((key,i)=>supplyTicket(key,controls[i],rewardType(key)));
 label('РЮКЗАК   '+s.slots.length+' / '+capacity,17,508,15,mint,'left');
 label('Все усиления работают вместе',382,508,13,'#c4cec0','right',216);
 for(let i=0;i<capacity;i++){
   const key=s.slots[i],x=16+i%2*187,y=525+Math.floor(i/2)*40;
   cutCard(x,y,181,35,key?'#21413e':'#192e30',5);
   if(key)emblem(perks[key][2],x+17,y+17,19,mint);
   else label('+',x+17,y+18,18,'#8ba69f');
   label(key?perks[key][0]:'Свободно',x+33,y+18,14,key?paper:'#9cb3ac','left',141)
 }
 label(kits[s.kit][0]+'  ·  Навык героя не занимает место',200,622,14,'#c4cec0');
 label('В меню',200,663,16,paper)
}
function swapPoster(){
 label('ОБМЕН',16,79,22,gold,'left');
 label('Рюкзак полон',383,79,15,mint,'right');
 supplyTicket(s.pending,{x:16,y:100,w:368,h:84},'Новое');
 label('Что снять?',16,210,18,paper,'left');
 label('Остальные три сохранятся',383,210,14,mint,'right',218);
 s.slots.forEach((key,i)=>{
   const {x,y,w,h}=controls[i],active=s.swap===i,[name,,icon]=perks[key];
   const color=active?'#ffad7e':'#52635d';
   cutCard(x,y,w,h,color);
   cutCard(x+1.5,y+1.5,w-3,h-3,active?'#4b3027':'#213333');
   emblem(icon,x+25,y+35,26,active?color:mint);
   label(name,x+49,y+16,16,active?color:paper,'left',270);
   lines(equippedEffect(key),x+49,y+36,14,'#d9e3d6',275);
   ovalLine(x+w-24,y+35,10,10,color,2,active?color:ink);
   if(active)rect(x+w-30,y+34,12,3,ink)
 });
 if(s.swap==null){
   cutCard(16,560,368,59,'#283e3e');
   label('Выбери усиление для снятия',200,590,17,'#b0c1ba')
 }else{
   const old=s.slots[s.swap];
   trigger(560,59,old==='heart'?'Обменять  ·  до 3 ♥':'Подтвердить обмен')
 }
 label('Назад к наградам',200,661,16,paper)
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
