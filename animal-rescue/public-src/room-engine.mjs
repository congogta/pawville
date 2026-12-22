// Run the same room rules in the local Friends server and the hosted Worker.
// Only game state explicitly listed below is shared. Wallets and saves stay on-device.
const skies=['sunny','windy','rainy','storm','snowy'];
const gestures=['wave','dance','cheer','love'];
const number=(n,lo,hi,base=0)=>Number.isInteger(n)&&n>=lo&&n<=hi?n:base;
const tidy=x=>typeof x==='string'?x.normalize('NFC').replace(/[\x00-\x1F\x7F-\x9F\u202A-\u202E\u2066-\u2069]/g,' ').trim():'';
function poseOf(data,slot){
 const pos=data||{};
 return {x:number(pos.x,-1650,1650),y:number(pos.y,-1045,1045,57),zone:number(pos.zone,-1,3,-1),
  style:number(pos.style,0,4,slot%5),outfit:number(pos.outfit,0,8),face:pos.face===-1?-1:1,
  act:gestures.includes(pos.act)?pos.act:'normal',inside:pos.inside===true,
  buddy:number(pos.buddy,-1,49,-1),bx:number(pos.bx,-1650,1650),by:number(pos.by,-1045,1045)};
}
const pace={sunny:1,windy:1,rainy:.88,storm:.8,snowy:.75};
function skyAt(room,now){
 const s=room.sky;
 const duration=90000;
 let step=s.auto?Math.max(0,Math.floor((now-s.from)/duration)):0;
 const i=(skies.indexOf(s.key)+step)%skies.length;
 let elapsed=s.accum+Math.floor(step/skies.length)*duration*4.43;
 for(let j=0;j<step%skies.length;j++)elapsed+=duration*pace[skies[(skies.indexOf(s.key)+j)%skies.length]];
 elapsed+=Math.max(0,now-s.from-step*duration)*pace[skies[i]];
 return {key:skies[i],auto:s.auto,left:s.auto?duration-(now-s.from)%duration:duration,next:skies[(i+1)%skies.length],elapsed}
}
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
  room.sky={key:skies.includes(data.weather)?data.weather:'sunny',from:now,accum:0,auto:data.auto!==false};
  room.began=now;room.claims={};room.rescues=0;room.serial=0;
  for(const [i,old] of room.players.entries())Object.assign(old,{ref:crypto.randomUUID(),slot:i,pose:poseOf(null,i)});
  dirty=true
 }
 for(const [k,v] of Object.entries(room.claims))if(v.until<=now)delete room.claims[k];
 let player=room.players.find(p=>p.token===token),body={ok:true},position=null;
 if(joining){
  const name=tidy(data.name);
  if(!/^\p{L}{1,12}$/u.test(name))return fail(400,'Pick a nickname with 1–12 letters.');
  if(room.players.length>=8)return fail(409,'This room is full.');
  if(room.players.some(m=>m.name.toLowerCase()===name.toLowerCase()))return fail(409,'That nickname is taken. Pick another one.');
  const slot=makeSlot(room);
  const [x,y]=[[0,57],[-112,57],[112,57],[0,-62],[-110,-62],[110,-62],[0,174],[-101,174]][slot];
  player={name,token,slot,ref:crypto.randomUUID(),joined:room.last,sent:[],active:now,
    pose:poseOf({...data.pose,x,y,zone:-1,inside:false,buddy:-1,act:'normal'},slot)};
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
   const isPet=typeof k==='string'&&/^pet:(?:[0-9]|[1-4][0-9])$/.test(k);
   const isFruit=typeof k==='string'&&/^fruit:(-1|[0-3]):\d{1,4}:[0-3]$/.test(k);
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
   if(player!==room.players[0])return fail(403,'The room host controls the weather.');
   if(!skies.includes(data.key)||typeof data.auto!=='boolean')return fail(400,'Pick a weather type.');
   room.sky={from:now,key:data.key,auto:data.auto,accum:skyAt(room,now).elapsed};dirty=true;
  }else return fail(404,'Unknown action.');
  if(dirty||now-player.active>15000){player.active=now;player.pose=poses.get(player.ref)?.pose||player.pose;dirty=true}
 }
 if(dirty)room.serial++;
 if(op!=='send'){
  body.members=room.players.map(m=>m.name);
  body.world={serial:room.serial,now,began:room.began,slot:player.slot,host:room.players[0].name,sky:skyAt(room,now),
   rescues:room.rescues,claims:Object.entries(room.claims).map(([k,v])=>[k,v.until,v.name]),
   players:room.players.map(m=>({name:m.name,slot:m.slot,...(poses.get(m.ref)?.pose||m.pose)}))};
 }
 return {dirty,position,body}
}
export default playRoom;
