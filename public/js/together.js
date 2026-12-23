// Each pet walks a fixed, unobstructed circuit around its own home. Evaluate
// the room clock directly so late arrivals and slower phones see the same pet.
const sharedRoam=(()=>{
 let tracks;
 function circuit(p,index){
  let seed=137+index*2347;
  function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  const home={x:p.ox,y:p.oy},legs=[];
  let a=home,duration=0;
  // Keep a gap between home ranges even when the two pets run toward each other.
  const nearby=strays.filter(q=>q!==p&&Math.hypot(q.ox-p.ox,q.oy-p.oy)<400);
  function allowed(b){
   if(Math.hypot(b.x,b.y-57)<105||!valid(b.x,b.y,7)||!clearLine(a,b))return false;
   for(const q of nearby){
    const x=q.ox-p.ox,y=q.oy-p.oy,len=Math.hypot(x,y);
    if((b.x-p.ox)*x+(b.y-p.oy)*y>len*(len-96)/2)return false
   }
   for(let n=1;n<=12;n++)if(!valid(a.x+(b.x-a.x)*n/13,a.y+(b.y-a.y)*n/13,4))return false;
   return true
  }
  function add(b){
   const pace=paceOf(p.b)*(.86+.26*rand());
   const walk=dist(a,b)/pace,stop=duration+walk;
   legs.push({a,b,start:duration,walk,stop});
   duration=stop+.7+rand()*2;a=b
  }
  for(let i=0;i<12;i++){
   let b=home;
   for(let n=0;n<28;n++){
    const q={x:p.ox+Math.round(260*rand()-130),y:p.oy+Math.round(160*rand()-80)};
    const d=dist(a,q);
    if(d>=50&&d<=174&&allowed(q)&&clearLine(home,q)){b=q;break}
   }
   if(dist(a,b))add(b)
  }
  if(a!==home)add(home);
  return {legs,duration,offset:rand()*duration}
 }
 function step(elapsedSeconds){
  if(yard>=0)return;
  tracks??=strays.map(circuit);
  for(let i=0;i<strays.length;i++){
   const p=strays[i];
   if(p.respawn||p===victory?.p)continue;
   const {legs,duration,offset}=tracks[i];
   if(!duration){p.x=p.ox;p.y=p.oy;p.speed=0;continue}
   const t=(Math.max(0,elapsedSeconds)+offset)%duration;
   let n=0;while(n+1<legs.length&&legs[n+1].start<=t)n++;
   const {a,b,start,walk,stop}=legs[n];
   const f=Math.min(1,(t-start)/walk);
   p.x=a.x+(b.x-a.x)*f;p.y=a.y+(b.y-a.y)*f;
   p.face=b.x<a.x?-1:1;p.speed=t<stop?1:0;
  }
 }
 function reset(){tracks=null}
 return {step,reset}
})();
// Each room seat keeps its color on the ground, on its nametag and on the map.
const peerColors=['#ffb429','#39bde8','#f56d98','#50cc96','#a78af8','#ff8354','#78c94a','#7297fa'];
function drawPeer(p){
 const c=ctx,pet=p.isCompanion,scale=pet?.94:1.16;
 const seat=p.slot&7,hue=peerColors[seat],phase=time+seat*.83;
 c.save();c.translate(p.x,p.y);c.scale(scale,scale);
 if(!pet){
  oval(0,1,49,15,hue+'55','#fff9e7',5);
  oval(0,1,49,15,null,hue,2.6)
 }
 oval(1,1,pet?39:37,10,'#73461947');
 oval(1,1,pet?31:27,6,'#7039182b');
 const act=p.until>time?p.act:'normal';
 if(pet)drawPet(c,p.b,phase,p.speed,p.face,act,p.gold);
 else drawKid(c,p.style,phase,p.speed,p.face,act,p.outfit,p.look);
 c.restore()
}
function peerLabels(peers,me){
 // Work in screen units so names stay readable as the camera zooms out.
 const c=ctx,ink='#543123',small=W<540||H<450,sz=small?13:15,h=sz+10;
 const people=[],placed=[];
 for(const p of me?[me,...peers]:peers){
  const x=(p.x-camera.x)*zoom+W/2,y=(p.y-camera.y)*zoom+H/2;
  if(x>=0&&x<=W&&y>=0&&y<=H+150*zoom)people.push({p,x,y})
 }
 if(!people.length)return;
 c.save();c.translate(camera.x-W/(2*zoom),camera.y-H/(2*zoom));c.scale(1/zoom,1/zoom);
 c.font='700 '+sz+'px Fredoka, sans-serif';c.textAlign='left';c.textBaseline='middle';
 c.lineWidth=2;c.lineJoin='round';
 for(const {p,x,y} of people){
  const mine=p===me,hue=peerColors[p.slot&7],name=p.name+(mine?' · You':'');
  const textWidth=Math.min(c.measureText(name).width,small?112:164);
  const width=Math.ceil(textWidth)+31,half=width/2;
  let left=Math.round(Math.max(4,Math.min(W-width-4,x-half)));
  let top=Math.round(y+20*zoom+3);
  // Look for the nearest clear lane below the group before moving a label above it.
  function free(t){
   if(t<3||t+h>H-4)return false;
   for(const a of placed)if(left<a.right+3&&left+width>a.left-3&&Math.abs(t-a.top)<h+4)return false;
   for(const a of people)if(a.p!==p&&a.x+36*zoom>left&&a.x-36*zoom<left+width&&t<a.y&&t+h>a.y-148*zoom)return false;
   return true
  }
  const base=left;let found=false;
  for(let side=0;side<2&&!found;side++){
   const first=side?Math.round(y-176*zoom-h-3):top;
   for(let lane=0;lane<people.length+2;lane++){
    const t=first+(side?-1:1)*lane*(h+4);
    for(let step=0;step<5;step++){
     left=base+Math.round((half-8)*[0,.5,-.5,1,-1][step]);
     if(left<4||left+width>W-4)continue;
     if(free(t)){top=t;found=true;break}
    }
    if(found)break
   }
  }
  if(!found)continue;
  placed.push({left,right:left+width,top});
  c.save();c.translate(left,top);
  c.beginPath();c.roundRect(0,2,width,h,h/2);c.fillStyle='#53352644';c.fill();
  c.beginPath();c.roundRect(0,0,width,h,h/2);c.fillStyle=mine?'#ffe688':'#fffbea';
  c.fill();c.strokeStyle=ink;c.stroke();
  c.beginPath();c.arc(12,h/2,5,0,2*Math.PI);c.fillStyle=hue;c.fill();c.lineWidth=1.5;c.stroke();
  c.fillStyle=ink;c.fillText(name,21,h/2+.5,textWidth+.5);
  c.restore()
 }
 c.restore()
}
function peerBadge(c,p){
 // This pin's tip is at the same world position as the player's feet.
 c.save();c.translate(p.x,p.y);
 c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-19,-31,-74,-63,-74,-108);
 c.arc(0,-108,74,Math.PI,Math.PI*2);
 c.bezierCurveTo(74,-63,19,-31,0,0);c.closePath();
 c.fillStyle=peerColors[p.slot&7];c.fill();c.lineJoin='round';
 c.strokeStyle='#543123';c.lineWidth=13;c.stroke();
 c.beginPath();c.arc(0,-108,52,0,2*Math.PI);c.fillStyle='#fffbea';c.fill();
 c.font='700 80px Fredoka, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#543123';
 c.fillText(Array.from(p.name)[0].toUpperCase(),0,-104,85);c.restore()
}
// Each client controls its own avatar. The room clock drives all shared pets,
// pickups and weather. The server settles simultaneous claims before paying out.
coop=(()=>{
 const others=new Map(),waiting=new Set(),used=new Map();
 let world=null,synced=0,personal=null,localStrays=null,localPiles=[],lastRoster='',queuedSky=false,lastMap=0;
 const clock=()=>world?world.now+Math.max(0,performance.now()-synced):0;
 const peers=()=>[...others.values()].filter(p=>p.zone===yard&&!p.inside);
 const team=()=>[...others.values()];
 const mine=()=>world?{x:player.x,y:player.y,name:rooms.name,slot:world.slot}:null;
 const round=Math.round;
 function pose(){
  const dog=yard<0&&buddy;
  return {x:round(player.x),y:round(player.y),face:player.face,zone:yard,style:S.style,outfit:S.outfits[0],look:packLook(S.look),glow:!!(dog&&dog.gold),
   act:player.until>time?player.act:'normal',inside:trip?.who===player&&!!trip.inside,
   buddy:dog?dog.b:-1,bx:dog?round(dog.x):0,by:dog?round(dog.y):0}
 }
 function start(w,lag){
  if(!w)return;
  if(victory)finishCatch();
  // Friends start side by side. In the public town you simply stay where you are.
  if(!w.public){cancelTrip();if(yard>=0)visit(-1);cancelMission();if(event)endEvent();finishActivity();messages=[];fx=[];buddy=null}
  if(catching&&!catching.mission&&!catching.event)stopWalk();
  if(!playing)begin();rainbowEnd=0;for(const p of strays)p.gold=false;
  tracked=null;started=true;$('#hint').style.opacity=0;
  personal={weather:S.weather,skies:S.skies.slice(),weatherLeft:S.weatherLeft,autoWeather:S.autoWeather};
  localStrays=strays.map(p=>({...p,respawn:p.respawn?Math.max(0,p.respawn-time):0}));
  const spawn=w.players.find(p=>p.slot===w.slot);
  if(!w.public){Object.assign(player,{x:spawn.x,y:spawn.y,face:1,speed:0,until:0});camera.x=player.x;camera.y=player.y-57}
  historyFriends=[];friendsUnread=false;
  update(w,lag);step(0);hud()
 }
 function stop(){
  if(!world)return;
  if(view==='chat'&&friends)closePanel();
  const open=world.public;
  friends=false;world=null;waiting.clear();used.clear();dull.clear();others.clear();localPiles=[];pileRound=-1;lastRoster='';queuedSky=false;
  if(!open){stopWalk();cancelMission();messages=[]}
  victory=tracked=null;sharedRoam.reset();
  for(let i=0;i<strays.length;i++){
   const prev=localStrays[i];
   Object.assign(strays[i],prev,{respawn:prev.respawn?time+prev.respawn:0,next:time+1})
  }
  localStrays=null;
  Object.assign(S,personal);personal=null;historyFriends=[];friendsUnread=false;
  $('#unread').classList.toggle('show',[...conversations.values()].some(c=>c.unread));
  hud();save();updatePartyButton();
  if(view==='party')closePanel();
  if(!open)toast('Back to solo play','paw')
 }
 function update(w,lag=0){
  if(!w||!rooms.code||world&&(w.serial<world.serial||w.serial===world.serial&&w.now<world.now))return;
  const first=!world,previous=world;
  world=w;synced=performance.now()-Math.min(450,lag/2);
  if(!queuedSky)applySky(w.sky,first);
  if(w.sky.rainbow>0&&time>rainbowEnd-1){if(time>rainbowEnd)setTimeout(()=>toast('A rainbow! Golden pets are out. Maybe a unicorn, too…','star',4200),1600);rainbowEnd=time+w.sky.rainbow/1000}
  if(first||previous.serial!==w.serial){
   used.clear();
   for(const [key,until,name] of w.claims)used.set(key,{until,name});
   if(!first&&w.rescues>previous.rescues){
    for(const [k,,n] of w.claims)if(k.startsWith('pet:')&&n!==rooms.name&&!previous.claims.some(a=>a[0]===k)){
     const p=strays[+k.slice(4)];if(p&&yard<0&&visible(p))spark(p.x,p.y-40)
    }
   }
  }
  for(const [name,p] of others)if(!w.players.some(a=>a.name===name&&a.slot===p.slot)){
   others.delete(name);messages=messages.filter(m=>m.p!==p);
   if(!view&&!w.public)toast(name+' left the room','friends')
  }
  for(const a of w.players){
   if(a.slot===w.slot)continue;
   let p=others.get(a.name);
   if(!p){
    p={remote:true,name:a.name,slot:a.slot,act:'normal',until:0,x:a.x,y:a.y,speed:0};
    others.set(a.name,p);
    if(!first&&!view)toast(a.name+(w.public?' is in town!':' joined the map!'),'friends',1700)
   }
   if(p.zone!==a.zone||Math.hypot(p.x-a.x,p.y-a.y)>235||p.inside!==a.inside){
    p.x=a.x;p.y=a.y;p.dog=null;messages=messages.filter(m=>m.p!==p)
   }
   Object.assign(p,{tx:a.x,ty:a.y,style:a.style,outfit:a.outfit,look:unpackLook(a.look),face:a.face,inside:a.inside,zone:a.zone});
   if(a.act!=='normal')cheer(p,a.act,.55);
   if(a.buddy>=0){
    if(!p.dog||p.dog.b!==a.buddy)p.dog={remote:true,isCompanion:true,b:a.buddy,x:a.bx,y:a.by,speed:0,slot:p.slot,face:a.face};
    p.dog.tx=a.bx;p.dog.ty=a.by;p.dog.gold=!!a.glow;
   }else p.dog=null;
  }
  syncClaims();
  const roster=w.players.map(p=>[p.name,p.slot,p.zone,p.inside,p.style,p.outfit,p.look].join('/')).join(',')+'-'+w.rescues;
  if(lastRoster!==roster){
   lastRoster=roster;updatePartyButton();
   if(view==='party')refreshRoster();
  }
  if(view==='map'&&performance.now()-lastMap>450){
   lastMap=performance.now();
   for(const p of peers()){p.x=p.tx;p.y=p.ty}
   drawTeamMap()
  }
 }
 function applySky(s,first){
  const changed=S.weather!==s.key;
  S.weather=s.key;S.skies=[s.next];S.autoWeather=s.auto;S.weatherLeft=s.left/1000;
  if(changed){
   nextTalk=time+1.25;hud();
   if(!first&&!view){toast(weatherNames[s.key]+' • '+weatherEffects[s.key],s.key,2800);if(s.key==='storm')rumble()}
  }
 }
 async function setSky(key,auto){
  if(!world||world.public||world.host!==rooms.name||queuedSky)return;
  const ref=personal;queuedSky=true;
  try{
   await rooms.action('sky',{key,auto});
   if(ref!==personal)return;
   applySky(world.sky,false);
   if(view==='weather')closePanel();
   toast(weatherNames[key]+' for everyone • Auto '+(auto?'on':'off'),key,2300)
  }catch(e){if(ref===personal){if(view==='weather')closePanel();toast(e.message,'friends')}}
  finally{if(ref===personal)queuedSky=false}
 }
 function blocked(k){return waiting.has(k)||(used.get(k)?.until||0)>clock()}
 function syncClaims(){
  for(let i=0;i<strays.length;i++){
   const p=strays[i],key='pet:'+i;
   const gone=blocked(key),away=!isOut(p.b)&&p!==catching&&p!==victory?.p;
   p.respawn=gone||away?Infinity:0;
   if(!gone){if(away&&p===tracked)tracked=null;continue}
   if(p===tracked)tracked=null;
   if(p===victory?.p&&used.get(key)?.name!==rooms.name){victory=null;toast((used.get(key)?.name||'A friend')+' rescued that pet!','paw')}
   if(p===catching){stopWalk();toast((used.get(key)?.name||'A friend')+' rescued that pet!','paw')}
  }
 }
 async function take(key,award){
  if(!world||blocked(key))return;
  const ref=personal;waiting.add(key);syncClaims();
  try{
   const result=await rooms.action('claim',{key});
   if(ref!==personal)return;
   if(result.won)award();else toast(result.winner+' got there first!','paw')
  }catch(e){if(ref===personal)toast('Couldn’t collect that. Please try again.','paw')}
  finally{if(ref===personal){waiting.delete(key);syncClaims()}}
 }
 function glide(p,dt){
  const dx=p.tx-p.x,dy=p.ty-p.y,d=Math.hypot(dx,dy);
  const fraction=d<.8||d>235?1:1-Math.exp(-dt*12);
  p.x+=dx*fraction;p.y+=dy*fraction;p.speed=d>2?1:0;
  if(p.isCompanion&&Math.abs(dx)>1)p.face=dx<0?-1:1
 }
 // A few pets glow gold for a while. The room clock picks them, so everyone sees the same ones.
 const dull=new Map();
 function shine(){
  const n=Math.floor((clock()-world.began)/45000);
  for(let i=0;i<strays.length;i++){
   const p=strays[i];if((used.get('pet:'+i)?.until||0)>clock())dull.set(i,n);
   if(p===catching||p===victory?.p||waiting.has('pet:'+i))continue;
   let h=Math.imul(i*7919+n*104729+world.began%99991,2654435761);h=Math.imul(h^h>>>15,2246822519);
   p.gold=dull.get(i)!==n&&((h^h>>>13)>>>0)/4294967296<goldOdds()
  }
 }
 function step(dt){
  if(!world)return;
  const lag=clock()-world.now;shine();
  if(S.autoWeather)S.weatherLeft=Math.max(0,(world.sky.left-lag)/1000);
  syncClaims();
  sharedRoam.step((world.sky.elapsed+lag*weatherPace[world.sky.key])/1000);
  for(const p of others.values()){glide(p,dt);if(p.dog)glide(p.dog,dt)}
  if(yard<0)refreshPiles()
 }
 function actors(){
  const a=[];
  for(const p of peers()){a.push(p);if(p.dog)a.push(p.dog)}
  return a
 }
 function react(msg){
  const p=others.get(msg.name);if(!p||p.zone!==yard||p.inside)return;
  if(msg.text)pop(p,msg.text,3.8);
  if(actions.includes(msg.emote)){cheer(p,msg.emote,2.7);if(msg.emote==='cheer')spark(p.x,p.y-130)}
 }
 function meet(slot){
  const p=team().find(p=>p.slot===slot);
  if(!p||p.inside)return;
  finishActivity();
  if(p.zone!==yard)visit(p.zone,p.zone>=0&&!S.owned.includes(p.zone));
  cancelTrip();stopWalk();wake();closePanel();tracked=null;buddy=null;
  let dest=null;
  for(const r of [115,86,56])for(const dx of [-1,1,0])for(const dy of [0,-1,1]){
   const x=p.tx+dx*r,y=p.ty+dy*r;if(!dest&&(dx||dy)&&valid(x,y,7)&&clearLine({x,y},{x:p.tx,y:p.ty}))dest={x,y}
  }
  if(!dest&&valid(p.tx,p.ty))dest={x:p.tx,y:p.ty};
  if(!dest)return;
  Object.assign(player,dest,{face:dest.x<p.tx?1:-1});camera.x=player.x;camera.y=player.y-57;
  cheer(player,'wave',1.7);toast('Found '+p.name+'!','friends')
 }
 // A shared cleanup spot appears every 25s near a dog's home range.
 let pileRound=-1;
 function refreshPiles(){
  const n=Math.floor((clock()-world.began)/25000);
  if(n!==pileRound){
   pileRound=n;const dogs=strays.filter(p=>kindOf(p.b)===0);
   localPiles=localPiles.filter(p=>p.n>=n-2);
   for(let i=Math.max(1,n-2);i<=n;i++){
    if(localPiles.some(p=>p.n===i))continue;
    const d=dogs[(i-1)*7%dogs.length];
    for(const dx of [-65,65,0]){
     const x=d.ox+dx,y=d.oy+31;
     if(valid(x,y,6)){localPiles.push({x,y,n:i,born:time,key:'pile:'+i});break}
    }
   }
  }
  localPiles=localPiles.filter(p=>!blocked(p.key))
 }
 const fruitKey=(p,i)=>'fruit:'+yard+':'+map.props.indexOf(p)+':'+i;
 function fruitMask(p){
  let mask=0;for(let i=0;i<4;i++)if(!blocked(fruitKey(p,i)))mask|=1<<i;return mask
 }
 function fruit(p,idx){
  const key=fruitKey(p,idx);
  if(blocked(key))return;
  const type=fruitKind(p),area=yard;
  const [x,y]=pointsOf(p)[idx],flight={x:p.x+(x-y*groundWeather.bend(p))*p.s,y:p.y+y*p.s,type};
  take(key,()=>{
   S.fruit[type]++;save();fruitCounter();sound('coin');
   if(yard===area)fruitFlight.push({...flight,start:time});
   toast('+1 '+fruitTypes[type].toLowerCase()+' in your basket!','basket',1300)
  })
 }
 return {get active(){return !!world},get seconds(){return clock()/1000},get info(){return world},get isHost(){return world?.host===rooms.name},
  start,stop,step,peers,team,actors,mine,update,pose,react,take,setSky,fruitMask,fruit,meet,
  get piles(){return localPiles},forSave:()=>personal?{...S,...personal}:S};
})();
