const messes=new Map();
function currentPiles(){
 if(coop.active&&yard<0)return coop.piles;
 const key=yard<0?'city':(host?'neighbor':'home')+yard;
 if(!messes.has(key))messes.set(key,[]);
 return messes.get(key)
}
let nextPoop=12,priorDog=null;
function leavePile(dog){
 if(kindOf(dog.b)!==0||dog.respawn||dog===activePlay?.p||dog===catching||dog===victory?.p)return false;
 const piles=currentPiles();
 if(piles.length>=6||piles.some(p=>dist(dog,p)<138))return false;
 for(const [dx,dy]of [[-dog.face*58,14],[-dog.face*58,37],[0,63]]){
  const p={x:dog.x+dx,y:dog.y+dy,born:time};
  if(!valid(p.x,p.y,6)||dist(player,p)<88||!clearLine(dog,p))continue;
  piles.push(p);priorDog=dog;
  pop(dog,sayNext('oops',['Oops! A little help?','Can you pick that up?','I left a little mess!','Poop patrol, please!']),2.6);
  dog.tx=dog.x;dog.ty=dog.y;dog.next=time+1.4;
  if(S.cleaned===0)toast('Tap the poop to clean up for 10 XP!','star',3300);
  return true
 }
 return false
}
function updatePiles(){
 if(!(coop.active&&yard<0)&&time>=nextPoop&&!catching&&!victory&&!activePlay){
  const dogs=(yard<0?[...strays,...(buddy?[buddy]:[])]:petsHere).filter(d=>{
   const x=(d.x-camera.x)*zoom,y=(d.y-camera.y)*zoom;
   return kindOf(d.b)===0&&!d.respawn&&Math.abs(x)<W*.4&&Math.abs(y)<H*.34
  }).sort((a,b)=>(a===priorDog)-(b===priorDog)||dist(a,player)-dist(b,player));
  const made=dogs.some(leavePile);
  nextPoop=time+(made?27+Math.random()*23:2.2)
 }
 const list=currentPiles();
 for(let i=list.length-1;i>=0;i--){
  let p=list[i];if(dist(player,p)>53||!clearLine(player,p))continue;
  list.splice(i,1);
  const earned=()=>{S.cleaned++;progress(10);sound('coin');spark(p.x,p.y-12);toast('Spotless! +10 XP','star')};
  if(coop.active&&p.key)coop.take(p.key,earned);else earned();
  if(autowalk?.p===p)stopWalk()
 }
}
function tryPickup(p){
 const a=currentPiles().find(q=>Math.abs(p.x-q.x)<39&&p.y>q.y-55&&p.y<q.y+21);
 if(!a)return false;
 goto(a,'cleanup');return true
}
function nearestPile(){
 const a=currentPiles().slice().sort((a,b)=>dist(player,a)-dist(player,b))[0];
 if(a)goto(a,'cleanup');else toast('All clean for now!','check')
}
function drawPiles(){
 const c=ctx;
 for(let p of currentPiles()){
  if(!visible(p,80))continue;
  c.save();c.translate(p.x,p.y);
  const size=Math.min(1,Math.max(.01,(time-p.born)*5))*Math.max(1,.78/zoom);
  c.scale(size,size);oval(0,0,23,6,'#71382542');
  const poop='M-16 -1C-28 -1 -27 -16 -15 -17Q-20 -26 -7 -29Q0 -31 -4 -40Q9 -38 11 -28Q22 -26 16 -16C27 -14 26 -1 15 -1Z';
  shape(poop,'#a76332','#fff9df',8);shape(poop,'#ae663c','#5c3623',3);
  shape('M-15 -17Q-9 -13 8 -15 M-7 -29Q-4 -25 10 -28',null,'#703e28',2.8);
  shape('M-18 -9Q-16 -12 -10 -11M-10 -22L-6 -22',null,'#eaa774',3);
  for(let i of [-1,1]){c.save();c.translate(24*i,-29+6*i);const u=.75+.24*Math.sin(time*4+i);c.scale(u,u);shape('M0 -10L3 -3L9 0L3 3L0 10L-3 3L-9 0L-3 -3Z','#ffd23b','#fff',2.7);c.restore()}
  c.restore()
 }
}
