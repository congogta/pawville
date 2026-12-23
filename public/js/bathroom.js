// Outdoor accidents are conveyed in dialogue. All changing happens inside a home.
let trip=null,nextBreak=32,turnToGo=0;
const accidentLines=['Oops! I pooped my pants!','Uh-oh! I need fresh clothes.','I had an accident! Time to change.'];
function cancelTrip(){
 // Returning early after stepping inside counts. A canceled walk to the door does not.
 if(trip?.inside&&trip.outfits===S.outfits){
  const slot=trip.who===player?0:trip.who.b;
  const current=S.outfits[slot];
  S.outfits[slot]=current===0?1+slot:current%8+1;
  if(slot===0)$('#avatar').replaceChildren(portrait('kid',S.style));
  save()
 }
 if(trip){trip.who.speed=0;trip.who.tx=trip.who.x;trip.who.ty=trip.who.y}
 trip=null;nextBreak=time+43+Math.random()*42
}
function startBreak(who,accident){
 if(trip||victory||catching)return false;
 const doors=map.props.filter(o=>o.k==='house').map(h=>({x:h.x,y:h.y+28})).sort((a,b)=>dist(who,a)-dist(who,b));
 const dest=doors.find(p=>valid(p.x,p.y));
 if(!dest)return false;
 if(who===player){wake();stopWalk()}
 trip={who,accident,dest,start:time,walkAt:time+(accident?2.65:.45),inside:0,route:route(who,dest),phase:-1};
 const msg=accident?accidentLines[turnToGo%3]:'Time for a bathroom break!';
 if(accident)turnToGo++;
 pop(who,msg,accident?2.7:1.5);
 return true
}
function bathroom(){
 closePanel();if(trip?.who===player)return;
 cancelTrip();startBreak(player,false)
}
function updateTrip(dt){
 if(!trip){
  if(mission||offer||event||!playing){nextBreak=Math.max(nextBreak,time+12);return}
  if(time<nextBreak||autowalk||keys.size||activePlay||victory||messages.length)return;
  const group=yard<0?pals:host?[host]:[];
  const local=group.filter(a=>visible(a,-35)&&a.until<time&&dist(player,a)>105);
  const who=turnToGo%3===1||!local.length?player:pick(local);
  if(!startBreak(who,true))nextBreak=time+8;
  return
 }
 const a=trip,p=a.who;
 if(a.inside){
  const elapsed=time-a.inside;
  if(elapsed>4){
   cancelTrip();cheer(p,'wave',1.4);pop(p,a.accident?'All changed and clean!':'Fresh outfit, clean hands!',2.1);
   p.next=time+2
  }else{
   const phase=elapsed<1.75?0:elapsed<2.65?1:2;
   if(phase!==a.phase){
    a.phase=phase;
    if(phase===1&&visible(p))sound('wash')
   }
  }
  return
 }
 p.speed=0;
 if(time<a.walkAt)return;
 const next=a.route[0];
 if(dist(p,a.dest)<16){
  a.inside=time;a.outfits=S.outfits;messages=messages.filter(m=>m.p!==p);return
 }
 if(!next||time-a.walkAt>12/(S.weather==='windy'?.78:weatherPace[S.weather])){cancelTrip();return}
 move(p,next.x-p.x,next.y-p.y,dt*(p===player?267:190));if(dist(p,next)<5)a.route.shift()
}
function showDoor(){
 const a=trip;
 if(!a?.inside)return;
 const state=[a.accident?'Changing clothes…':'Poop break…','Flushing…','Washing hands…'][Math.max(a.phase,0)];
 const c=ctx;c.save();c.translate(a.dest.x,a.dest.y-91);
 c.font='700 18px Fredoka, sans-serif';c.textAlign='center';c.textBaseline='middle';
 const width=c.measureText(state).width+36;
 c.beginPath();c.roundRect(-width/2,-22,width,52,17);c.fillStyle='#fffae9';c.fill();c.strokeStyle='#5a3626';c.lineWidth=3;c.stroke();
 c.fillStyle='#593423';c.fillText(state,0,-3);c.fillStyle='#e9c492';c.fillRect(-width/2+16,13,width-32,6);c.fillStyle='#39b780';c.fillRect(-width/2+16,13,(width-32)*Math.min(1,(time-a.inside)/4),6);
 c.restore()
}
