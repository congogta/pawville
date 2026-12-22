// Only a room's invited players can join. No public list or shared town chat.
const lifetime=120000, alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const makeCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),v=>alphabet[v%32]).join('');
const clean=value=>typeof value==='string'?value.normalize('NFC').replace(/[\x00-\x1F\x7F-\x9F\u202A-\u202E\u2066-\u2069]/g,' ').trim():'';
const json=(body,status=200)=>Response.json(body,{status,headers:{'cache-control':'no-store'}});
const error=(msg,status=400)=>json({error:msg},status);
const tries=new Map();
const bytes=new TextEncoder();
const encode=arr=>btoa(String.fromCharCode(...arr));
const decode=value=>Uint8Array.from(atob(value),s=>s.charCodeAt(0));
const digest=async str=>new Uint8Array(await crypto.subtle.digest('SHA-256',bytes.encode(str)));
async function roomOp(req,db,op){
 if(!db)return error('Rooms are unavailable. Try again later.',503);
 if(req.method!=='POST'||req.headers.get('x-room-client')!=='1'||!/^application\/json\b/i.test(req.headers.get('content-type')||'')||!['same-origin','none',null].includes(req.headers.get('sec-fetch-site')))return error('Open this game to chat.',403);
 const origin=req.headers.get('origin');
 if(origin&&new URL(req.url).host!==new URL(origin).host)return error('Please rejoin from Animal Rescue.',403);
 if(+req.headers.get('content-length')>2048)return error('Message too long.',413);
 const raw=await req.text();
 if(raw.length>2048)return error('Message too long.',413);
 let data;try{data=JSON.parse(raw)}catch{return error('Invalid message.')}
 if(!data||typeof data!=='object')return error('Invalid message.');
 const now=Date.now(),joining=op==='join'||op==='create';
 const name=clean(data.name);
 if(joining){
  if(!/^\p{L}{1,12}$/u.test(name))return error('Pick a nickname with 1–12 letters.');
  const ip=req.headers.get('cf-connecting-ip')||'anonymous';
  if(tries.size>3000)tries.clear();
  const usage=tries.get(ip)||{at:now,count:0};
  if(now-usage.at>60000){usage.at=now;usage.count=0}
  tries.set(ip,usage);
  if(++usage.count>60)return error('Take a short break before joining another room.',429);
  await db.prepare('DELETE FROM paw_rooms WHERE expires <= ?').bind(now).run();
 }
 const code=op==='create'?makeCode():data.code;
 if(typeof code!=='string'||!/^[A-HJ-NP-Z2-9]{8}$/.test(code))return error('Check the room code.');
 // Keep invitation codes and message text out of database rows.
 const id=encode(await digest('room/'+code));
 const key=await crypto.subtle.importKey('raw',await digest('chat/'+code),'AES-GCM',false,['encrypt','decrypt']);
 async function seal(room){
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const sealed=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,bytes.encode(JSON.stringify(room)));
  return encode(iv)+encode(new Uint8Array(sealed));
 }
 async function open(data){
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(data.slice(0,16))},key,decode(data.slice(16)));
  return JSON.parse(new TextDecoder().decode(plain));
 }
 const token=joining?crypto.randomUUID():data.token;
 if(typeof token!=='string'||token.length!==36)return error('Please join again.',410);
 for(let pass=0;pass<10;pass++){
  // A separate, short-lived row per avatar avoids writing the shared document
  // on each movement. Only the authenticated member's own pose can be updated.
  const rows=op==='create'?[]:(await db.prepare('SELECT id,revision,content FROM paw_rooms WHERE id>=? AND id<? AND expires>?').bind(id,id+';',now).all()).results;
  const row=rows.find(r=>r.id===id);
  if(!row&&op!=='create')return error('Check the room code. The room may have closed.',op==='join'?404:410);
  const room=row?await open(row.content):{players:[],messages:[],last:0};
  const poses=new Map();
  await Promise.all(rows.filter(r=>r.id!==id).map(async r=>{const v=await open(r.content);poses.set(v.ref,v)}));
  const {body,status,dirty,position}=playRoom(room,poses,{...data,code},op,now,token);
  if(status)return json(body,status);
  if(position){
   const key=id+':'+position.ref;
   await db.prepare('INSERT INTO paw_rooms (id,revision,expires,content) VALUES (?,?,?,?) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision,expires=excluded.expires,content=excluded.content WHERE excluded.revision>paw_rooms.revision').bind(key,position.seq,now+lifetime,await seal(position)).run()
  }
  if(!dirty)return json(body);
  let write;
  if(!row)write=db.prepare('INSERT OR IGNORE INTO paw_rooms (id,revision,expires,content) VALUES (?,1,?,?)').bind(id,now+lifetime,await seal(room));
  else if(!room.players.length)write=db.prepare('DELETE FROM paw_rooms WHERE id=? AND revision=?').bind(id,row.revision);
  else write=db.prepare('UPDATE paw_rooms SET content=?,expires=?,revision=revision+1 WHERE id=? AND revision=?').bind(await seal(room),now+lifetime,id,row.revision);
  if((await write.run()).meta.changes===1)return json(body);
 }
 return error('Try again in a moment.',409);
}
export default {
 async fetch(req,env){
  const path=new URL(req.url).pathname;
  const route=/^\/rooms\/(create|join|poll|send|leave|claim|sky)$/.exec(path);
  if(route){try{return await roomOp(req,env.DB,route[1])}catch{return error('Rooms are temporarily unavailable.',503)}}
  if(!['GET','HEAD'].includes(req.method))return new Response('Method not allowed',{status:405});
  const head=req.method==='HEAD';
  if(path==='/'||path==='/index.html')return new Response(head?null:page,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
  const filename=path.slice(1);
  if(Object.hasOwn(downloads,filename))return new Response(head?null:decode(downloads[filename]),{headers:{
   'Content-Type':'application/zip',
   'Content-Disposition':'attachment; filename="'+filename+'"',
   'Cache-Control':'no-cache',
   'X-Content-Type-Options':'nosniff'
  }});
  return new Response('Page not found',{status:404});
 }
};
