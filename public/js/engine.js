const canvas=$('#world'),ctx=canvas.getContext('2d',{alpha:false}),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const player={x:0,y:57,face:1,speed:0,act:'normal',until:0},camera={x:0,y:0};
const city=Scenery.city(),keys=new Set;
let map=city,yard=-1,host=null,W,H,zoom,DPR,time=0,started=false,autowalk=null,victory=null,catching=null,buddy=null,petsHere=[],fx=[],messages=[],walkingSince=0;
let blank=true;
function fit(){
 blank=true;
 W=innerWidth;H=innerHeight;DPR=Math.min(2,devicePixelRatio||1);
 canvas.width=Math.round(W*DPR);canvas.height=Math.round(H*DPR);
 zoom=Math.max(W/map.W,H/map.H, W<H*.9?clamp(W/724,.46,1.04):Math.min(Math.max(W/1460,H/1000),Math.max(H/859,W/1840)));
 const small=W<=720;
 let unit=small?clamp(Math.min(W/512,H/610),.53,.91):clamp(Math.min(W/1260,H/830),.62,1.25);
 $('#hud').style.setProperty('--unit',unit);
}
fit();addEventListener('resize',fit);
const screen=(x,y)=>({x:(x-W/2)/zoom+camera.x,y:(y-H/2)/zoom+camera.y});
const visible=(p,r=200)=>Math.abs(p.x-camera.x)<W/zoom*.5+r&&Math.abs(p.y-camera.y)<H/zoom*.5+r;
const stopWalk=()=>{autowalk=null;catching=null;keys.clear();player.speed=0};
function valid(x,y,r=0){
 if(!map.free(x,y))return false;
 return !wallsNear(x,y).some(w=>x>w[0]-r&&x<w[2]+r&&y>w[1]-r&&y<w[3]+r)
}
// Walls are sorted into 120-unit squares so checking a spot stays quick.
function wallsNear(x,y){
 if(!map.grid){
  map.grid=new Map;
  for(const w of map.walls)for(let i=Math.floor((w[0]-32)/120);i<=Math.floor((w[2]+32)/120);i++)for(let j=Math.floor((w[1]-32)/120);j<=Math.floor((w[3]+32)/120);j++){
   const key=i*1000+j;if(!map.grid.has(key))map.grid.set(key,[]);map.grid.get(key).push(w)
  }
 }
 return map.grid.get(Math.floor(x/120)*1000+Math.floor(y/120))||[]
}
function clearLine(a,b){
 let d=dist(a,b),n=Math.ceil(d/5);for(let i=1;i<=n;i++)if(!valid(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false;return true
}
// The town, the beach and the woods meet at a few narrow lanes. Long trips go from lane to lane.
const lanes=[...Scenery.eastGates.map(y=>['town','beach',{x:1560,y},{x:2010,y}]),...Scenery.southGates.map(x=>['town','woods',{x,y:1000},{x,y:1370}]),['woods','beach',{x:1580,y:Scenery.woodsGate},{x:2010,y:Scenery.woodsGate}]];
for(const [a,b,p,q] of lanes.slice())lanes.push([b,a,q,p]);
const zoneAt=p=>p.y>1185&&p.x<1900?'woods':p.x>1810?'beach':'town';
function lanesTo(a,b){
 const from=zoneAt(a),to=zoneAt(b);if(yard>=0||from===to)return [];
 let best=[],far=Infinity;
 const go=(at,zone,chain,sum)=>{
  if(zone===to){sum+=dist(at,b);if(sum<far){far=sum;best=chain}return}
  if(chain.length<2)for(const l of lanes)if(l[0]===zone&&!chain.includes(l))go(l[3],l[1],[...chain,l],sum+dist(at,l[2])+dist(l[2],l[3]))
 };
 go(a,from,[],0);return best
}
// Distance on foot, close enough to plan a call with.
function walkTo(a,b){let sum=0,at=a;for(const l of lanesTo(a,b)){sum+=dist(at,l[2])+dist(l[2],l[3]);at=l[3]}return sum+dist(at,b)}
// The next corner on the way to somewhere far off.
function wayTo(t){const l=lanesTo(player,t)[0];return !l?t:dist(player,l[2])>150&&!clearLine(player,l[3])?l[2]:l[3]}
function route(a,b,rough=false){
 const legs=lanesTo(a,b);if(!legs.length)return trail(a,b);
 const points=[];let at=a;
 legs.forEach((l,i)=>{if(!rough||!i)points.push(...trail(at,l[2]));points.push(l[3]);at=l[3]});
 points.push(...(rough?[b]:trail(at,b)));
 while(points.length>1&&clearLine(a,points[1]))points.shift();
 return points
}
function trail(a,b){
 if(clearLine(a,b))return [b];
 const step=27,front=[{x:a.x,y:a.y,i:0,j:0}],seen=new Set([0]);let best=front[0],score=dist(a,b);
 const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]];
 for(let t=0;t<front.length&&t<14000;t++){
 const u=front[t],s=dist(u,b);
 if(s<score){best=u;score=s;if(s<step)break}
 for(let [i,j]of dirs){
 let x=u.x+i*step,y=u.y+j*step,id=(u.j+j)*1000+u.i+i;
 if(seen.has(id)||!valid(x,y)||!clearLine(u,{x,y}))continue;
 seen.add(id);front.push({x,y,i:u.i+i,j:u.j+j,prev:u})
 }}
 let points=clearLine(best,b)?[b]:[];
 while(best.prev){points.unshift({x:best.x,y:best.y});best=best.prev}
 while(points.length>1&&clearLine(a,points[1]))points.shift();return points
}
function move(p,x,y,amt){
 let d=Math.hypot(x,y);if(!d){p.speed=0;return}
 let go=Math.min(amt*weatherSpeed(x,d,p),d),n=Math.ceil(go/9),s=go/d/n;
 for(let i=0;i<n;i++){
  // Straight ahead if there's room, otherwise slide along whatever is in the way.
  if(valid(p.x+x*s,p.y+y*s)){p.x+=x*s;p.y+=y*s;continue}
  if(valid(p.x+x*s,p.y))p.x+=x*s;
  else if(valid(p.x,p.y+y*s))p.y+=y*s
 }
 if(Math.abs(x)>1)p.face=x>0?1:-1;
 p.speed=1
}
function actor(x,y,b,face=1){return {x,y,b,face,ox:x,oy:y,tx:x,ty:y,speed:0,next:2+Math.random()*4,respawn:0,act:'normal',until:0}}
// Each breed has a home range, so an uncaught breed is always out in town.
let strays=[
 [169,56,0,-1],[-220,11,13],[196,188,16,-1],[-247,168,21],[492,27,9,-1],
 [13,-491,6],[-40,562,7],[-904,22,5],[928,-158,3],[-943,-508,2],
 [1063,-655,12],[-592,628,11],[-1112,-27,20],[1515,-25,1],[863,730,4],[10,966,15],
 [-917,847,18],[-1531,-610,8],[465,-647,17],[-641,-600,10],[1290,648,14],[-121,731,22],
 [1195,-17,19],[-1319,670,23],[3,-237,1],[-755,-18,4],[824,79,2],
 [-970,387,12],[922,353,18],[315,636,23],[0,-1027,15],[-1414,25,20],
 [-977,-966,24],[1490,-595,25],[764,-959,26],[-399,-979,27],[355,-978,28],[-309,-658,29],
 [725,-434,30],[576,468,31],[1069,-968,32],[1069,949,33],[-1238,-567,35],[-689,-960,37],
 [558,761,50],[-525,138,51],[-410,851,52],[-308,523,53],[-897,-244,55],[135,-760,56],[-985,560,54],[560,-330,54],
 [2420,60,41],[2470,440,48],[2430,1540,48],[2370,-640,47],[2350,940,42],[2330,640,40],[2400,-300,50],[2460,-860,31],[2330,1700,37],[2500,900,1],
 [-720,1720,43],[-1120,1770,45],[1080,1700,36],[1490,1690,38],[-1420,1520,46],[-250,1880,34],[820,2040,39],[-860,2020,44],[1000,1460,49],[330,1720,16],[660,1690,25],[180,2010,43],[-1540,1960,45]
].map(a=>actor(...a));
let tracked=null;
const pals=[[-559,68,1],[924,68,2,-1],[-760,679,3],[884,-544,4],[-60,-785,2],[995,562,1],[-1315,-2,4],[207,666,3,-1],[-865,-551,1],[2330,230,1,-1],[2380,1190,4,-1],[-330,1905,2],[700,1650,3,-1]].map(a=>actor(...a));
function roam(p,dt,speed,radius){
 if(time<p.until){p.speed=0;return}
 p.act='normal';
 if(time>p.next){
  p.next=time+2+Math.random()*3;
  for(let tries=0;tries<12;tries++){
   let x=p.ox+(Math.random()-.5)*radius*2,y=p.oy+(Math.random()-.5)*radius;
   if(!started){x=p.ox+(Math.random()-.5)*52;y=p.oy+(Math.random()-.5)*22}
   if(clearLine(p,{x,y})&&(!sitterHere()||dist({x,y},jo)>95)&&!(yard<0?strays:petsHere).some(other=>other!==p&&!other.respawn&&Math.hypot(x-other.x,y-other.y)<96)&&Math.hypot(x-player.x,y-player.y)>95){p.tx=x;p.ty=y;break}
  }
 }
 if(Math.hypot(p.tx-p.x,p.ty-p.y)>3)move(p,p.tx-p.x,p.ty-p.y,speed*dt);
 else {p.speed=0;if(!started)p.face=p.x>0?-1:1}
}
function yardAnimals(){
 if(host)return [actor(121,89,S.neighborPets[yard].b,-1)];
 if(yard<0)return [];
 const positions=[[-150,72],[148,78],[-253,186],[289,183],[-87,237],[39,-65],[-413,93],[449,55],
 [-380,310],[105,291],[-5,166],[417,345],[-529,367],[-250,342],[560,91],[-546,97],
 [-147,-97],[48,389],[212,375],[-72,382],[16,-183],[-381,213],[391,175],[160,191],[-569,-153],[555,-151]];
 for(let y=-120;y<=390;y+=120)for(let x=-560;x<=560;x+=120)positions.push([x,y]);
 const placed=[];
 for(const p of S.pets){
  const [x,y]=positions.find(([x,y])=>valid(x,y,12)&&Math.hypot(x,y-57)>96&&dist({x,y},jo)>106&&placed.every(a=>Math.hypot(x-a.x,y-a.y)>107))||[0,149];
  placed.push(Object.assign(actor(x,y,p.b,x<0?1:-1),{gold:!!p.gold}))
 }
 return placed
}
function visit(i,other=false){
 if(i>=0&&!other&&!S.owned.includes(i))return;
 cancelTrip();checkSitter();player.climb=false;player.z=player.vz=0;if(mission)mission.game=null;host=other?actor(-213,137,i+1):null;
 if(host){currentPal=host;cheer(host,'wave',2.2)}else if(currentPal!==jo&&!isPetContact(currentPal)&&!pals.includes(currentPal))currentPal=pals.find(p=>p.b===currentPal.b)||pals[0];
 closePanel();stopWalk();wake();yard=i;map=i<0?city:Scenery.city(i,other?[]:S.decor);fit();fx=[];messages=[];buddy=null;activePlay=null;
 Object.assign(player,{x:0,y:57,face:1,until:0});camera.x=camera.y=0;
 petsHere=yardAnimals();tracked=null;
 hud();toast(i<0?'Back in town':homes[i].name+(host?' • '+kids[host.b]+'’s yard':' • Your backyard'),i<0?'pin':'house')
}
function syncBuddy(){
 if(yard>=0||S.buddy===-1){buddy=null;return}
 if(!buddy||buddy.b!==S.buddy){buddy=actor(player.x,player.y,S.buddy);buddy.gold=!!pet(S.buddy)?.gold;if(valid(player.x-95,player.y+30)){buddy.x-=95;buddy.y+=30}}
}
function targetDog(){
 if(tracked&&(yard>=0||tracked.respawn||dist(player,tracked)>390))tracked=null;
 if(tracked)return tracked;
 let best=null,d=Infinity;
 for(let p of (yard<0?strays:petsHere)){if(p.respawn)continue;let s=dist(p,player);if(s<d){best=p;d=s}}
 return best
}
function wake(){started=true;audioKey();$('#hint').style.opacity=0}
function goto(p,kind='walk'){
 if(!p)return;if(trip?.who===player)cancelTrip();wake();stopWalk();
 autowalk={p,kind,path:route(player,p),repath:time+.35,long:walkTo(player,p)/200+5};walkingSince=time;
 if(kind==='dog'){tracked=null;if(p.gold)SND.play('beep');messages=messages.filter(m=>m.p!==p);catching=p;sound('start')}
}
function handleCatch(){
 if(victory)return;
 if(offer&&!mission&&yard<0&&!catching&&time>offer.end-16.5){answer();return}
 if(yard<0&&missionAct())return;
 let p=targetDog();
 if(yard>=0){if(p)showCare(p.b);else showDogs();return}
 if(!p){toast('More pets are on their way!','paw');return}
 if(catching===p)return;
 goto(p,'dog')
}
function cheer(p,act='cheer',forTime=1.7){p.until=time+forTime;p.act=act}
function pop(p,what,life=2.4){
 messages=messages.filter(m=>m.p!==p);messages.push({p,what,end:time+life})
}
function spark(x,y){
 for(let i=0;i<23;i++){let a=Math.random()*6.283,r=80+Math.random()*190;
 fx.push({x,y,vx:Math.cos(a)*r,vy:Math.sin(a)*r-110,rot:a,life:.48+Math.random()*.52,c:pick(['#ff7366','#ffdd38','#68daf2','#fffde0','#7ad163'])})}
}
function win(p){
 stopWalk();victory={p,end:time+.48};p.speed=0;player.face=p.x<player.x?-1:1;cheer(player,'cheer',1.15)
}
function finishCatch(){
 const p=victory.p;victory=null;
 if(p.mission){if(mission?.stage.pet===p)stageDone();return}
 if(p.event){p.caught=true;awardRescue(p);return}
 if(coop.active){
  tracked=null;
  return coop.take('pet:'+strays.indexOf(p),()=>awardRescue(p))
 }
 p.respawn=time+8+Math.random()*5;
 awardRescue(p)
}
function dogClick(p){if(yard<0){if(!victory)goto(p,'dog')}else showCare(p.b)}
function worldClick(e){
 e.preventDefault();if(victory)return;wake();
 if(mission?.game){press();return}
 let p=screen(e.clientX,e.clientY);
 let near=(o,w,h)=>Math.abs(o.x-p.x)<w&&p.y<o.y+13&&p.y>o.y-h;
 if(coop.active&&coop.peers().some(o=>near(o,44,162))){stopWalk();friends=true;showChat();return}
 if(sitterHere()&&near(jo,60,182)){showSitter();return}
 if(yard<0){
  const wanted=[...(mission?mission.stage.babies||[mission.stage.pet]:[]),...(event?.p?[event.p]:[])].find(o=>!o.hidden&&!o.found&&Math.abs(o.x-p.x)<64&&p.y<o.y-(o.z||0)+20&&p.y>o.y-(o.z||0)-125);
  if(wanted){if(wanted.event)goto(wanted,'dog');else missionAct();return}
  const air=balloons.find(b=>Math.abs(b.x-p.x)<44&&Math.abs(b.y-b.z-p.y)<56);
  if(air){goto({x:air.x,y:air.y},'balloon');return}
 }
 if(tryPickup(p)||pickFruit(p))return;
 // The top of a bus sign wins over a pet standing behind it.
 if(yard<0&&map.props.some(o=>o.k==='stop'&&Math.abs(o.x-p.x)<34&&p.y<o.y-76&&p.y>o.y-166)){showBus();return}
 let objs=(yard<0?[...strays,...pals]:[...petsHere,...(host?[host]:[])]).filter(o=>!o.respawn).sort((a,b)=>b.y-a.y);
 for(let o of objs){if(trip?.inside&&trip.who===o)continue;let kid=(o===host||pals.includes(o));if(kid&&o===favorPal&&near(o,60,200)){showFavor();return}if(near(o,60,kid?177:(o===targetDog()||messages.some(m=>m.p===o)?154:102))){if(kid){stopWalk();chatWith(o)}else dogClick(o);return}}
 if(buddy&&near(buddy,49,98)){showCare(buddy.b);return}
 const key=map.props.filter(o=>{let [w,h]=({house:[148,202],doghouse:[79,114],pool:[135,115],sign:[49,98],stop:[46,164]})[o.k]||[0,0];return w&&near(o,w*o.s,h*o.s)}).sort((a,b)=>b.y-a.y)[0];
 if(key){
 if(key.k==='house'){if(key.a===4)showHQ();else if(key.a===5)showRaces();else if(yard>=0)showHomes();else homeInfo(homes.findIndex(h=>h.type===key.a));return}
 if(key.k==='sign'){showMap();return}
 if(key.k==='stop'){showBus();return}
 if(key.k==='pool'||key.k==='doghouse'){facility(key.k,key);return}
 }
 if(yard<0&&Math.hypot(p.x-Scenery.camp.x,p.y-Scenery.camp.y+22)<62){goto({x:Scenery.camp.x,y:Scenery.camp.y+52},'fire');return}
 goto(p)
}
canvas.addEventListener('pointerdown',worldClick);
canvas.addEventListener('pointermove',e=>{
 let p=screen(e.clientX,e.clientY);canvas.style.cursor=fruitAt(p)||(yard<0?[...strays,...pals]:[...petsHere,...(host?[host]:[])]).some(a=>!a.respawn&&Math.abs(a.x-p.x)<53&&a.y-p.y>-10&&a.y-p.y<108)?'pointer':'default'
});
const controls=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowRight','ArrowDown'];
addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey)return;
 if(!$('#veil').hidden){if(e.key==='Escape')closePanel();return}
 if(!playing){if(['Enter','Space'].includes(e.code)){e.preventDefault();begin()}return}
 if(controls.includes(e.code)){e.preventDefault();if(trip?.who===player)cancelTrip();wake();if(autowalk)stopWalk();keys.add(e.code);return}
 if(e.repeat||e.target.closest('button')&&['Enter','Space'].includes(e.code))return;
 let a=({KeyT:showParty,KeyB:bathroom,KeyR:nearestPile,KeyE:handleCatch,Space:()=>mission?.game?press():jump(),ShiftLeft:dash,ShiftRight:dash,KeyQ:toss,KeyG:()=>offer?answer():mission?missionAct():showHQ(),KeyP:showDogs,KeyH:showHomes,KeyM:showMap,Enter:()=>showChat(),KeyC:()=>showChat(),KeyF:showEmotes,Escape:()=>{if(mission?.game){player.climb=false;mission.game=null}else if(autowalk)stopWalk();else showSettings()}})[e.code];
 if(a){e.preventDefault();audioKey();a()}
});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
function tick(dt){
 const prior=time;time+=dt;
 if(coop.active)coop.step(dt);
 if(S.weather==='storm'&&Math.floor((prior-.88)/7.6)!==Math.floor((time-.88)/7.6))rumble();
 let P=player;P.speed=0;
 const push=steering(),fast=hurry();
 if(victory){if(time>=victory.end)finishCatch()}
 else if(mission?.game);
 else if(push)move(P,push.x,push.y,305*fast*dt);
 else if(keys.size){
 let flag=(a,b)=>Number(keys.has(a)||keys.has(b)),x=flag('KeyD','ArrowRight')-flag('KeyA','ArrowLeft'),y=flag('KeyS','ArrowDown')-flag('KeyW','ArrowUp');
 move(P,x*80,y*80,295*fast*dt)
 }else if(time<dashEnd&&!autowalk)move(P,P.face*80,0,295*fast*dt);
 else if(autowalk){
 let a=autowalk,p=a.p,d=dist(P,p);
 if(catching&&d<reach()&&clearLine(P,p))win(p);
 else {
 if(catching&&time>a.repath){
 a.repath=time+.32;
 if(!coop.active&&!p.mission&&!p.event&&d<245&&d>110){
 let x=p.x+(p.x-P.x)*.43,y=p.y+(p.y-P.y)*.43;
 if(clearLine(p,{x,y})){p.tx=x;p.ty=y;p.next=time+1}
 }
 a.path=route(P,p,true)
 }
 let dest=a.path[0];
 if(dest){
 move(P,dest.x-P.x,dest.y-P.y,dt*fast*(catching?352:315));
   // Caught on a corner: plan again from here.
   if(dist(P,a.last||{x:1e9,y:0})<.4){if((a.stuck=(a.stuck||0)+dt)>.3){a.stuck=0;a.path=route(P,p)}}else a.stuck=0;
   a.last={x:P.x,y:P.y};
 if(dist(P,dest)<1.5)a.path.shift()
 }else if(!catching)stopWalk();
 if(time-walkingSince>Math.max(a.long,catching?.mission||catching?.event?30:catching?11:18)/(S.weather==='windy'?.78:weatherPace[S.weather])){if(catching)toast('Try another path to that pet.','paw');stopWalk()}
 }
 }
 if(yard<0){
 if(!coop.active)for(let p of strays){
 if(!p.respawn&&!isOut(p.b)&&![catching,tracked,victory?.p].includes(p)&&!visible(p,90))p.respawn=time+1;
 if(p.respawn){
 if(time>p.respawn&&isOut(p.b)){
 p.respawn=0;p.x=p.ox;p.y=p.oy;p.next=0;comeBack(p);
 if(dist(player,p)<150){p.respawn=time+2;continue}
 }else continue
 }
 if(p!==victory?.p)roam(p,dt,p===catching?chasePace(p):paceOf(p.b),p===tracked?48:170)
 }
 for(let p of pals)if(p!==trip?.who)roam(p,dt,35,140)
 }else for(let p of petsHere)roam(p,dt,58,85);
 updateTrip(dt);syncBuddy();
 if(buddy&&activePlay?.p!==buddy){let d=dist(buddy,P);if(d>106)move(buddy,P.x-buddy.x,P.y-buddy.y,dt*345*fast);else buddy.speed=0;
 if(d>235){buddy.x=player.x;buddy.y=player.y;buddy.tx=player.x;buddy.ty=player.y}}
 rescueTick(dt);placesTick(dt);
 for(let [k,low,high,size]of [['x',map.box[0],map.box[2],W],['y',map.box[1],map.box[3],H]]){
 const half=Math.min((high-low)/2,size/zoom/2);
 camera[k]=clamp(camera[k]+((P[k]-(k==='y'?57:0))-camera[k])*(1-Math.exp(-dt*8)),low+half,high-half)
 }
 for(let f of fx){f.life-=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=620*dt;f.rot+=dt*7}
 fx=fx.filter(f=>f.life>0);messages=messages.filter(m=>m.end>time);ambientTalk();updatePiles()
}
const netImage=new Image();netImage.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(ico('net',140).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '));
function oval(x,y,w,h,fill,stroke,l=2){
 let c=ctx;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);
 if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.lineWidth=l;c.strokeStyle=stroke;c.stroke()}
}
function shape(path,fill,stroke,l=2){
 let p=new Path2D(path);
 if(fill){ctx.fillStyle=fill;ctx.fill(p)}if(stroke){ctx.lineWidth=l;ctx.strokeStyle=stroke;ctx.stroke(p)}
}
function renderCharacter(p){
 let c=ctx,me=p===player,kid=me||(p===host||pals.includes(p)),s=me?1.16:kid?.91:p===buddy?.94:1.16;
 let wave=time+p.ox*.1||time,act=p.until>time?p.act:'normal';
 const lift=me?player.z:0;
 c.save();c.translate(p.x,p.y);c.scale(s,s);
 if(me){oval(0,0,51,16,'#ffffff3b','#fffbed',3)}
 if(p===catching)oval(0,0,51,15,'#ffe593aa','#fff',3);
 oval(1,1,kid?37:39,kid?10:9,'#73461947');
 oval(1,1,kid?27:31,kid?6:5,'#7039182b');
 if(me){
  const ride=riding()&&!lift&&act==='normal';
  if(time<dashEnd){c.save();c.lineWidth=5;for(let i=0;i<4;i++){c.strokeStyle=['#ff5a6acc','#ffd23fcc','#6fdc7acc','#5ab8ffcc'][i];const y=-20-i*24-lift/s,l=52+Math.sin(time*40+i)*16;c.beginPath();c.moveTo(-p.face*26,y);c.lineTo(-p.face*(26+l),y);c.stroke()}c.restore()}
  c.translate(0,-lift/s);c.scale(2-player.squash,player.squash);
  if(ride){drawScooter(c,p.face,false);c.translate(0,-10)}
  if(has('cape'))drawCape(c,time,p.speed||lift,p.face);
  drawKid(c,S.style,wave,ride||lift>4?0:p.speed,p.face,lift>4&&act==='normal'&&!player.climb?'cheer':act,S.outfits[0],S.look);
  if(ride){c.translate(0,10);drawScooter(c,p.face,true)}
 }else if(kid)drawKid(c,p.b,wave,p.speed,p.face,act,S.outfits[p.b]);
 else drawPet(c,p.b,wave,p.speed,p.face,victory?.p===p?'happy':act,p.gold);
 c.restore()
}
function speech(p,text,kind){
 const c=ctx,small=kind==='dog'||kind==='chat',offset=kind==='chat'||kind==='favor'?137:kind==='dog'?108:p===jo?157:p===player||p.remote?173:(pals.includes(p)||host===p)?145:p.mission&&p.size<.8?72:talkHeight(p.b);
 c.save();c.translate(p.x,p.y-(p.z||0)-offset+(small?3.7*Math.sin(time*2.8+p.x):0));
 c.font='700 18px Fredoka, sans-serif';c.textAlign='center';c.textBaseline='middle';
 let short=text.length>34?text.slice(0,33)+'…':text;
 let w=kind==='favor'?40:kind==='chat'?45:kind==='dog'?38:c.measureText(short).width+27,h=kind==='dog'?40:kind==='chat'?32:38;
 let x=w/2;const q=6;
 c.translate(0,-h);
 shape('M-'+(x-q-5)+' 0 H'+(x-q-5)+' Q'+x+' 0 '+x+' 12 V'+(h-12)+' Q'+x+' '+h+' '+(x-11)+' '+h+' H7 L1 '+(h+8)+' Q0 '+(h+9)+' -1 '+(h+8)+' L-7 '+h+' H-'+(x-11)+' Q-'+x+' '+h+' -'+x+' '+(h-12)+' V12 Q-'+x+' 0 -'+(x-11)+' 0 Z','#fffbed','#573527',3);
 if(kind==='dog'){
 shape('M-4 11Q-4 7 0 7Q4 7 4 11L3 22Q0 26 -3 22Z','#ff763e','#a5421d',1.7);
 oval(0,30,3.4,3.4,'#ff763e','#a5421d',1.7)
 }else if(kind==='chat'){for(let i=-1;i<=1;i++)oval(i*10,h/2,3.2,3.2,'#7c4a31')}
 else{c.fillStyle='#512f23';c.fillText(short,0,h/2+1)}
 c.restore()
}
// Weather on the ground uses map space. Changing cameras never moves a puddle.
const groundWeather=(()=>{
 const water=new Path2D('M-79 2C-85-11-50-13-35-13Q-18-28 19-22C49-19 38-10 64-9C92-7 84 10 53 11C41 25 5 26-15 19C-46 23-72 18-66 10Q-80 9-79 2Z');
 const glint=new Path2D('M-59-6Q-52-8-38-8M-30-10Q-18-18 5-17M39 13L46 11M51-3H65');
 const drift=new Path2D('M-103-2Q-103-20-45-18C-20-50 57-33 59-17C99-20 122 6 85 14C71 26 14 26-8 20Q-59 29-72 14Q-103 12-103-2Z');
 const cast=new Path2D('M-14 3C-9-8 5-9 15-3C13 5 0 10-14 3');
 const vein=new Path2D('M-19 5Q-7 2 6-2');
 const boot=new Path2D('M-5 2C-12-17 11-18 6 2Z M-5 5H5V9Q0 13-5 9Z');
 const toe=new Path2D('M-6 4Q0-7 6 4C10 11 2 8 0 8C-4 8-10 11-6 4Z');
 for(let sign of [-1,1])for(let [x,y] of [[7,-3],[3,-7]]){
  toe.moveTo(x*sign+2,y);toe.ellipse(x*sign,y,2.2,3,.3*sign,0,Math.PI*2)
 }
 const leafColors=['#f7aa48','#abcb4a','#f08a4b','#f6d762'];
 const frac=n=>n-Math.floor(n);
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 function bend(p){
  if(reduced||S.weather!=='windy'&&S.weather!=='storm')return 0;
  const wave=time*2.8-p.x*.005+p.y*.008;
  return (S.weather==='storm'?-.7:1)*(.035+.028*Math.sin(wave)+.013*Math.sin(wave*2.7))
 }
 function drawProp(c,p){
  const lean=['tree','bush','plant','palm','pine','berry'].includes(p.k)?bend(p):0;
  if(lean){
   c.save();c.transform(1,0,-lean,1,lean*p.y,0);
   Scenery.draw(c,p);c.restore()
  }else Scenery.draw(c,p)
 }
 function puddle(c,seed,storm){
  c.fillStyle='#5085a0a8';c.fill(water);c.translate(0,-3);
  c.fillStyle=storm?'#63adce':'#8cd6eb';c.fill(water);
  c.strokeStyle='#d9f9ff';c.lineWidth=2;c.stroke(water);
  c.strokeStyle='#f2ffff';c.lineWidth=3;c.stroke(glint);
  oval(-68,21,9,3,'#9bddf4','#d9f9ff',1.5);oval(84,-11,6,2.7,'#bcedff');
  for(let i=0;i<(storm?3:2);i++){
   const t=time*(storm?1.55:1.05)+i*.36+seed*12,f=frac(t);
   const x=31*(i-.7)+Math.sin(Math.floor(t)+seed*32)*6,y=4*Math.sin(Math.floor(t)*45+i*67);
   c.globalAlpha=.95*(1-f);oval(x,y,3+f*16,1+f*6,null,'#fff',2.1)
  }
 }
 // Distinct patches and leaf piles occupy a fixed lattice with seeded offsets.
 function tiles(c,mode){
  const snow=mode==='snowy',wind=mode==='windy',sx=snow?253:382,sy=snow?147:247;
  const rx=W/(2*zoom)+130,ry=H/(2*zoom)+58;
  for(let j=Math.floor((camera.y-ry)/sy);j<=(camera.y+ry)/sy;j++)
   for(let i=Math.floor((camera.x-rx)/sx);i<=(camera.x+rx)/sx;i++){
    const v=Math.sin(i*53.67+j*42.21+3)*5019.743,r=frac(v);
    const x=(i+.21+.58*r)*sx,y=(j+.18+.64*frac(v*9))*sy;
    if(Math.abs(x-camera.x)>rx||Math.abs(y-camera.y)>ry||yard<0&&x>1900&&x>Scenery.shore(y)-70)continue;
    c.save();c.translate(x,y);
    if(wind){
     for(let n=0;n<3;n++){
      let gust=reduced?0:Math.sin(time*2.8+r*6+n*.6);
      c.save();c.translate((n-1)*34+gust*6,Math.cos(20*r+n*2)*17);
      c.rotate(Math.sin(n*8+r*4)*.65+gust*.25);c.scale(.83,.75);
      c.fillStyle=leafColors[(Math.floor(r*4)+n)%4];c.fill(cast);
      c.lineWidth=1.7;c.strokeStyle='#977039b8';c.stroke(cast);c.stroke(vein);c.restore()
     }
    }else{
     const size=(.54+.52*frac(v*3))*(mode==='storm'?1.26:1);
     c.scale((r>.5?-1:1)*size,size);
     if(snow){
      c.fillStyle='#85bad56b';c.fill(drift);c.translate(0,-5);
      c.fillStyle='#edfaff';c.fill(drift);
      oval(29,-17,19,5,'#fff');oval(-88,16,16,5,'#faffff');
      oval(-107,22,6,3,'#faffff')
     }else puddle(c,r,mode==='storm')
    }
    c.restore()
   }
 }
 let previousMap,thaw=-1,marks=[],last=new WeakMap();
 function track(p,isKid){
  if(p===jo||trip?.inside&&p===trip.who||p===activePlay?.p){last.delete(p);return}
  const start=last.get(p);
  const d=start?Math.hypot(p.x-start.x,p.y-start.y):Infinity;
  if(d<(isKid?32:25))return;
  const side=-(start?.side||1);
  last.set(p,{x:p.x,y:p.y,side});
  if(d>66)return; // A jump from a warp or map change leaves no tracks.
  const dx=(p.x-start.x)/d,dy=(p.y-start.y)/d,s=side*(isKid?9:7);
  marks.push({x:start.x-dy*s,y:start.y+dx*s,angle:Math.atan2(dx,-dy),at:time,isKid})
 }
 function ground(c,actors){
  const mode=S.weather;
  if(map!==previousMap){previousMap=map;last=new WeakMap();marks=[];thaw=-1}
  if(mode==='snowy')thaw=time+3;
  if(mode==='sunny'&&time>=thaw&&!marks.length)return;
  c.save();
  if(time<thaw){
   c.globalAlpha=clamp((thaw-time)/3,0,1);
   c.fillStyle='#e1f6ffba';c.fill(map.land);
   tiles(c,'snowy');
   if(mode==='snowy'){
    track(player,true);
    for(let p of actors)track(p,p===host||pals.includes(p)||p.remote&&!p.isCompanion)
   }
   marks=marks.filter(m=>time-m.at<4.4).slice(-80);
   for(let m of marks){
    if(!visible(m,17))continue;
    c.save();c.translate(m.x,m.y);c.rotate(m.angle);
    c.globalAlpha*=Math.min(1,(4.4-time+m.at)*.67);
    const path=m.isKid?boot:toe;
    c.fillStyle='#ffffff';c.fill(path);c.translate(0,-2);
    c.fillStyle='#76aac7b8';c.fill(path);c.restore()
   }
  }else if(marks.length||thaw>0){marks=[];last=new WeakMap();thaw=-1}
  c.globalAlpha=1;
  if(mode==='windy'||mode==='storm'||mode==='rainy')tiles(c,mode);
  c.restore()
 }
 return {ground,drawProp,bend}
})();
function render(){
 let c=ctx,z=zoom*DPR;c.setTransform(z,0,0,z,Math.round(canvas.width/2-camera.x*z),Math.round(canvas.height/2-camera.y*z));c.lineJoin=c.lineCap='round';
 for(const g of map.grounds)if(Math.abs(g.x+g.w/2-camera.x)<(g.w+W/zoom)/2+2&&Math.abs(g.y+g.h/2-camera.y)<(g.h+H/zoom)/2+2)c.drawImage(g.g,g.x,g.y);
 placesGround(c);
 const group=yard<0?[...strays,...pals,...(buddy?[buddy]:[])]:[...petsHere,...(host?[host]:[])];
 if(sitterHere())group.push(jo);
 if(coop.active)group.push(...coop.actors());
 const visibleActors=group.filter(p=>!p.respawn&&visible(p));
 groundWeather.ground(c,visibleActors);
 if(autowalk&&!catching){
 let p=autowalk.p;oval(p.x,p.y,22+Math.sin(time*9)*4,10,'#fff5b880','#fff',3);
 Scenery.mark(c,p.x,p.y,.88,'#af764c')
 }
 drawPiles();rescueGround(c);

 const all=[...map.props.filter(p=>visible(p,370)),...visibleActors,player,...rescueSorted(),...placesSorted()];
 all.sort((a,b)=>a.y-b.y);
 for(let p of all){
 if(trip?.inside&&p===trip.who)continue;
 if(p.draw)p.draw(c);
 else if(p.remote)drawPeer(p);
 else if(p===jo){ctxPushJo()}
 else if(!p.k){if(activePlay?.p!==p)renderCharacter(p)}
 else {
 let fade=false;
 if(mission?.stage.at?.prop!==p&&p.y>player.y&&p.y-player.y<({house:338,tree:205,doghouse:128,bush:73,fence:62,pool:142,palm:172,pine:215,umbrella:150,tent:140,tower:196,stop:150,boat:80,berry:66,fountain:160})[p.k]*p.s&&Math.abs(p.x-player.x)<({house:172,tree:92,doghouse:90,bush:65,fence:p.a*13,pool:152,palm:80,pine:70,umbrella:80,tent:92,tower:66,stop:30,boat:100,berry:56,fountain:104})[p.k]*p.s+20){c.globalAlpha=.48;fade=true}
 groundWeather.drawProp(c,p);if(S.weather==='snowy')snowCap(p);if(fade)c.globalAlpha=1
 }}
 if(activePlay)activity();if(fruitFlight.length)drawFruit();
 rescueOverlay(c);drawWeather(c,S.weather,time,camera,zoom,W,H,DPR);
 if(coop.active)peerLabels(coop.peers(),trip?.inside&&trip.who===player?null:coop.mine());
 let target=catching||targetDog();
 if(!victory&&target&&!mission&&yard<0&&dist(target,player)<405&&!messages.some(m=>m.p===target))speech(target,'','dog');
 for(let p of visibleActors)if(!(trip?.inside&&p===trip.who)&&(p===host||pals.includes(p))&&!messages.find(m=>m.p===p))speech(p,p===favorPal?'!':'',p===favorPal?'favor':'chat');
 if(sitterHere())speech(jo,'Jo','speech');
 showDoor();
 if(!(trip?.inside&&trip.who===player)&&!mission?.game&&!messages.some(m=>m.p===player)&&player.until<time){
 c.save();c.translate(player.x,player.y-player.z-181+4*Math.sin(time*3));
 shape('M-14 -9H14Q18 -9 15 -4L3 9Q0 13 -3 9L-15 -4Q-18 -9 -14 -9Z','#ffca2b','#5d361f',3.2);shape('M-12 -6H12L8 -2H-8Z','#ffeb77');c.restore()}
 if(victory&&netImage.width){
 const p=victory.p,q=Math.min(1,(time-victory.end+.48)/.33);
 c.save();c.translate(player.x+(p.x-player.x)*q,player.y+(p.y-player.y)*q-82-68*Math.sin(q*3.14));c.scale(player.face,1);
 c.rotate(q*1.63-.81);c.drawImage(netImage,-58,-52,116,116);c.restore()
 }
 for(let m of messages)speech(m.p,m.what,'speech');
 for(let f of fx){c.save();c.translate(f.x,f.y);c.rotate(f.rot);c.globalAlpha=clamp(f.life*3,0,1);c.fillStyle=f.c;c.fillRect(-5,-3,11,8);c.restore()}
 if(ride)drawRide(c)
}
let prev=0;
function frame(now){
 let elapsed=prev?Math.min(.25,(now-prev)/1000):0,dt=Math.min(.05,elapsed||.016);prev=now;
 if(!document.hidden&&$('#veil').hidden&&!RACE.active){if(playing)advanceWeather(elapsed);tick(dt);render();blank=false}
 // A panel pauses the town, but a turned phone still needs a fresh picture behind it.
 else if(blank&&!RACE.active){render();blank=false}
 requestAnimationFrame(frame)
}
