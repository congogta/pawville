function portrait(type,n,action='normal'){
 if(type==='hat'&&hatFit[n])return hatPicture(n);
 const a=document.createElement('canvas'),c=a.getContext('2d');
 a.width=240;a.height=type==='house'?220:240;c.lineJoin=c.lineCap='round';
 if(type==='kid'||type==='neighbor'){
  const look=S.outfits[type==='neighbor'?n:0],mine=type==='kid'&&n===S.style?S.look:null;
  const z=look?2.14:2.45;
  c.translate(115,look?289:330);c.scale(z,z);drawKid(c,n,1,0,1,action,look,mine)
 }
 // Wardrobe pictures: the whole outfit, a hat, a haircut or a set of clothes.
 if(type==='me'){c.translate(120,230);c.scale(1.32,1.32);drawKid(c,S.style,1,0,1,'wave',S.outfits[0],n?{...S.look,hat:n}:S.look)}
 if(type==='hat'||type==='cut'){c.translate(115,290);c.scale(2.3,2.3);drawKid(c,S.style,1,0,1,'normal',S.outfits[0],type==='cut'?{...S.look,cut:n,hat:'none'}:{...S.look,hat:n==='none'?'none':''})}
 if(type==='fit'){c.translate(120,226);c.scale(1.7,1.7);drawKid(c,S.style,1,0,1,'normal',n,S.look)}
 if(type==='prop'){const k={gnome:['gnome',0,1.9],flowers:['bed',0,1.05],lights:['lights',8,.66],tramp:['',0,1],statue:['statue',0,1.4]}[n];if(k[0])Scenery.paint(c,k[0],k[1],120,206,k[2]);else{c.translate(120,150);c.scale(1.9,1.9);ART.drawBouncer(c,{x:0,y:0},0,0)}}
 if(type==='sitter'){c.translate(120,352);c.scale(2.27,2.27);drawSitter(c,1,'wave')}
 if(type==='pose'){c.translate(120,225);c.scale(1.4,1.4);drawKid(c,n,.8,0,1,action,S.outfits[0],S.look)}
 if(type==='dog'||type==='gold'){const big=[10,16].includes(kindOf(n));c.translate([5,7,14].includes(kindOf(n))?106:116,215);c.scale(big?1.95:2.32,big?1.95:2.32);drawPet(c,n,1,0,1,action,type==='gold')}
 if(type==='house'){c.translate(120,210);c.scale(.64,.64);drawHouse(c,n)}
 return a
}
function images(){
 $$('[data-img]').forEach(el=>{const [type,n,act]=el.dataset.img.split(',');const a=portrait(type,n===''||isNaN(n)?n:+n,act);a.className=el.className;el.replaceWith(a)})
}
const pic=(type,n,cls='',act='normal')=>'<i class="'+cls+'" data-img="'+type+','+n+','+act+'"></i>';
function hud(){
 fruitCounter();
 $('#username').textContent=S.name;$('#lvl').textContent='Lv. '+level();$('#xp').style.width=(S.xp%100)+'%';
 $('#money').textContent=cash(S.money);$('#hud').classList.toggle('rich',S.money>9999);$('#location').textContent=yard<0?nearestSpot():'Back to town';
 $('#climate').innerHTML=ico(S.weather,36);$('#climate').title='Weather · '+weatherNames[S.weather];
 $('#volume').innerHTML=ico(S.sound?'sound':'muted',31);
 $('#avatar').replaceChildren(portrait('kid',S.style));
 const g=goal();$('#qtitle').textContent=g.title;$('#qbar').style.width=Math.min(100,g.done/g.num*100)+'%';$('#qcount').textContent=Math.min(g.done,g.num)+'/'+g.num;
 $('#treats').textContent=S.treats;missionHud();$('#catch i').innerHTML=ico(yard<0?'net':'heart',54);
 updateNeeds()
}
const nearestSpot=()=>zoneAt(player)==='beach'?'Sunny Beach':zoneAt(player)==='woods'?(Math.hypot(player.x+430,player.y-1800)<420?'Campfire':'Whispering Woods'):spots.slice(0,7).sort((a,b)=>Math.hypot(player.x-a[1],player.y-a[2])-Math.hypot(player.x-b[1],player.y-b[2]))[0][0];
function updateNeeds(){
 $('#ready').classList.toggle('show',S.pets.some(p=>p.until.some(t=>t<=Date.now())))
}
function init(){
 $$('[data-icon]').forEach(i=>i.innerHTML=ico(i.dataset.icon,i.dataset.size));
 let p=$('#pup').getContext('2d');p.translate(65,127);p.scale(1.54,1.54);drawDog(p,0,1,0,1,'normal');
 hud();render();requestAnimationFrame(frame)
}
const btn=(a,t,cls='',attrs='')=>'<button class="btn '+cls+'" data-do="'+a+'" '+attrs+'>'+t+'</button>',round=(a,k,txt)=>'<button class="'+a+'" aria-label="'+txt+'" data-do="'+a+'">'+ico(k,25)+'</button>';
let view='',backAction='',toastTimer,lastButton=null;
function toast(message,icon='star',duration=2100){
 let el=$('#notice');el.innerHTML=ico(icon,25)+'<span>'+esc(message)+'</span>';el.classList.add('on');
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('on'),duration)
}
function modal(name,title,content,back='',wide=false){
 if(victory)finishCatch();
 if($('#veil').hidden)lastButton=document.activeElement;
 stopWalk();view=name;backAction=back;
 $('#game').inert=true;let panel=$('#panel');panel.className=wide?'wide':'';
 panel.innerHTML='<div class="head">'+(back?round('back','back','Go back'):'')+'<h1 id="title">'+esc(title)+'</h1>'+round('close','close','Close')+'</div><div class="body">'+content+'</div>';
 images();$('#veil').hidden=false;panel.querySelector('.close').focus({preventScroll:true});
}
document.addEventListener('keydown',e=>{
 if(e.key!=='Tab'||$('#veil').hidden)return;
 const items=$$('#panel button:not(:disabled), #panel input:not([hidden])');
 if(!items.length)return;
 let i=items.indexOf(document.activeElement);
 if(i<0||(!e.shiftKey&&i===items.length-1)||(e.shiftKey&&i===0)){
 e.preventDefault();items[e.shiftKey?items.length-1:0].focus()
 }
});
function closePanel(){
 if($('#veil').hidden)return;
 if(view==='party')invitation='';
 $('#veil').hidden=true;$('#game').inert=false;$('#panel').replaceChildren();view='';keys.clear();lastButton?.blur();render()
}
function showProfile(){
 modal('profile','Your profile',
 '<div class="choices">'+kids.map((name,i)=>'<button aria-label="Character '+(i+1)+'" class="'+(S.style===i?'selected':'')+'" data-do="style:'+i+'">'+pic('kid',i)+'</button>').join('')+'</div>'+
 btn('wardrobe',ico('shirt',26)+'Wardrobe · clothes, hair and hats','mint')+
 '<form id="profileform" class="stack"><label>Nickname<input id="nickname" required maxlength="12" autocomplete="off" value="'+esc(S.name)+'"></label><p class="small">Use 1–12 letters. Pick a nickname you can share.</p>'+
 '<div class="soft center row"><div><h2>'+level()+'</h2>Level</div><div><h2>'+S.caught+'</h2>Rescues</div><div><h2>'+S.cared+'</h2>Care jobs</div></div>'+
 '<p>Cleanups • '+S.cleaned+' piles picked up for '+S.cleaned*10+' XP</p>'+
 '<p>'+S.xp%100+' / 100 XP toward level '+(level()+1)+'. Rescues give 20 XP and care jobs give 10 XP.</p>'+
 '<button class="btn gold" type="submit">Save profile</button></form>'+'<div class="row">'+btn('bathroom','Bathroom break','blue')+btn('hq',ico('badge',22)+'Rescue HQ')+'</div>');
 $('#profileform').onsubmit=e=>{
 e.preventDefault();let n=$('#nickname'),name=n.value.trim();
 if(!/^\p{L}{1,12}$/u.test(name)){n.setCustomValidity('Use 1–12 letters.');n.reportValidity();n.oninput=()=>n.setCustomValidity('');return}
 S.name=name;const style=+$('.choices .selected').dataset.do.split(':')[1];if(style!==S.style){S.style=style;Object.assign(S.look,{skin:-1,hair:-1,cut:-1})}progress();closePanel();sound('coin');toast('Profile saved!','check')
 }
}
function wallet(){
 modal('wallet','My wallet',
 '<div class="row soft">'+ico('coin',59)+'<div><h2>'+cash(S.money)+'</h2><p>Wallet limit '+cash(MAX)+'</p></div></div>'+
 '<div class="stack"><div class="line"><h3>Next catch</h3><h3 class="green">+'+cash(payout())+'</h3></div><p>Every rescue raises the next reward by $5 until you reach $290 per pet.</p></div>'+
 '<div class="soft stack" style="align-items:stretch"><div class="line"><h3>Offline pay</h3><h3 class="green">'+cash(income())+' / min</h3></div>'+
 '<p>Earn $1 per minute for each rescue (up to $240) and care job (up to $120), plus rent from every home you own. Cash arrives when you return.</p></div>'+
 '<div class="row">'+btn('dogs','Care for pets','mint')+btn('homes','Find a home','gold')+'</div>')
}
function showQuest(){
 let g=goal(),c=g.key==='owned'?'homes':g.key==='cared'?'dogs':'catch',t=c==='dogs'?'Care for pets':c==='homes'?'Find a home':'Find a pet';
 if(['calls','stars'].includes(g.key)){c=mission?'close':'callnow';t=mission?'Back to the call':'Take a rescue call'}else if(g.key==='wins'){c='races';t='Go to the races'}else if(g.key==='balloons'){c='close';t='Go pop some'}else if(g.key==='places'){c='map';t='Open the map'}else if(g.key==='hats'){c='wardrobe';t='Open the wardrobe'}else if(g.key==='favors'){c=S.favor?'favorhelp':'close';t=S.favor?'Find '+aKind(S.favor.kind):'Look for a neighbor'}
 let info={places:'The beach is east of town and the woods are south. Follow a path past the trees, or take the Paw Bus.',hats:'Tap your picture, then Wardrobe. There are eleven hats to collect.',favors:'Look for a neighbor with a ! over their head. They’ll ask you to find a kind of pet.',calls:'Wait for the siren, or tap Rescue and take a call. Follow the red arrow and beat the clock.',stars:'Every rescue call earns one to three stars. Faster rescues earn more.',balloons:'Get under a balloon and jump with Space or the jump button.',wins:'Visit the race hall south of the town square. Any pet can race.',golds:'Golden pets sparkle and run fast. Toss a treat to make one stop.',owned:'Buy a home with the cash you earn. Every home stays in your collection.',cared:'Feed, play with or groom your pets. Each job counts once.',caught:'Click a pet or press Catch to run after it. Keep rescuing to earn more cash per pet.',pets:'The first pet of every breed stays with you. Look for new breeds around the city.'};
 modal('quest','Your quest','<div class="soft row">'+ico('star',54)+'<div class="detail"><h2>'+g.title+'</h2><div class="xp"><div class="meter"><div style="width:'+clamp(g.done/g.num*100,0,100)+'%"></div></div>'+g.done+' / '+g.num+'</div></div></div><p>'+info[g.key]+'</p><div class="line"><h3>Automatic reward</h3><h3 class="green">+'+cash(g.reward)+' · 25 XP</h3></div>'+btn(c,t,'gold'))
}
let shelf=S.pets.length?kindOf(S.pets.at(-1).b):0;
function showDogs(tab=shelf){
 shelf=tab;
 const group=species[tab],owned=S.pets.length;
 let tabs=species.map((g,i)=>{
  let n=S.pets.filter(p=>kindOf(p.b)===i).length;
  return '<button class="speciesTab '+(i===tab?'chosen':'')+'" data-do="species:'+i+'" aria-pressed="'+(i===tab)+'">'+pic('dog',g.icon)+'<h3>'+g.label+'</h3><small>'+n+' / '+g.breeds.length+'</small></button>'
 }).join('');
 const ids=group.ids.slice().sort((a,b)=>Number(!!pet(b))-Number(!!pet(a)));
 let entries=ids.map(n=>{
  let p=pet(n),ready=p?.until.filter(t=>t<=Date.now()).length;
  return '<button data-do="'+(p?'care:':isOut(n)&&strays.some(s=>s.b===n&&!s.respawn)||!callOnly(n)?'find:':'callinfo:')+n+'" class="card breedCard '+(p?'collected':'')+'">'+pic(p?.gold?'gold':'dog',n)+'<div class="detail"><h3>'+(p?nameOf(n):breeds[n])+'</h3>'+
   (p?'<p>'+(p.gold?'Golden ':'')+breeds[n]+'</p><small class="green">'+(ready?ready+' jobs':'Happy')+(n===S.buddy?' • Walking':'')+'</small>':callOnly(n)?'<span class="finder '+(isOut(n)?'':'byCall')+'">'+ico(haunts[n][0],16)+haunts[n][1]+(isOut(n)&&haunts[n][1]!=='Beach'&&haunts[n][1]!=='Woods'?' • Out now':'')+'</span>':'<span class="finder">'+ico('pin',16)+'Find</span>')+'</div></button>'
 }).join('');
 modal('dogs','My Pets','<div class="line"><h3>'+owned+' / '+breeds.length+' breeds</h3>'+btn('sitter',ico('heart',21)+'Pet sitter','mint sitterBtn')+'</div>'+
 '<div class="speciesTabs many">'+tabs+'</div>'+'<div class="perk"><b>'+perks[kindKeys[tab]][0]+'.</b> Walk with one: '+perks[kindKeys[tab]][1].charAt(0).toLowerCase()+perks[kindKeys[tab]][1].slice(1)+'</div>'+
 (owned===breeds.length?'<div class="soft">'+ico('star')+'You found all '+breeds.length+' breeds!</div>':'<p class="center small">Pick a pet to care for it or find a new breed. Some only come out at night, in the rain or in the snow.</p>')+
 '<div class="grid breeds">'+entries+'</div>'+(yard<0?btn('catch','Catch the nearest pet','gold'):btn('city','Back to town','gold')),'',true)
}
function findBreed(b){
 cancelTrip();
 if(yard>=0)visit(-1);
 let options=strays.filter(p=>p.b===b&&!p.respawn).sort((a,b)=>dist(player,a)-dist(player,b));
 let p=options[0];
 if(!p){closePanel();toast(haunts[b]&&!isOut(b)?haunts[b][2]:'Try this breed again in a few seconds.','paw',3000);return}
 wake();closePanel();stopWalk();finishActivity();messages=[];fx=[];buddy=null;
 let dest=null;
 for(let r of [174,150,128,100])for(let j=0;!dest&&j<16;j++){
  let a=Math.PI+Math.PI*j/8,pt={x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r};
  if(valid(pt.x,pt.y,9)&&clearLine(pt,p))dest=pt
 }
 Object.assign(player,dest||{x:p.x,y:p.y},{until:0,face:dest?.x>p.x?-1:1});
 camera.x=player.x;camera.y=player.y-57;tracked=p;
 p.tx=p.x;p.ty=p.y;p.next=time+3;p.face=p.x>player.x?-1:1;
 toast(breeds[b]+' spotted! Tap Catch.','pin',2700);
}
function showCare(b,job=-1,amount=0){
 if(!pet(b))return showDogs();
 const happy=job>=0,k=kindOf(b),words=petLine(b,job);
 modal('care',nameOf(b),
 '<div class="soft row petSummary">'+pic(pet(b).gold?'gold':'dog',b,'round',happy?'happy':'normal')+'<div><h3>'+(pet(b).gold?'Golden ':'')+breeds[breedId(b)]+(b<neighborBase?' <button class="pencil" data-do="rename:'+b+'" aria-label="Rename '+esc(nameOf(b))+'">'+ico('edit',19)+'</button>':'')+'</h3>'+(b<neighborBase?'<p class="hearts" title="Each heart adds 10% to care pay" aria-label="'+hearts(b)+' of 5 hearts">'+[1,2,3,4,5].map(n=>'<i class="'+(n<=hearts(b)?'lit':'')+'">'+ico('heart',19)+'</i>').join('')+'</p>':'')+'<p class="green">'+(happy?(amount?'+'+cash(amount):'Wallet full'):species[k].label)+'</p></div><h3>'+cash(S.money)+'</h3></div>'+
 '<div class="line speak"><p id="caretext" aria-live="polite">'+esc(words)+'</p>'+btn('talk:'+b,ico('chat',22)+'Chat','blue')+'</div>'+
 activities[k].map(([label,icon],i)=>btn('job:'+b+':'+i,ico(icon,29)+'<span class="detail" style="text-align:left">'+label+'</span><span class="reward"></span>','gold','data-job="'+b+','+i+'"')).join('')+
 '<div class="perk"><b>'+perkOf(b)[0]+'.</b> '+perkOf(b)[1]+' '+(S.buddy===b?'It’s working now!':'Works while you walk together.')+'</div>'+
 (yard<0||host&&b<neighborBase?btn('follow:'+b,ico('heart',25)+(S.buddy===b?'Stop following':'Take a walk together'),'mint'):btn('rest:'+b,'Play in the backyard','mint')),b>=neighborBase?'':'species:'+k);
 if(happy)animatePet($('#panel canvas'),b);
 refreshJobs()
}
function animatePet(el,b){
 let t=performance.now();
 function draw(){
 if(!el.isConnected)return;
 const age=(performance.now()-t)/1000,c=el.getContext('2d');c.save();c.resetTransform();c.clearRect(0,0,240,240);
 c.translate(119,216-Math.max(0,Math.sin(age*12))*29);c.scale(2.08,2.08);drawPet(c,b,age*2,0,1,'happy',pet(b)?.gold);c.restore();if(age<1.08)requestAnimationFrame(draw)
 }draw()
}
function refreshJobs(){
 $$('[data-job]').forEach(el=>{
 let [b,i]=el.dataset.job.split(',').map(Number),p=pet(b);if(!p)return;
 const sec=Math.ceil((p.until[i]-Date.now())/1000);
 el.disabled=sec>0;
 el.querySelector('.reward').textContent=sec>0?'Ready in '+sec+'s':'+'+cash(Math.floor((tasks[i][2]+(p.rested?5:0))*(perk('guinea')?1.5:1)*(1+hearts(b)*.1)*(p.gold?2:1)))
 });
 updateNeeds()
}
setInterval(refreshJobs,500);
function showHomes(){
 modal('homes','Homes',
 '<div class="line"><h3>'+S.owned.length+' / '+homes.length+' homes</h3><h3>'+cash(S.money)+'</h3></div>'+
 '<div class="row">'+btn('sitter',ico('heart',22)+'Pet sitter','mint sitterBtn')+btn('yardshop',ico('house',22)+'Yard shop','blue')+'</div>'+
 homes.map((h,i)=>'<button data-do="home:'+i+'" class="card">'+pic('house',h.type,'housepic')+'<div class="detail"><h3>'+h.name+'</h3><p>'+h.feature+'</p><p class="green">+'+cash(h.rate)+' / min offline</p></div><h3>'+(S.owned.includes(i)?'Visit':cash(h.cost))+'</h3></button>').join('')+
 '<p class="small">Keep every home you buy. Your pets can visit any of your backyards.</p>'+(yard>=0?btn('city','Back to town','gold'):''),'',true)
}
function homeInfo(i){
 const h=homes[i],owns=S.owned.includes(i);if(!h)return;
 modal('home',h.name,pic('house',h.type,'hero')+
 '<p class="center">'+h.feature+'. Earn '+cash(h.rate)+' per minute offline.</p>'+
 (owns?'<div class="row soft">'+ico('check',25)+'<h3>Owned forever</h3></div>'+btn('visit:'+i,'Visit backyard','gold'):
 '<div class="soft line"><div><p>Home price</p><h2>'+cash(h.cost)+'</h2></div><div><p>Your wallet</p><h2>'+cash(S.money)+'</h2></div></div>'+
 (S.money>=h.cost?btn('buy:'+i,'Buy for '+cash(h.cost),'gold'):'<p class="center">Earn '+cash(h.cost-S.money)+' more to buy this home.</p>'+btn('catch','Go catch pets','gold'))),'homes')
}
function facility(k,prop){
 let pool=k==='pool',list=host?[S.neighborPets[yard]]:S.pets;
 if(pool)list=list.filter(p=>kindOf(p.b)===0);
 if(pool&&!list.length){modal('pool','Dog pool','<p>Dogs love to swim here. Other pets can play on dry land or nap in a doghouse.</p>'+btn('species:0','Find a dog','gold'));return}
 if(!list.length)return showDogs();
 modal('facility',pool?'Dog pool':'Doghouse',
 '<p>'+(pool?'Pick a dog for a swim. A swim counts as a wash.':'Pick a pet for a nap in the doghouse.')+'</p>'+
 '<div class="grid">'+list.map(p=>'<button class="card" data-do="facility:'+p.b+'">'+pic('dog',p.b)+'<h3>'+nameOf(p.b)+'</h3></button>').join('')+'</div>');
 $$('#panel [data-do^="facility:"]').forEach(button=>button.onclick=event=>{
 event.stopPropagation();closePanel();let b=+button.dataset.do.split(':')[1];
 playAt(prop,b)
 })
}
function finishActivity(){
 if(!activePlay)return;
 const p=activePlay.p;
 Object.assign(p,{until:0,x:p.ox,y:p.oy,tx:p.ox,ty:p.oy});
 activePlay=null;
 if(yard<0)buddy=null;
}
function playAt(prop,b){
 finishActivity();
 let pool=prop.k==='pool',now=pool?care(b,2):undefined;
 let p=yard<0?actor(prop.x,prop.y,b):petsHere.find(p=>p.b===b);
 if(!p)return;
 if(yard<0){checkSitter();S.buddy=b;save();buddy=p}
 Object.assign(p,{x:prop.x-(pool?45:13)*prop.s,y:prop.y+2,tx:prop.x,ty:prop.y+2,until:time+3.2,speed:0,act:pool?'happy':'sleep'});
 activePlay={p,prop,end:time+3.2};sound(pool?'wash':'emote');
 toast(nameOf(b)+(pool?' went for a swim!':' is taking a nap.')+(now?' +'+cash(now):''),pool?'wash':'heart')
}
const spots=[['Town square',0,57],['Rescue HQ',374,-58],['Race hall',-262,452],['Lilac Lane',-1295,50],['Apple Grove',-31,-628],['Pool Park',47,873],['Bayside',1366,9],['Sunny Beach',2300,70],['Whispering Woods',8,1600],['Campfire',-430,1862]];
function showMap(){
 if(yard>=0)return visit(-1);
 modal('map','Pawville map', '<p class="center">'+(mission?'No shortcuts during a rescue call. Run!':'Pick a spot to travel there.')+'</p>'+
 '<div id="townmap"><canvas id="mini" width="700" height="496"></canvas></div>'+
 '<div class="grid">'+spots.map(([name],i)=>btn('travel:'+i,ico('pin',21)+name,'')).join('')+btn('homes',ico('house',24)+'Homes','gold')+'</div>','',true);
 drawTeamMap()
}
function drawTeamMap(){
 const mini=$('#mini');if(!mini)return;
 const c=mini.getContext('2d');c.setTransform(1,0,0,1,0,0);mini.style='width:100%;border-radius:16px;border:3px solid #704832';
 c.scale(700/map.W,496/map.H);c.translate(-map.box[0],-map.box[1]);for(const g of map.grounds)c.drawImage(g.g,g.x,g.y);
 [...map.props].sort((a,b)=>a.y-b.y).forEach(p=>Scenery.draw(c,p));
 c.drawImage(portrait('kid',S.style),player.x-98,player.y-202,196,196);
 for(let p of strays)if(!p.respawn)Scenery.mark(c,p.x,p.y,2.75,'#8d3824');
 if(coop.active)for(const peer of coop.peers())peerBadge(c,peer);
 if(mission&&targetPoint()){const q=targetPoint();c.lineWidth=18;c.strokeStyle='#ff4030';c.fillStyle='#ff403044';c.beginPath();c.arc(q.x,q.y,130,0,7);c.fill();c.stroke()}
 mini.style.cursor='pointer';mini.onclick=e=>{
 const r=mini.getBoundingClientRect(),p={x:(e.clientX-r.x)/r.width*map.W+map.box[0],y:(e.clientY-r.y)/r.height*map.H+map.box[1]};
 if(coop.active){
  const peer=coop.peers().find(a=>Math.hypot(p.x-a.x,p.y-a.y+96)<119);
  if(peer)return coop.meet(peer.slot)
 }
 let dest=spots.slice().sort((a,b)=>dist(p,{x:a[1],y:a[2]})-dist(p,{x:b[1],y:b[2]}))[0];travel(spots.indexOf(dest))
 }
}
function travel(i){
 if(mission)return toast('No shortcuts during a rescue call!','siren');
 cancelTrip();tracked=null;let [name,x,y]=spots[i];wake();closePanel();stopWalk();Object.assign(player,{x,y,until:0});camera.x=x;camera.y=y-57;
 buddy=null;activePlay=null;messages=[];fx=[];$('#location').textContent=nearestSpot();toast(name,'pin')
}
let activePlay=null;
function activity(){
 let {p,prop,end}=activePlay,c=ctx,pool=prop.k==='pool';
 c.save();c.translate(prop.x,prop.y);c.scale(prop.s,prop.s);
 if(pool){
 c.save();c.translate(-44,-51+Math.sin(time*5)*5);
 c.beginPath();c.rect(-80,-140,160,145);c.clip();
 drawPet(c,p.b,time,0,1,'happy');c.restore();
 oval(-44,-47,47,7,'#62e4ffa1','#ceffff',3);
 for(let j=0;j<7;j++){let t=(time*1.4+j*.4)%1;oval(-44+Math.cos(j*4)*(51+9*t),-48-Math.sin(t*3.14)*29,3.5,4.5,'#f7fffcdd')}
 }else{
 c.translate(-16,9);c.scale(.9,.9);drawPet(c,p.b,time,0,1,'sleep');c.font='700 24px Fredoka';c.fillStyle='#fff';c.strokeStyle='#64452c';c.lineWidth=4;
 c.strokeText('z Z',32,-46+Math.sin(time*4)*6);c.fillText('z Z',32,-46+Math.sin(time*4)*6)
 }
 c.restore();
 if(time>end)finishActivity()
}
function chatError(msg){
 let el=$('#chaterror');if(!el){toast(msg,'chat');return}el.hidden=false;el.textContent=msg
}
// Invite codes stay in the URL fragment, which is never part of an HTTP request.
let invitation='',entering=false;
function openInvitation(){
 const m=/^#join=([A-HJ-NP-Z2-9]{8})$/i.exec(location.hash||'');
 if(!m||rooms.code&&!coop.info?.public)return;
 invitation=m[1].toUpperCase();
 try{history.replaceState(null,'',location.pathname+location.search)}catch{}
 showParty()
}
function updatePartyButton(){
 const el=$('#partyButton');
 el.classList.toggle('together',coop.active);
 $('#partyCaption').textContent=coop.active?coop.info.players.length+' / 8':'Play together';
 el.title=coop.active?'Players and room code':'Play together';
 el.setAttribute?.('aria-label',coop.active?'Play together, '+coop.info.players.length+' players':'Play together')
}
function roomForm(){
 const nickname=invitation&&S.name==='Riley'?pick(['Pip','Maple','Scout','Skye','Rosie','River','Luna','Biscuit','Sunny','Teddy']):S.name;
 return '<div class="soft">'+ico('friends',52)+'<div class="detail"><h3>'+(invitation?'You’re invited!':'One town, up to 8 players')+'</h3><p>Meet friends on the same map, rescue pets and pick fruit together. Your cash and pets stay yours.</p></div></div>'+
 '<label class="roomLabel">Your nickname<input maxlength="12" id="roomname" value="'+esc(nickname)+'" autocomplete="off" autocapitalize="words"></label>'+
 (invitation?'':btn('create','Create private room','mint'))+
 '<div class="line roomDivide">'+(invitation?'Your room code':'Or join a friend')+'</div>'+
 '<div class="row"><input placeholder="Room code" id="roomcode" aria-label="Room code" maxlength="10" autocomplete="off" autocapitalize="characters" spellcheck="false" value="'+esc(invitation)+'">'+btn('join','Join room','gold narrow')+'</div>'+
 '<p class="small center">Only share invites with friends you know. Keep personal details private.</p>'
}
function roomEnterKeys(){
 if(!$('#roomcode'))return;
 for(const el of [$('#roomname'),$('#roomcode')])el.onkeydown=e=>{
  if(e.key!=='Enter')return;
  e.preventDefault();
  if(el.id==='roomname'&&!$('#roomcode').value.trim())$('#roomcode').focus();
  else connectRoom('join')
 }
}
function showParty(){
 if(!online){
  modal('party','Play together','<div class="soft">'+ico('friends',50)+'<p>Sharing a map with friends works on the Pawville website. Everything else works right here.</p></div>'+btn('close','Play solo','gold'));return
 }
 const open=coop.active&&coop.info.public;
 if(!coop.active||invitation||open&&making){
  modal('party','Play together',(coop.active||invitation?'':btn('town',ico('friends',26)+'Join the public town','gold')+'<p class="small center">Up to eight players share a town. Chat is filtered, and you keep your own pets and cash.</p>')+roomForm()+'<p class="small" id="chaterror" role="alert" hidden></p>',open&&!invitation?'party':'');
  making=false;roomEnterKeys();return
 }
 if(open){
  modal('party','Pawville town','<div class="line"><h3 id="playerTotal"></h3><span class="green" id="rescueTotal"></span></div><div id="roster"></div>'+
   btn('friendroom',ico('friends',24)+'Play with friends','gold')+
   '<div class="row">'+btn('roomchat',ico('chat',22)+'Town chat','mint')+btn('solo','Play alone')+'</div><p class="small center">Everyone here is another player. Keep your real name and personal details private.</p>');
  refreshRoster();return
 }
 modal('party','Your room',
  '<div class="soft playCode"><div class="detail"><p>Room code</p><h3 id="code">'+esc(rooms.code)+'</h3></div>'+btn('invite','Copy invite','blue narrow')+'</div>'+
  '<label id="inviteFallback" class="roomLabel" hidden>Copy this invite link<input readonly id="shareUrl"></label>'+
  '<div class="row">'+btn('close','Keep playing','gold')+(coop.info.video?btn('video',ico('video',24)+'Video chat','blue'):'')+'</div>'+
  '<div class="line"><h3 id="playerTotal"></h3><span class="green" id="rescueTotal"></span></div><div id="roster"></div>'+
  '<div class="row">'+btn('roomchat',ico('chat',22)+'Chat','mint')+btn('leave','Leave room')+'</div>');
 refreshRoster()
}
function refreshRoster(){
 if(!coop.active||!$('#roster'))return;
 const w=coop.info;
 $('#playerTotal').textContent='Players · '+w.players.length+'/8';
 $('#rescueTotal').textContent='Team rescues · '+w.rescues;
 $('#roster').innerHTML=w.players.map(p=>{
  const me=p.slot===w.slot;
  const where=p.inside?'Changing':p.zone===-1?'In town':homes[p.zone].name;
  return '<div class="rosterEntry"><canvas data-slot="'+p.slot+'" width="96" height="96" style="border-color:'+peerColors[p.slot]+'"></canvas><div class="detail"><h3>'+esc(p.name)+(me?' · You':'')+'</h3><p>'+(p.name===w.host?'Host · ':'')+where+'</p></div>'+
  (me||p.inside?'':btn('meet:'+p.slot,'Meet','mint narrow','aria-label="Meet '+esc(p.name)+'"'))+'</div>'
 }).join('')+(w.players.length===1?w.public?'<p class="small center">You’re the first one here. Others will show up when they start playing.</p>':'<p class="small center">Send the invite link or code to a friend. You can play while you wait.</p>':'');
 for(const el of $$('#roster canvas')){
  const p=w.players.find(m=>m.slot===+el.dataset.slot),c=el.getContext('2d');
  c.translate(47,121);c.scale(.90,.90);drawKid(c,p.style,.35,0,1,'normal',p.outfit,unpackLook(p.look))
 }
}
async function copyInvite(el){
 if(!rooms.code)return;
 const link=location.origin+location.pathname+'#join='+rooms.code;
 try{
  await navigator.clipboard.writeText(link);
  el.textContent='Copied!';
  setTimeout(()=>{if(el.isConnected)el.textContent='Copy invite'},2000)
 }catch{
  const field=$('#shareUrl');
  if(!field)return;
  $('#inviteFallback').hidden=false;field.value=link;field.focus();field.select()
 }
}
async function connectRoom(action){
 if(entering||rooms.code&&!coop.info?.public||!$('#roomname'))return;
 const name=$('#roomname').value.trim(),code=$('#roomcode').value.trim();
 const button=$('[data-do="'+action+'"]'),title=button?.textContent;
 entering=true;
 if(button){button.disabled=true;button.textContent='Connecting…'}
 try{
  if(action==='join'&&!/^[\s-]*([A-HJ-NP-Z2-9][\s-]*){8}$/i.test(code))throw Error('Enter the 8-character code from your friend.');
  if(rooms.code)rooms.leave();
  if(action==='join')await rooms.join(code,name);else await rooms.create(name);
  invitation='';friends=true;
  if(action==='create')showParty();
  else{closePanel();toast('Joined '+coop.info.host+'’s map!','friends')}
 }catch(e){
  chatError(e.message);soon(9);
  if(e.status===409&&$('#roomname')){$('#roomname').focus();$('#roomname').select?.()}
 }finally{
  entering=false;
  if(button){button.disabled=false;button.textContent=title}
 }
}

// The public town. Everyone joins it by default, and it comes back by itself after a lost connection.
let making=false,townTimer=0,townTries=0;
const soon=(sec=6)=>{clearTimeout(townTimer);townTimer=setTimeout(()=>joinTown(),sec*1000)};
async function joinTown(asked=false){
 if(!online||rooms.code||!playing)return;
 if(asked){S.solo=false;save()}else if(S.solo||townTries>4)return;
 if(entering||RACE.active||document.hidden||view==='party'&&!asked)return soon();
 entering=true;
 try{await rooms.town(S.name);townTries=0;if(asked){closePanel();toast('Welcome to town!','friends')}}
 catch(e){townTries++;if(asked)chatError(e.message);else soon(8*townTries)}
 finally{entering=false}
}
rooms.ondrop=()=>{updatePartyButton();soon(4)};
async function startVideo(){
 const el=$('#video');closePanel();toast('Starting video chat…','video',4000);
 try{
  const u=new URL(await rooms.video());if(!/^https?:$/.test(u.protocol))throw Error('Could not start video.');
  $('#videoFrame').src=u.origin+u.pathname+'?minimal&chat=off&displayName='+encodeURIComponent(rooms.name||S.name);el.hidden=false;el.classList.remove('min')
 }catch(e){toast(e.message||'Could not start video.','video',3200)}
}
function closeVideo(){$('#videoFrame').src='about:blank';$('#video').hidden=true}
$('#videoMin').onclick=()=>{$('#videoMin').textContent=$('#video').classList.toggle('min')?'Open':'Minimize'};
$('#videoClose').onclick=closeVideo;
rooms.onmessage=msg=>{coop.react(msg);record(true,msg);if(actions.includes(msg.emote))sound('emote')};
rooms.onchange=()=>{updatePartyButton();if(!rooms.code||coop.info?.public)closeVideo();if(view==='chat'&&friends){if(!rooms.code||!$('#members'))showChat();else redrawChat()}};
rooms.onerror=msg=>view==='chat'&&friends?chatError(msg):toast(msg,'chat');
function showEmotes(){
 modal('emotes','Emotes','<div class="emotes">'+actions.map((a,i)=>btn('act:'+i,pic('pose',S.style,'',a)+a[0].toUpperCase()+a.slice(1),'')).join('')+'</div><p class="center">'+(rooms.code?'Emotes go to your friends’ room too.':'Try an emote near another kid!')+'</p>')
}
function emote(i){
 closePanel();cheer(player,actions[i],3);sound('emote');
 if(i===2)spark(player.x,player.y-130);
 if(rooms.code&&rooms.send('',actions[i]))record(true,{name:'You',mine:true,emote:actions[i]});
 if(host){cheer(host,actions[i],2)}else if(yard<0){let p=pals.slice().sort((a,b)=>dist(player,a)-dist(player,b))[0];if(p&&dist(p,player)<690)setTimeout(()=>cheer(p,actions[i],2),450)}
}
function showSettings(){
 modal('settings','Settings',
 '<div class="card"><div class="detail"><h3>Sound</h3></div>'+btn('sound',ico(S.sound?'sound':'muted',25)+(S.sound?'On':'Off'),S.sound?'mint':'')+'</div>'+
 '<div class="card"><div class="detail"><h3>Music</h3></div>'+btn('music',ico('music',25)+(S.music?'On':'Off'),S.music?'mint':'')+'</div>'+
 btn('guide','How to play','gold')+
 '<div class="soft stack"><h3>'+(storage?'Saved on this browser':'Local saving unavailable')+'</h3><p>Keep a backup of your pets, cash and homes before switching devices or clearing browser data.</p><div class="row" style="width:100%">'+(framed?'':btn('export','Save to file'))+btn('import','Load file')+'</div><div class="row" style="width:100%">'+btn('copysave',ico('copy',22)+'Copy save code')+btn('usecode','Use a code')+'</div><textarea id="savecode" aria-label="Save code" hidden></textarea><input hidden type="file" id="load" accept="application/json,.json"><p id="fileerror" hidden></p></div>'+
 '<p class="center small">Pawville</p>');
 $('#load').onchange=async e=>{
 const f=e.target.files?.[0];if(!f)return;
 try{
 if(f.size>90000)throw Error();
 confirmLoad(checked(JSON.parse(await f.text())))
 }catch{$('#fileerror').hidden=false;$('#fileerror').textContent='Choose a Pawville save file.'}
 }
}
function showGuide(){
 const row=(icon,title,text)=>'<div class="card">'+ico(icon,48)+'<div class="detail"><h3>'+title+'</h3><p>'+text+'</p></div></div>';
 modal('guide','How to play',
 row('siren','Answer rescue calls','When the siren rings, tap Go! and follow the red arrow. Tap the big button (or E) to run there and help. Finish fast for three stars. Stars raise your rank and your pay.')+
 row('net','Catch loose pets','Tap a loose pet or press Catch to chase it. Catch another within 30 seconds to build a streak worth up to 50% more cash. Golden pets pay four times more.')+
 row('jump','Jump, dash and treats','Jump under balloons to pop them and step on trampolines for coins. Dash to catch up with runaways. Toss a treat to make a pet stop and eat.')+
 row('heart','Build your team','The first pet of each breed joins you. Take one for a walk to use its buddy power. Care for it to earn hearts, and tap the pencil to give it a new name.')+
 row('pin','Explore','Walk or take the Paw Bus to Sunny Beach and Whispering Woods. Some animals only come out there, at night, in the rain or in the snow. Dig where you see an X!')+
 row('badge','Visit Rescue HQ','Tap Rescue for the gear shop, badges, pet races and a present every day.')+
 row('bowl','Look after your pets','Open My Pets to feed, play or groom. Dogs can swim and all pets can nap in a doghouse. Care jobs and rescues raise your offline pay.')+
 row('house','Collect homes','Buy a home and visit your backyard, then decorate it at the Yard shop. Tap the location at the top to travel around.')+
 row('shirt','Dress up','Tap your picture, then Wardrobe, for clothes, haircuts, colors and hats.')+
 row('chat','Make friends','Tap a neighbor or open Chat to talk with the town, Jo and your pets. A neighbor with a ! needs a favor.'+(online?' You share the town with other players. Tap Play together to make a private room for friends.':''))+
 row('basket','Pick fruit','Tap fruit on trees, palms and berry bushes, then open Fruit to sell it.')+
 row('sunny','Watch the sky','Rain, snow and storms slow everyone down. Run right for a boost in the wind. After rain there may be a rainbow, and rainbows bring rare visitors.')+
 '<p class="small">Move with WASD, the arrow keys, a tap, or press and hold to steer. Keyboard shortcuts • E catch or help · Space jump · Shift dash · Q treat · G answer a call · P pets · H homes · M map · C chat · F emotes · T play together · R clean up · B bathroom · Esc close</p>','settings')
}
function saveFile(){
 save();let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(coop.forSave())],{type:'application/json'}));a.download='Pawville-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
function perform(code,el){
 let [k,a,b]=code.split(':');a=Number(a);b=Number(b);
 switch(k){
 case 'close':closePanel();return;
 case 'back':perform(backAction);return;
 case 'profile':showProfile();return;
 case 'style':$('.choices .selected').classList.remove('selected');el.classList.add('selected');return;
 case 'bathroom':bathroom();return;
 case 'basket':basket();return;
 case 'sell':sellFruit();return;
 case 'weather':showWeather();return;
 case 'sky':changeWeather(code.split(':')[1]);return;
 case 'autoWeather':if(coop.active)return coop.setSky(S.weather,!S.autoWeather);S.autoWeather=!S.autoWeather;save();showWeather();$('[data-do="autoWeather"]').focus({preventScroll:true});return;
 case 'species':showDogs(a);return;
 case 'find':findBreed(a);return;
 case 'talk':chatWith(petContact(a));return;
 case 'person':{const selected=contacts().find(p=>palId(p)===code.split(':')[1]);if(selected)chatWith(selected);return}
 case 'askJo':chatWith(jo);return;
 case 'sitter':showSitter();return;
 case 'settings':showSettings();return;
 case 'guide':showGuide();return;
 case 'import':$('#load').click();return;
 case 'export':saveFile();return;
 case 'map':showMap();return;
 case 'travel':travel(a);return;
 case 'wallet':wallet();return;
 case 'quest':showQuest();return;
 case 'sound':S.sound=!S.sound;SND.set({sound:S.sound});if(!S.sound&&'speechSynthesis' in window)window.speechSynthesis.cancel();audioKey();save();hud();if(S.sound)sound('coin');if(view==='settings')showSettings();return;
 case 'catch':{const inPanel=el!==$('#catch');closePanel();if(yard>=0&&inPanel)visit(-1);if(inPanel&&mission)return;handleCatch();return}
 case 'homes':showHomes();return;
 case 'home':homeInfo(a);return;
 case 'visit':visit(a);return;
 case 'buy':if(buy(a))visit(a);return;
 case 'city':visit(-1);return;
 case 'dogs':showDogs();return;
 case 'care':showCare(a);return;
 case 'job':{let v=care(a,b);if(v!==undefined)showCare(a,b,v);return}
 case 'rest':{closePanel();let p=petsHere.find(p=>p.b===a);if(p){finishActivity();cheer(p,'happy',2);spark(p.x,p.y-38);goto(p)}return}
 case 'follow':checkSitter();finishActivity();S.buddy=S.buddy===a?-1:a;save();buddy=null;closePanel();if(host)visit(-1);toast(S.buddy===-1?'Walk finished!':nameOf(a)+' is following you!','heart');return;
 case 'party':showParty();return;
 case 'meet':coop.meet(a);return;
 case 'invite':copyInvite(el);return;
 case 'chat':showChat();return;
 case 'neighbor':visit(currentPal.b-1,true);return;
 case 'townchat':friends=false;showChat();return;
 case 'prompt':if(!friends&&view==='chat')askCharacter(currentPal,townTalk.choices(thread())[a][1],true);return;
 case 'roomchat':friends=true;showChat();return;
 case 'create':case 'join':connectRoom(k);return;
 case 'leave':rooms.leave();friends=false;soon(3);return;
 case 'town':joinTown(true);return;
 case 'friendroom':making=true;showParty();return;
 case 'solo':S.solo=true;rooms.leave();save();closePanel();toast('You’re playing alone. Tap Play together to come back.','paw',3200);return;
 case 'video':startVideo();return;
 case 'emotes':showEmotes();return;
 case 'act':emote(a);return;
 default:rescueDo(k,a,b,code)
 }
}
$('#veil').onclick=e=>{if(e.target===$('#veil'))closePanel()};
document.addEventListener('click',e=>{
 let el=e.target.closest('[data-do]');if(!el||el.disabled)return;
 audioKey();let code=el.dataset.do;
 if(!['sound','catch','job','act','jump','dash','treat','answer','start'].includes(code.split(':')[0]))sound('tap');
 if(victory&&code!=='catch')finishCatch();
 perform(code,el);el.blur()
});
