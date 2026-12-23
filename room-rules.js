// The rules for one shared town: who is in it, what the sky is doing and who caught what.
// Only game state explicitly listed below is shared. Wallets and saves stay on each player's device.
const skies=['sunny','windy','rainy','storm','snowy'];
// The order the sky changes in when nobody picks. Sun or wind after rain brings a rainbow.
const cycle=['sunny','rainy','windy','storm','sunny','snowy'],SKY_TIME=(+process.env.WEATHER_SECONDS||240)*1000,RAINBOW=120000;
const gestures=['wave','dance','cheer','love'];
const number=(n,lo,hi,base=0)=>Number.isInteger(n)&&n>=lo&&n<=hi?n:base;
const tidy=x=>typeof x==='string'?x.normalize('NFC').replace(/[\x00-\x1F\x7F-\x9F\u202A-\u202E\u2066-\u2069]/g,' ').trim():'';
// The whole map: town, beach and woods.
const box=[-1900,-1270,3100,2270];
const lookOf=a=>[[5,-1],[9,-1],[4,-1],[11,-1]].map(([hi,base],i)=>number(Array.isArray(a)?a[i]:base,-1,hi,base));
function poseOf(data,slot){
 const pos=data||{};
 return {x:number(pos.x,box[0],box[2]),y:number(pos.y,box[1],box[3],57),zone:number(pos.zone,-1,5,-1),
  style:number(pos.style,0,4,slot%5),outfit:number(pos.outfit,0,8),look:lookOf(pos.look),face:pos.face===-1?-1:1,
  act:gestures.includes(pos.act)?pos.act:'normal',inside:pos.inside===true,
  buddy:number(pos.buddy,-1,56,-1),glow:pos.glow===true,bx:number(pos.bx,box[0],box[2]),by:number(pos.by,box[1],box[3])};
}
const pace={sunny:1,windy:1,rainy:.88,storm:.8,snowy:.75};
const lap=cycle.reduce((sum,k)=>sum+pace[k],0);
function skyAt(room,now){
 const s=room.sky,step=s.auto?Math.max(0,Math.floor((now-s.from)/SKY_TIME)):0,since=now-s.from-step*SKY_TIME;
 const at=n=>cycle[(s.i+n)%cycle.length],key=step?at(step):s.key,before=step>1?at(step-1):step?s.key:s.before;
 // How far pets have walked: slower in bad weather, so every player sees them in the same spot.
 let elapsed=s.accum+Math.floor(step/cycle.length)*SKY_TIME*lap;
 for(let j=0;j<step%cycle.length;j++)elapsed+=SKY_TIME*pace[j?at(j):s.key];
 elapsed+=Math.max(0,since)*pace[key];
 const rainbow=['rainy','storm'].includes(before)&&['sunny','windy'].includes(key)?Math.max(0,RAINBOW-since):0;
 return {key,auto:s.auto,left:s.auto?SKY_TIME-since:SKY_TIME,next:at(step+1),elapsed,rainbow}
}
const newSky=(key,now,auto,accum=0,before='')=>({i:cycle.indexOf(key),key,from:now,auto,accum,before});
function makeSlot(room){
 for(let slot=0;slot<8;slot++)if(!room.players.some(p=>p.slot===slot))return slot
}
function playRoom(room,poses,data,op,now,token){
 const fail=(status,error)=>({status,body:{error}});
 const joining=op==='create'||op==='join';
 const before=room.players.length;
 room.players=room.players.filter(p=>p.active>now-120000);
 if(!room.players.length&&op!=='create')return fail(410,'This room has closed. Join another room to play.');
 room.messages=room.messages.filter(m=>m.time>now-120000);
 let dirty=before!==room.players.length;
 if(!room.sky){
  room.sky=newSky(!room.public&&skies.includes(data.weather)?data.weather:'sunny',now,room.public||data.auto!==false);
  room.began=now;room.claims={};room.rescues=0;room.serial=0;
  for(const [i,old] of room.players.entries())Object.assign(old,{ref:crypto.randomUUID(),slot:i,pose:poseOf(null,i)});
  dirty=true
 }
 for(const [k,v] of Object.entries(room.claims))if(v.until<=now)delete room.claims[k];
 let player=room.players.find(p=>p.token===token),body={ok:true},position=null;
 if(joining){
  let name=tidy(data.name);
  if(!/^\p{L}{1,12}$/u.test(name))return fail(400,'Pick a nickname with 1–12 letters.');
  if(room.players.length>=8)return fail(409,'This room is full.');
  const taken=n=>room.players.some(m=>m.name.toLowerCase()===n.toLowerCase());
  // Strangers in the public town may share a nickname, so add a letter instead of turning anyone away.
  if(room.public)for(const letter of ['',...'BCDEFGHI']){const n=Array.from(name).slice(0,12-letter.length).join('')+letter;if(!taken(n)){name=n;break}}
  if(taken(name))return fail(409,'That nickname is taken. Pick another one.');
  const slot=makeSlot(room);
  const [x,y]=[[0,57],[-112,57],[112,57],[0,-62],[-110,-62],[110,-62],[0,174],[-101,174]][slot];
  player={name,token,slot,ref:crypto.randomUUID(),joined:room.last,sent:[],active:now,
    pose:poseOf(room.public?{...data.pose,act:'normal'}:{...data.pose,x,y,zone:-1,inside:false,buddy:-1,act:'normal'},slot)};
  room.players.push(player);dirty=true;
  body={name,code:data.code,token,last:room.last};
 }else{
  if(!player)return fail(410,'Your room session ended. Join again to keep playing.');
  if(op==='leave'){
   room.players=room.players.filter(m=>m!==player);
   return {dirty:true,body}
  }
  if(op==='poll'){
   const since=Math.max(player.joined,Number.isSafeInteger(data.last)?data.last:0);
   body={last:room.last,messages:room.messages.filter(m=>m.id>since&&m.token!==token).map(({name,text,emote})=>({name,text,emote}))};
   if(data.pose&&typeof data.pose==='object'){
    const pos=poseOf(data.pose,player.slot);
    const seq=number(data.seq,1,Number.MAX_SAFE_INTEGER,1);
    if(seq>(poses.get(player.ref)?.seq||0)){
     position={ref:player.ref,seq,pose:pos,at:now};
     poses.set(player.ref,position)
    }
   }
  }else if(op==='send'){
   const text=tidy(data.text),emote=tidy(data.emote);
   if(text.length>100||(!text&&!emote)||(emote&&!gestures.includes(emote)))return fail(400,'Send a short message or an emote.');
   player.sent=player.sent.filter(t=>t>now-2000);
   if(player.sent.length>=8)return fail(429,'Please slow down.');
   player.sent.push(now);room.messages.push({id:++room.last,time:now,token:player.token,name:player.name,text,emote});
   room.messages=room.messages.slice(-48);dirty=true;
  }else if(op==='claim'){
   const k=data.key;
   const isPet=typeof k==='string'&&/^pet:\d{1,2}$/.test(k);
   const isFruit=typeof k==='string'&&/^fruit:(-1|[0-5]):\d{1,4}:[0-3]$/.test(k);
   const isPile=typeof k==='string'&&/^pile:\d{1,8}$/.test(k)&&Math.abs(Math.floor((now-room.began)/25000)-Number(k.slice(5)))<=2;
   if(!isPet&&!isFruit&&!isPile)return fail(400,'Unknown item.');
   if(!room.claims[k]){
    if(Object.keys(room.claims).length>=256)return fail(429,'Give the town a moment to catch up.');
    room.claims[k]={until:now+(isPet?11000:isFruit?60000:80000),owner:player.ref,name:player.name};
    if(isPet)room.rescues++;
    dirty=true;body.won=true
   }else body.won=false;
   body.winner=room.claims[k].name;
  }else if(op==='sky'){
   if(room.public)return fail(403,'The sky changes by itself in the public town.');
   if(player!==room.players[0])return fail(403,'The room host controls the weather.');
   if(!skies.includes(data.key)||typeof data.auto!=='boolean')return fail(400,'Pick a weather type.');
   const was=skyAt(room,now);room.sky=newSky(data.key,now,data.auto,was.elapsed,was.key);dirty=true;
  }else return fail(404,'Unknown action.');
  if(dirty||now-player.active>15000){player.active=now;player.pose=poses.get(player.ref)?.pose||player.pose;dirty=true}
 }
 if(dirty)room.serial++;
 if(op!=='send'){
  body.members=room.players.map(m=>m.name);
  body.world={serial:room.serial,now,began:room.began,slot:player.slot,public:!!room.public,host:room.public?'':room.players[0].name,sky:skyAt(room,now),
   rescues:room.rescues,claims:Object.entries(room.claims).map(([k,v])=>[k,v.until,v.name]),
   players:room.players.map(m=>({name:m.name,slot:m.slot,...(poses.get(m.ref)?.pose||m.pose)}))};
 }
 return {dirty,position,body}
}
module.exports={playRoom,newSky};
