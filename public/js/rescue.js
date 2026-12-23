/* ---------- Rescue calls, stars, streaks, events, gear and races ---------- */
const kindKeys=['dog','cat','rabbit','guinea','hamster','ferret','bird','turtle','frog','axolotl','penguin','fox','hedgehog','redpanda','capybara','crab','unicorn'];
const perks={
 dog:['Super sniffer','Rescue calls give you 8 more seconds.'],cat:['Lucky paws','Twice as many golden pets turn up.'],
 rabbit:['Bunny hop','You jump higher and run 6% faster.'],guinea:['Best friend','Care jobs pay 50% more.'],
 hamster:['Cheeky saver','Fruit sells for double.'],ferret:['Treasure hunter','Finds coins while you walk.'],
 bird:['Lookout','Points the way to a breed you haven’t met.'],turtle:['Patient pal','Your catch streak lasts twice as long.'],
 frog:['Rain lover','Rain and storms never slow you down.'],axolotl:['Healer','Mistakes on a call cost no time.'],
 penguin:['Snow slider','Snow never slows you down and you dash further.'],fox:['Zoomies','Dash recharges twice as fast.'],
 hedgehog:['Night pal','Rescues at night pay 50% more.'],redpanda:['Party animal','Balloons and presents pay double.'],
 capybara:['Chill friend','Pets run away more slowly.'],crab:['Long reach','Your net reaches further.'],
 unicorn:['Pure magic','Every rescue pays 30% more.']
};
const perkOf=b=>perks[kindKeys[kindOf(b)]];
const perk=k=>S.buddy>=0&&kindKeys[kindOf(S.buddy)]===k;
const gear=[
 {id:'net',icon:'net',name:'Big net',price:600,text:'Catch pets from further away.'},
 {id:'springs',icon:'spring',name:'Spring shoes',price:700,text:'Jump much higher.'},
 {id:'boots',icon:'boots',name:'Speedy boots',price:900,text:'Run 12% faster.'},
 {id:'rope',icon:'rope',name:'Rescue rope',price:1200,text:'Climbing and pulling get easier on calls.'},
 {id:'watch',icon:'watch',name:'Rescue watch',price:1800,text:'20% more time on every call.'},
 {id:'scooter',icon:'scooter',name:'Rescue scooter',price:3000,text:'Zip around town 30% faster.'},
 {id:'rainbow',icon:'net',name:'Rainbow net',price:5000,text:'The longest reach. Catches pay 15% more.'},
 {id:'cape',icon:'cape',name:'Hero cape',price:12000,text:'Dash twice as far. And you get to wear a cape!'}
];
const has=id=>S.gear.includes(id);
const ranks=[[0,'Rookie'],[3,'Helper'],[9,'Scout'],[18,'Ranger'],[30,'Medic'],[45,'Captain'],[65,'Hero'],[90,'Superhero'],[125,'Legend']];
const rankOf=n=>ranks.findLastIndex(r=>n>=r[0]);
const badges=[
 ['First call','Answer a rescue call','calls',1,100],['Life saver','Answer 10 calls','calls',10,600],['Town hero','Answer 50 calls','calls',50,3000],
 ['Quick thinker','Get 3 stars on 5 calls','perfect',5,500],['Super team','Finish 3 super rescues','supers',3,1200],['Night shift','Finish 5 calls at night','nights',5,700],
 ['Golden touch','Catch a golden pet','golds',1,200],['Gold rush','Catch 10 golden pets','golds',10,1500],
 ['On a roll','Reach a 5-catch streak','combo',5,250],['Unstoppable','Reach a 12-catch streak','combo',12,1200],
 ['Pop star','Pop 25 balloons','balloons',25,500],['Present hunter','Open 15 presents','gifts',15,500],
 ['Racer','Win a pet race','wins',1,300],['Champion','Win the Star Cup','champion',1,3000],
 ['Big family','Meet 10 breeds','pets',10,400],['Full house','Meet 25 breeds','pets',25,1500],['Good neighbor','Help 10 neighbors','favors',10,800],['Explorer','Visit the beach and the woods','places',2,250],['Dressed to impress','Own 5 hats','hats',5,1500],
 ['Every last one','Meet all '+breeds.length+' breeds','pets',breeds.length,10000]
];
const count=k=>Array.isArray(S[k])?S[k].length:S[k];
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const span=(a,b)=>a+Math.random()*(b-a);
const nightAt=()=>{const q=((coop?.active?coop.seconds:S.clock)%dayLength)/dayLength;return clamp(Math.min((q-.62)/.05,(1-q)/.05),0,1)};
const dayLength=330;

/* Moving: jump, dash, scooter and holding a finger down to steer. */
Object.assign(player,{z:0,vz:0,squash:1});
let dashEnd=0,dashReady=0,steer=null,combo={n:0,end:0},rainbowEnd=0;
const reach=()=>121+(has('rainbow')?120:has('net')?55:0)+(perk('crab')?45:0);
const riding=()=>yard<0&&S.ride&&has('scooter')&&!mission?.game&&!trip;
function hurry(){
 return (riding()?1.3:1)*(has('boots')?1.12:1)*(perk('rabbit')?1.06:1)*(time<dashEnd?2.25:1)
}
function jump(){
 if(player.z>0||player.climb||trip?.who===player&&trip.inside||victory)return;
 wake();player.vz=470*(has('springs')?1.3:1)*(perk('rabbit')?1.14:1);player.z=.1;player.squash=1.2;
 SND.play('jump');FX.dust(player.x,player.y,5)
}
function dash(){
 if(time<dashReady||player.climb||victory)return;
 wake();dashEnd=time+.3*(has('cape')?2:1)*(perk('penguin')?1.4:1);dashReady=dashEnd+(perk('fox')?.5:1.1);
 SND.play('dash');FX.dust(player.x,player.y,8);moveButtons()
}
let tossed=null;
function toss(){
 if(!S.treats){toast('No treats left. Get more at Rescue HQ.','treat');return}
 const own=mission?.stage.pet,far=p=>dist(p,player)>400;
 let p=mission&&['runaway'].includes(mission.stage.type)&&!far(own)?own:event?.p&&!far(event.p)?event.p:coop.active?null:targetDog();
 if(yard>=0||!p||far(p)){toast(coop.active?'Save your treats for runaways and golden guests.':'Get closer to a loose pet, then toss a treat.','treat');return}
 wake();S.treats--;save();moveButtons();SND.play('toss');cheer(player,'wave',.5);
 tossed={x:player.x,y:player.y,p,at:time}
}
function moveButtons(){
 $('#treats').textContent=S.treats;$('#dash').style.setProperty('--wait',Math.max(0,dashReady-time).toFixed(2)+'s');
 if(dashReady>time){$('#dash').classList.remove('cool');void $('#dash').offsetWidth;$('#dash').classList.add('cool')}
}
canvas.addEventListener('pointerdown',e=>{steer={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,at:performance.now(),ground:autowalk?.kind==='walk'};try{canvas.setPointerCapture(e.pointerId)}catch{}});
addEventListener('pointermove',e=>{if(steer?.id===e.pointerId){steer.x=e.clientX;steer.y=e.clientY}});
for(const type of ['pointerup','pointercancel','blur'])addEventListener(type,()=>{if(steer?.on)stopWalk();steer=null});
function steering(){
 if(!steer||victory||mission?.game)return null;
 if(!steer.on){
  const held=performance.now()-steer.at,moved=Math.hypot(steer.x-steer.sx,steer.y-steer.sy);
  if(!(moved>20&&held>130)&&!(held>420&&steer.ground))return null;
  steer.on=true;if(trip?.who===player)cancelTrip();stopWalk()
 }
 const q=screen(steer.x,steer.y),x=q.x-player.x,y=q.y-player.y+38;
 return Math.hypot(x,y)>30?{x:x*4,y:y*4}:null
}

/* Rewards, streaks and badges. */
function bump(key,n=1){S[key]+=n;checkBadges()}
function checkBadges(quietly=false){
 for(const [i,[name,,key,need,pay]] of badges.entries()){
  if(S.badges.includes(i)||count(key)<need)continue;
  S.badges.push(i);if(quietly)continue;credit(pay);SND.play('quest');
  reveal({ribbon:'New badge',icon:'medal',title:name,text:badges[i][1],pay})
 }
}
function bonus(){return (perk('unicorn')?1.3:1)*(nightAt()>.5?perk('hedgehog')?1.75:1.25:1)}
const streakPay=()=>1+Math.min(10,combo.n-1)*.05;
function streak(p){
 combo.n=time<combo.end?combo.n+1:1;combo.end=time+(perk('turtle')?60:30);
 if(combo.n>S.combo){S.combo=combo.n;checkBadges()}
 const words=['Got it!','Nice!','Great!','Super!','Amazing!','Fantastic!','Unstoppable!'];
 FX.word(words[Math.min(words.length-1,combo.n-1)],p.x,p.y-128,FX.CONFETTI[combo.n%6],1.1+Math.min(.5,combo.n*.05));
 return streakPay()
}
function awardRescue(p){
 const gold=!!p.gold,shiny=gold&&!pet(p.b)?.gold;p.gold=false;tracked=null;if(gold)S.golds++;
 const times=streak(p),{first,pay}=rescue(p.b,times*(gold?4:1)*(has('rainbow')?1.15:1)*bonus());
 spark(p.x,p.y-45);FX.confetti(p.x,p.y-60,gold?40:16);FX.ring(p.x,p.y,80,gold?'#ffd23f':'#fff');SND.play(first||gold?'newpet':'catch');voice(p.b);
 FX.float(p.x,p.y-60,pay?'+'+cash(pay):'Wallet full','#ffe05a');
 if(gold&&pet(p.b))pet(p.b).gold=true;
 if(gold&&!first){reveal({ribbon:'Golden catch',b:p.b,gold,title:'Golden '+breeds[p.b]+'!',text:shiny?nameOf(p.b)+' is golden now! Care jobs pay double.':'Golden pets pay four times more.',pay})
 }
 favorDone(p.b);
 if(first)meetFriend(p.b,pay,gold);
 checkBadges();save();comboChip()
}
function meetFriend(b,pay,gold){
 reveal({ribbon:'New friend',b,gold,title:nameOf(b),text:breeds[b]+' • '+S.pets.length+' of '+breeds.length+' breeds',pay});
 const k=kindOf(b),kin=species[k];
 if(kin.ids.every(b=>pet(b))&&!S.sets.includes(k)){
  S.sets.push(k);const prize=150*kin.breeds.length+250;credit(prize);
  reveal({ribbon:'Set complete',b,title:'All the '+kin.label.toLowerCase()+'!',text:'You’ve met every one.',pay:prize})
 }
}
const voice=b=>SND.voice(kindKeys[kindOf(b)]==='guinea'?'guineapig':kindKeys[kindOf(b)]);

// Cards that pop up over the game for a moment. Tap one to send it away.
const cards=[];let cardTimer=0,cardOpen=false;
function reveal(card){cards.push(card);if(!cardOpen)nextCard()}
function nextCard(){
 clearTimeout(cardTimer);const el=$('#reveal'),card=cards.shift();
 document.body.classList.toggle('carded',!!card);
 if(!card){cardOpen=false;el.hidden=true;hud();return}
 cardOpen=true;el.hidden=false;
 el.innerHTML='<div class="face"></div><div class="detail"><b class="ribbon">'+esc(card.ribbon)+'</b><h2>'+esc(card.title)+'</h2>'+(card.text?'<p>'+esc(card.text)+'</p>':'')+'</div>'+
  (card.stars||card.pay?'<div class="prize">'+(card.stars?'<div class="stars">'+[1,2,3].map(n=>'<i class="'+(n<=card.stars?'lit':'')+'" style="--n:'+n+'">'+ico('star',22)+'</i>').join('')+'</div>':'')+(card.pay?'<h3 class="green">+'+cash(card.pay)+'</h3>':'')+'</div>':'');
 $('#reveal .face').append(card.b>=0?portrait(card.gold?'gold':'dog',card.b,'happy'):Object.assign(document.createElement('div'),{innerHTML:ico(card.icon||'medal',42)}));
 // Short and small, so the next chase is never hidden. A queue of cards moves faster.
 const show=cards.length?1500:card.time||2200;
 el.style.animation='none';void el.offsetWidth;el.style.animation='';el.style.setProperty('--show',show+'ms');
 cardTimer=setTimeout(nextCard,show)
}
function comboChip(){
 const el=$('#combo'),on=combo.n>1&&time<combo.end;el.hidden=!on;if(!on)return;
 el.innerHTML='<b>'+combo.n+' in a row</b><span>+'+Math.round((streakPay()-1)*100)+'% cash</span><div class="meter"><div style="width:'+clamp((combo.end-time)/(perk('turtle')?60:30)*100,0,100)+'%"></div></div>'
}

/* Rescue calls. A call has one stage, or two or three for a super rescue. */
let mission=null,offer=null,nextCall=Infinity;
const extraNames=['Ziggy','Pickles','Tofu','Clover','Pogo','Button','Jelly','Comet','Pudding','Socks','Twix','Fern','Ollie','Peanut','Daisy','Rocket','Muffin','Willow','Bingo','Cricket'];
const callTypes={
 tree:{icon:'net',title:'Stuck in a tree!',kinds:[1,4,5,6,8,13],time:19,say:['Up here!','It’s so high!','I can’t get down!'],call:p=>p+' climbed too high and can’t get down!',go:'Climb'},
 pool:{icon:'wash',title:'Fell in the pool!',kinds:[0,1,2,3,4,5,11,12],time:17,say:['Glub! Help!','I’m all wet!','Throw me something!'],call:p=>p+' fell in the pool and can’t climb out!',go:'Throw'},
 mud:{icon:'rope',title:'Stuck in the mud!',kinds:[0,2,3,7,9,10,12,14,15,16],time:16,say:['I’m stuck!','Squelch!','A little pull, please?'],call:p=>p+' is stuck in the mud. Bring some muscle!',go:'Pull'},
 litter:{icon:'paw',title:'Five lost babies!',kinds:[0,1,2,3,4,5,7,8,10,11,12],time:34,say:['Peep!','Mama?','Over here!'],call:(p,k)=>'Five baby '+k+' wandered off! Can you round them up?',go:'Find'},
 runaway:{icon:'dash',title:'Runaway pet!',kinds:[0,1,2,5,6,11,15,16],time:34,say:['Can’t catch me!','Zoom!','Wheee!'],call:p=>p+' slipped out of the gate and is running wild!',go:'Catch'},
 lost:{icon:'heart',title:'Lost and scared',kinds:[0,1,2,3,4,6,7,9,10,13,14,16],time:22,say:['Is anybody there?','I want to go home.','I’m lost.'],call:p=>p+' is lost and scared. Bring them back to Rescue HQ!',go:'Comfort'},
 hide:{icon:'pin',title:'Hide and seek!',kinds:[1,2,3,4,5,8,9,12,13,15],time:32,say:['Shh!'],call:p=>p+' is hiding somewhere nearby. Follow the paw meter!',go:'Search'},
 sea:{icon:'wash',title:'Drifting out to sea!',kinds:[0,1,3,4,7,10,14,15],time:18,say:['The beach is getting smaller!','Row, row, row!','Throw me something!'],call:p=>p+' is drifting out to sea on a rubber ring!',go:'Throw'},
 log:{icon:'rope',title:'Stuck in a hollow log!',kinds:[2,3,4,5,11,12,13],time:17,say:['It looked bigger from outside!','My tummy is stuck!','Pull, please!'],call:p=>p+' crawled into a hollow log and got stuck!',go:'Pull'}
};
const firstCalls=['tree','litter','runaway','mud','hide','lost','pool','sea','log'];
const hqDoor={x:374,y:-68};
const onTheWay=['On it!','Rescue team, go!','Hold on, little one!','I’m coming!','Let’s roll!'];

// The clock would cover anything further up than this.
const topEdge=-760;
function homesNear(min,max){
 const all=[...strays.map(p=>({x:p.ox,y:p.oy})),...pals.map(p=>({x:p.ox,y:p.oy}))].filter(p=>dist(p,hqDoor)>240&&p.y>topEdge);
 const near=all.filter(p=>{const d=dist(p,player);return d>min&&d<max});
 return near.length?near:all.sort((a,b)=>Math.abs(dist(a,player)-min)-Math.abs(dist(b,player)-min)).slice(0,6)
}
const dryLand=(x,y)=>x<1900||x<Scenery.shore(y)-40;
function reachable(p,slack=40){const way=route(player,p),end=way.at(-1);return !!end&&dist(end,p)<slack}
function treeSites(){
 return city.props.filter(p=>p.k==='tree'&&Math.abs(p.x)<1500&&p.y>topEdge&&(p.y<960||p.y>1420&&p.y<1990)&&p.s<1.35).map(p=>({x:p.x,y:p.y+27,prop:p})).filter(p=>valid(p.x,p.y,2))
}
function poolSites(){
 return city.props.filter(p=>p.k==='pool').map(p=>{
  const s=[[0,27],[-168*p.s,-34],[168*p.s,-34],[0,-132*p.s]].map(([x,y])=>({x:p.x+x,y:p.y+y,prop:p})).find(q=>valid(q.x,q.y,3));return s
 }).filter(Boolean)
}
// Spots where a pet can drift off the beach, and hollow logs in the woods.
function seaSites(){return Array.from({length:14},(_,i)=>{const y=-820+i*205;return {x:Scenery.shore(y)-6,y,prop:{x:Scenery.shore(y)+128,y,s:1}}}).filter(p=>valid(p.x,p.y,4))}
function logSites(){return city.props.filter(p=>p.k==='log').map(p=>({x:p.x+136*p.s,y:p.y+4,prop:p})).filter(p=>valid(p.x,p.y,3))}
function chooseBreed(type){
 const rainbow=time<rainbowEnd;
 if(rainbow&&!pet(49)&&['runaway','lost','mud'].includes(type))return 49;
 const pool=[];
 for(const k of callTypes[type].kinds){
  if(k===16&&!(rainbow||Math.random()<.06))continue;
  species[k].ids.forEach(b=>{const w=pet(b)?1:callOnly(b)?7:3;for(let n=0;n<w;n++)pool.push(b)})
 }
 return pick(pool)
}
function makeOffer(){
 const n=S.calls,big=n>=5&&n%5===0&&S.lastSuper!==n;
 let type=n<firstCalls.length?firstCalls[n]:pick(Object.keys(callTypes));
 if(time<rainbowEnd&&!pet(49))type='runaway';
 let stages=[type];
 if(big)stages=[...pick([['hide','runaway'],['tree','lost'],['mud','runaway'],['hide','tree'],['pool','lost'],['sea','runaway'],['log','lost']]),...(rankOf(S.stars)>3?['litter']:[])];
 let b=n===0&&!pet(13)?13:chooseBreed(stages[0]);
 if(big){const rare=wild.filter(w=>w.call&&!pet(w.i)&&(!w.legend||rankOf(S.stars)>4)).map(w=>w.i);if(rare.length)b=pick(rare)}
 const name=pet(b)?pick(extraNames):nameOf(b);
 return {stages,b,name,big,who:n===0?0:1+Math.floor(Math.random()*4),end:time+18}
}
function ring(now=false){
 if(mission||yard>=0||offer)return;
 offer=makeOffer();
 if(cardOpen){cards.length=0;nextCard()}
 if(now){answer();return}
 SND.play('ring');alarm();
 const o=offer,el=$('#call'),kind=species[kindOf(o.b)].label.toLowerCase(),t=callTypes[o.stages[0]];
 el.innerHTML='<div class="who">'+pic('dog',o.b)+'</div><div class="detail"><h3>'+(o.big?'Super rescue!':'Rescue call!')+'</h3><p>'+(o.who?'<b>'+kids[o.who]+':</b> ':'<b>Jo:</b> ')+esc(o.big?o.name+' needs the whole team. This is a big one!':t.call(o.name,kind))+'</p><div class="row">'+btn('answer',ico('siren',24)+'Go!<kbd>G</kbd>','gold')+btn('skipcall','Not now')+'</div></div>';
 el.classList.toggle('big',o.big);images();el.hidden=false
}
function dropOffer(wait=26){offer=null;$('#call').hidden=true;nextCall=time+wait}
function alarm(){if(calm)return;const el=$('#alarm');el.classList.remove('on');void el.offsetWidth;el.classList.add('on')}
function answer(){
 if(!offer||mission)return;
 const o=offer;dropOffer(1e9);if(yard>=0)visit(-1);wake();
 mission={...o,index:0,left:0,total:0,line:[]};
 $('#notice').classList.remove('on');pop(player,pick(onTheWay),2);SND.play('fanfare');SND.set({fast:true});
 beginStage();hud()
}
function missionTime(type,target){
 const pace=S.weather==='windy'?.95:weatherPace[S.weather],go=walkTo(player,target)/300,back=type==='lost'?walkTo(target,hqDoor)/270:0;
 return (callTypes[type].time*(1-rankOf(S.stars)*.02)+go+back)/pace*(has('watch')?1.2:1)+(perk('dog')?8:0)
}
function petActor(x,y,b){return Object.assign(actor(x,y,b),{z:0,size:1,mission:true,mood:'scared'})}
function beginStage(){
 const m=mission,type=m.stages[m.index],from=m.stage?.pet,range=m.index?[250,800]:S.calls?[420,1500]:[260,900];
 const st={type,done:false,near:62};let spot;
 stopWalk();m.game=null;
 if(['tree','pool','sea','log'].includes(type)){
  const all=({tree:treeSites,pool:poolSites,sea:seaSites,log:logSites})[type]().sort((a,b)=>Math.random()-.5);
  spot=all.filter(p=>{const d=dist(p,player);return d>range[0]&&d<range[1]}).slice(0,7).find(p=>reachable(p))||all.slice().sort((a,b)=>walkTo(player,a)-walkTo(player,b)).find(p=>reachable(p));
  if(!spot){m.stages[m.index]='lost';return beginStage()}
  const p=spot.prop,q=st.pet=petActor(p.x,p.y+1,m.b);
  if(type==='tree')Object.assign(q,{x:p.x+54*p.s,z:116*p.s,size:.9});else if(type==='sea')Object.assign(q,{sink:.32,drift:true,size:.95});else if(type==='log')Object.assign(q,{x:p.x+70*p.s,y:p.y+3,tucked:p,size:.78,face:1});else Object.assign(q,{x:p.x-44*p.s,y:p.y-46*p.s,sink:.45,key:p.y+1});
  st.at=spot
 }else{
  spot=pick(homesNear(...range));st.at={x:spot.x,y:spot.y};
  if(type==='litter'){
   st.babies=[];
   for(let tries=0;tries<400&&st.babies.length<5;tries++){
    const x=spot.x+span(-420,420),y=spot.y+span(-240,240);
    if(y>topEdge&&valid(x,y,20)&&dryLand(x,y)&&st.babies.every(o=>Math.hypot(o.x-x,o.y-y)>120)&&reachable({x,y},20))st.babies.push(Object.assign(petActor(x,y,m.b),{size:.62,ox:x,oy:y}))
   }
   st.pet=st.babies[0]
  }else if(type==='hide'){
   let at=st.at;for(let i=0;i<80;i++){const x=spot.x+span(-330,330),y=spot.y+span(-210,210);if(y>topEdge&&valid(x,y,14)&&dryLand(x,y)&&Math.hypot(x-spot.x,y-spot.y)>120&&reachable({x,y},20)){at={x,y};break}}
   st.pet=petActor(at.x,at.y,m.b);st.pet.hidden=true
  }else{
   st.pet=petActor(st.at.x,st.at.y,m.b);
   if(type==='mud')st.pet.sink=1
  }
 }
 m.stage=st;const extra=missionTime(type,st.at);
 m.total=m.index?m.left+extra*.8:extra;m.left=m.total;
 if(m.index){toast('Next: '+callTypes[type].title,'siren',2200);SND.play('boost')}
 missionHud(true)
}
function targetPoint(){
 const st=mission?.stage;if(!st)return null;
 if(st.type==='lost'&&st.following)return hqDoor;
 if(st.type==='litter')return st.babies.filter(p=>!p.found).sort((a,b)=>dist(a,player)-dist(b,player))[0]||null;
 if(st.type==='runaway')return st.pet;
 return st.at
}
function missionLabel(){
 const st=mission.stage,t=targetPoint();if(!t)return 'Go!';
 if(mission.game)return {tree:'Climb!',pool:'Throw!',mud:'Pull!',sea:'Throw!',log:'Pull!'}[st.type];
 if(st.type==='lost'&&st.following)return 'To HQ!';
 return st.type==='runaway'?'Catch!':dist(player,t)<st.near+20?callTypes[st.type].go+'!':'Go!'
}
// The Catch button, E or a tap on the pet moves a call along.
function missionAct(){
 const m=mission;if(!m){if(event?.p&&dist(player,event.p)<700){goto(event.p,'dog');return true}return false}
 if(m.game){press();return true}
 const st=m.stage,t=targetPoint();if(!t)return true;
 if(st.type==='runaway'){if(catching!==t)goto(t,'dog');return true}
 if(dist(player,t)<st.near+14)arrive();else goto({x:t.x,y:t.y},'mission');
 return true
}
function arrive(){
 const m=mission,st=m.stage;
 if(m.game||st.done)return;
 messages=messages.filter(o=>o.p!==st.pet&&o.p!==player);
 if(['tree','pool','sea'].includes(st.type)){
  stopWalk();player.x=st.at.x;player.y=st.at.y;player.face=st.pet.x<player.x?-1:1;player.climb=st.type==='tree';
  const need=(st.type==='tree'?3:2)+(m.big?1:0);
  m.game={kind:'aim',hits:0,need,spin:0,rate:st.type==='tree'?.62:.72,mid:.5,wide:has('rope')?.3:.22,shake:0};newZone();SND.play('beep')
 }else if(st.type==='log'){
  stopWalk();Object.assign(player,{x:st.at.x,y:st.at.y,face:-1});m.game={kind:'pull',pull:0,shake:0};SND.play('beep')
 }else if(st.type==='mud'){
  stopWalk();const side=player.x<st.pet.x?-1:1,at=[side,-side].map(s=>({x:st.pet.x+s*82,y:st.pet.y+2})).find(q=>valid(q.x,q.y));if(at)Object.assign(player,at);
  player.face=st.pet.x<player.x?-1:1;m.game={kind:'pull',pull:0,shake:0};SND.play('beep')
 }else if(st.type==='lost'&&!st.following){
  st.following=true;st.pet.mood='happy';FX.hearts(st.pet.x,st.pet.y-70,8);voice(m.b);pop(st.pet,'You found me!',2);toast('Now bring '+m.name+' to Rescue HQ!','heart',2600);missionHud(true)
 }
}
function newZone(){const g=mission.game;g.mid=span(.2,.8)}
function press(){
 const m=mission,g=m.game,st=m.stage;
 if(g.kind==='aim'){
  const at=.5-.5*Math.cos(g.spin*Math.PI);
  if(Math.abs(at-g.mid)<g.wide/2+.02){
   g.hits++;SND.play('ding');FX.burst('star',player.x,player.y-player.z-120,8,{col:FX.CONFETTI,speed:150,g:300});FX.word(['Yes!','Good!','Almost!','Got you!'][Math.min(3,g.hits-1+(g.hits===g.need?3:0))],player.x,player.y-player.z-190,'#6fdc7a',1.1);
   g.rate+=.09;g.wide=Math.max(.15,g.wide-.02);newZone();
   if(g.hits>=g.need){player.climb=false;stageDone()}
  }else miss()
 }else{
  g.pull=Math.min(1,g.pull+(has('rope')?.15:.1));g.shake=.16;SND.play('pick');FX.burst('drop',st.pet.x,st.pet.y-6,3,{col:st.type==='log'?'#d08f59':'#8d5a35',speed:110,up:90,g:500,r:5});
  if(g.pull>=1){SND.play('boing');stageDone()}
 }
}
function miss(){
 const g=mission.game;g.shake=.3;SND.play('bump');
 if(!perk('axolotl'))mission.left-=1.5;
 FX.word('Oops!',player.x,player.y-player.z-190,'#ff8f7a',1)
}
function stageDone(){
 const m=mission,st=m.stage;if(st.done)return;
 st.done=true;m.game=null;player.climb=false;
 if(st.pet){Object.assign(st.pet,{sink:0,tucked:null});if(st.type==='sea'){st.pet.x=player.x+62;st.pet.y=player.y+8;st.pet.drift=false;FX.splash(st.pet.x+30,st.pet.y,12)}st.pet.hidden=false;st.pet.mood='happy';FX.ring(st.pet.x,st.pet.y,90,'#6fdc7a')}
 if(m.index+1<m.stages.length){m.index++;const p=st.pet;if(p)FX.burst('dust',p.x,p.y-30,14,{speed:120,r:9});beginStage();return}
 missionWon()
}
function missionWon(){
 const m=mission,q=m.left/m.total,stars=q>.45?3:q>.2?2:1,first=!pet(m.b),night=nightAt()>.5,before=rankOf(S.stars);
 const p=m.stage.pet;mission=null;SND.set({fast:false});
 S.run++;S.calls++;S.stars+=stars;if(stars===3)S.perfect++;if(night)S.nights++;if(m.big){S.supers++;S.lastSuper=S.calls}
 const pay=(payout()*.9+20+before*20)*stars*(m.big?2.5:1)*(1+Math.min(5,S.run-1)*.1)*bonus();
 const got=rescue(m.b,0,pay).pay;
 if(p){FX.confetti(p.x,p.y-60,46);FX.hearts(p.x,p.y-60,12);spark(p.x,p.y-50);leaving.push(Object.assign(p,{leave:time+1.7,mood:'happy',following:false}));for(const o of m.stage.babies||[])if(o!==p)leaving.push(Object.assign(o,{leave:time+1.7,mood:'happy'}))}
 cheer(player,'cheer',1.8);SND.play('level');voice(m.b);
 reveal({ribbon:m.big?'Super rescue':'Rescued',b:m.b,stars,title:m.stage.type==='litter'?'All five are safe!':m.name+' is safe!',text:S.run>1?S.run+' rescues in a row! +'+Math.min(5,S.run-1)*10+'% cash':stars===3?'So fast! Three stars!':'Great work, '+S.name+'!',pay:got});
 if(first)meetFriend(m.b,0);favorDone(m.b);
 const now=rankOf(S.stars);
 if(now>before){const prize=now*150;credit(prize);reveal({ribbon:'Rank up',icon:'badge',title:'You’re a '+ranks[now][1]+'!',text:'Calls pay more now.',pay:prize,time:2800});setTimeout(()=>SND.play('fanfare'),900)}
 checkBadges();save();nextCall=time+span(17,28);missionHud(true);hud()
}
function missionLost(){
 const m=mission;mission=null;SND.set({fast:false});player.climb=false;S.run=0;stopWalk();
 for(const p of [m.stage.pet,...(m.stage.babies||[])])if(p){p.hidden=false;p.tucked=null;p.sink=0;p.mood='happy';leaving.push(Object.assign(p,{leave:time+1.2,z:0}))}
 SND.play('sad');toast('Jo got there first. '+m.name+' is safe! You’ll get the next one.','heart',3600);S.xp+=5;save();
 nextCall=time+16;missionHud(true);hud()
}
function cancelMission(){if(mission){mission=null;player.climb=false;SND.set({fast:false});missionHud(true)}if(offer)dropOffer(12);else nextCall=time+12}

// Pets that have been rescued stay a moment to say thank you.
const leaving=[];
const follow=(p,to,gap,dt)=>{const d=dist(p,to);if(d>gap){const k=Math.min(1,(d-gap)/d*(1-Math.exp(-dt*9)));p.face=to.x<p.x?-1:1;p.x+=(to.x-p.x)*k;p.y+=(to.y-p.y)*k;p.speed=1}else p.speed=0;if(d>420){p.x=to.x;p.y=to.y}};
// Runaways head for the spot furthest from you, tire out, then sprint again.
function bolt(p,dt,speed){
 if(p.until>time){p.speed=0;return}
 p.burst??=0;p.rest??=0;
 if(time<p.rest){p.speed=0;return}
 if(!p.way?.length||time>p.rethink){
  const spots=homesNear(0,1e9).filter(o=>dist(o,p)>220&&dist(o,p)<900).map(o=>({o,score:dist(o,player)-dist(o,p)*.45+Math.random()*260})).sort((a,b)=>b.score-a.score);
  const go=spots.find(({o})=>clearLine(p,o))||spots[0];p.way=go?route(p,go.o):[];p.rethink=time+span(2.4,3.8);p.dodge=time+span(1,2.2)
  p.runs=(p.runs||0)+1;if(p.runs%3===0){p.rest=time+1.5;pop(p,'Phew!',1.2);return}
 }
 const d=dist(p,player);if(d<170&&time>p.dodge){p.burst=time+.45;p.dodge=time+2.4;FX.dust(p.x,p.y,6);SND.play('dash')}
 const next=p.way[0];if(!next){p.speed=0;p.rethink=0;return}
 if(d>620&&time>p.burst){p.speed=0;p.face=player.x<p.x?-1:1;return}
 move(p,next.x-p.x,next.y-p.y,dt*speed*(time<p.burst?1.9:1)*(perk('capybara')?.72:1));
 if(dist(p,next)<8)p.way.shift()
}
function missionTick(dt){
 const m=mission;
 if(!m){
  if(offer){if(time>offer.end){toast('Another helper took that call.','heart');dropOffer(18)}}
  else if(time>nextCall&&yard<0&&!victory&&(!cardOpen||time>nextCall+5))ring();
  return
 }
 const st=m.stage,p=st.pet;m.left-=dt;
 if(m.left<=0)return missionLost();
 if(yard>=0)return;
 if(m.game){
  const g=m.game;g.spin+=dt*g.rate*2;g.shake=Math.max(0,g.shake-dt);
  if(g.kind==='pull')g.pull=Math.max(0,g.pull-dt*(has('rope')?.12:.2));
  if(st.type==='tree'){const z=g.hits/g.need*86*st.at.prop.s;player.z+=(z-player.z)*Math.min(1,dt*9)}
  if(keys.size){player.climb=false;m.game=null}
  p.speed=0
 }
 if(autowalk?.kind==='mission'&&targetPoint()&&dist(player,targetPoint())<st.near){stopWalk();if(st.type!=='litter')arrive()}
 if(!m.game&&(!m.said||time>m.said)){m.said=time+span(4,6);if(p&&!p.hidden&&!st.following&&visible(p))pop(p.found?st.babies.find(o=>!o.found)||p:p,pick(callTypes[st.type].say),2.2)}
 if(st.type==='litter'){
  const line=m.line;
  for(const o of st.babies)if(!o.found){
   roam(o,dt,34,60);
   if(dist(o,player)<80){o.found=true;o.mood='happy';line.push(o);SND.play('pick');voice(m.b);FX.hearts(o.x,o.y-40,5);FX.word(line.length+' of '+st.babies.length,o.x,o.y-84,'#5ab8ff',1);missionHud(true);
    if(autowalk?.kind==='mission'){stopWalk();const next=targetPoint();if(next)goto({x:next.x,y:next.y},'mission')}}
  }
  line.forEach((o,i)=>follow(o,i?line[i-1]:player,i?46:62,dt));
  if(line.length>=st.babies.length)stageDone()
 }else if(st.type==='runaway'&&p!==victory?.p)bolt(p,dt,258+rankOf(S.stars)*6);
 else if(st.type==='lost'){if(st.following){follow(p,player,66,dt);if(dist(player,hqDoor)<95)stageDone()}}
 else if(st.type==='hide'&&!st.done){
  const d=dist(player,p),heat=clamp(1-(d-60)/420,0,1);st.heat=heat;
  if(time>(st.beep||0)){st.beep=time+1.3-heat*1.05;if(d<520)SND.play(heat>.75?'ding':'click')}
  if(d<64){p.hidden=false;pop(p,'You found me!',2);SND.play('pop');stageDone()}
 }
}

/* Things floating, bouncing and falling around town. */
const tramps=[[96,-88],[-948,262],[930,-430],[-20,690],[1330,86],[-1010,-640],[928,640]].map(([x,y])=>({x,y,k2:'tramp',squash:0,star:0}));
const balloons=[],loot=[];
const balloonColors=['#ff5a6a','#ffd23f','#5ab8ff','#6fdc7a','#a97cff','#ff8fc0'];
function addBalloon(near){
 const h=near?{x:player.x+span(-520,520),y:player.y+span(-300,300)}:pick(homesNear(0,1e9)),x=h.x+span(-110,110),y=h.y+span(-60,60);
 if(!valid(x,y,14)||!dryLand(x,y)||balloons.some(b=>Math.hypot(b.x-x,b.y-y)<150)||Math.hypot(x-player.x,y-player.y)<140)return;
 balloons.push({x,y,z:span(92,112),col:pick(balloonColors),s:Math.random()*9,at:time})
}
function popBalloon(b){
 balloons.splice(balloons.indexOf(b),1);const pay=credit((12+rankOf(S.stars)*4)*(perk('redpanda')?2:1));
 FX.burst('confetti',b.x,b.y-b.z,20,{col:b.col,speed:210,g:420,r:6});SND.play('pop');FX.word('Pop!',b.x,b.y-b.z-24,b.col,1.1);if(pay)FX.float(b.x,b.y-b.z+30,'+'+cash(pay));
 if(Math.random()<.16){S.treats++;moveButtons();toast('A treat was inside!','treat')}
 bump('balloons');progress(2)
}
function drop(k,x,y,z=60,o={}){loot.push({k2:k,x,y,z,vz:o.vz??span(120,260),vx:o.vx??span(-90,90),vy:o.vy??span(-50,50),val:o.val||5,at:time,end:time+(o.life||22),slow:o.slow,i:Math.floor(Math.random()*4)})}
function coinShower(x,y,n,val){for(let i=0;i<n;i++)drop('coin',x,y,90,{val,vx:span(-170,170),vy:span(-90,90),vz:span(180,360)})}
function openGift(g){
 const pay=credit((35+rankOf(S.stars)*12)*(perk('redpanda')?2:1));SND.play('gift');FX.confetti(g.x,g.y-20,22);FX.float(g.x,g.y-50,'+'+cash(pay));
 if(Math.random()<.3){S.treats+=2;moveButtons();FX.word('+2 treats',g.x,g.y-90,'#ffb01f',1)}
 bump('gifts');progress(5)
}

/* Town events between calls. */
let event=null,nextEvent=75;
const eventInfo={gifts:['Present drop!','Grab the presents before they float away.','gift'],golden:['Golden pet spotted!','Catch it for a huge reward.','star'],parade:['Pet parade!','Follow it and scoop up the coins.','balloon']};
function startEvent(k=pick(['gifts','golden','parade'])){
 if(event)return;
 event={k,end:time+({gifts:38,golden:45,parade:42})[k]};const total=event.end-time;event.total=total;
 if(k==='gifts'){
  const at=pick(homesNear(0,900));event.at=at;
  for(let i=0,n=0;i<200&&n<9;i++){const x=at.x+span(-330,330),y=at.y+span(-190,190);if(valid(x,y,20)&&dryLand(x,y)){drop('gift',x,y,span(500,900),{vx:0,vy:0,vz:0,life:40,slow:true});n++}}
 }else if(k==='golden'){
  const at=pick(homesNear(330,900)),all=breeds.map((_,b)=>b).filter(b=>b!==49),fresh=all.filter(b=>!pet(b));
  event.p=Object.assign(actor(at.x,at.y,fresh.length&&Math.random()<.6?pick(fresh):pick(all)),{gold:true,event:true})
 }else{
  const right=player.x<0;event.dir=right?1:-1;
  event.pals=Array.from({length:9},(_,i)=>Object.assign(actor(clamp(player.x,-900,900)-event.dir*(520+i*88),24+(i%2?20:-20),pick([1,3,6,13,17,22,30,32,41,43,46,47,16,45])),{z:0,size:.95,parade:i}));event.coin=0
 }
 const [title,text,icon]=eventInfo[k];SND.play('fanfare');if(!mission)toast(title+' '+text,icon,3400);missionHud(true)
}
function endEvent(){event=null;nextEvent=time+span(80,130);missionHud(true)}
function eventTick(dt){
 if(!event){if(time>nextEvent&&yard<0&&!offer&&S.calls>0)startEvent();return}
 if(time>event.end||event.p?.caught){endEvent();return}
 if(yard>=0)return;
 if(event.k==='gifts'){if(!loot.some(o=>o.k2==='gift'))endEvent()}
 else if(event.k==='golden'){if(event.p!==victory?.p)bolt(event.p,dt,238);if(Math.random()<dt*12)FX.add('spark',event.p.x+span(-30,30),event.p.y-span(10,90),{r:9,life:.7,col:'#fff3a0'})}
 else{
  for(const p of event.pals){p.x+=event.dir*dt*104;p.face=event.dir;p.speed=1}
  event.coin-=dt;const lead=event.pals[0];
  if(event.coin<0&&Math.abs(lead.x)<1600){event.coin=.42;const p=pick(event.pals);if(valid(p.x,p.y))drop('coin',p.x,p.y,70,{val:6+rankOf(S.stars)*2,life:14})}
 }
}

function bounceTick(dt){
 const P=player;
 for(const t of bouncers()){
  t.squash=Math.max(0,t.squash-dt*3);
  if(P.z<12&&P.vz<=0&&!P.climb&&Math.hypot(P.x-t.x,(P.y-t.y)*2)<54){
   P.vz=820;P.z=1;P.squash=1.3;t.squash=1;SND.play('boing');FX.word('Boing!',t.x,t.y-70,'#5ab8ff',1.1);
   if(time>t.star&&yard<0){t.star=time+25;setTimeout(()=>{if(yard<0)coinShower(t.x,t.y+20,7,5+rankOf(S.stars)*2)},260)}
  }
 }
}
/* One step of everything above. Called from tick(). */
function rescueTick(dt){
 const P=player;S.clock+=dt;FX.update(dt);
 P.squash+=(1-P.squash)*Math.min(1,dt*10);
 if(!P.climb&&(P.z>0||P.vz>0)){P.vz-=1500*dt;P.z+=P.vz*dt;if(P.z<=0){P.z=0;P.vz=0;P.squash=.78;SND.play('land');FX.dust(P.x,P.y,5)}}
 if(time<dashEnd&&Math.random()<dt*50)FX.dust(P.x-P.face*18,P.y,1);
 if(autowalk?.kind==='balloon'&&dist(P,autowalk.p)<44){stopWalk();jump()}
 missionTick(dt);bounceTick(dt);
 if(yard>=0)return comboTick();
 eventTick(dt);
 if(tossed&&time>tossed.at+.42){const p=tossed.p;tossed=null;p.until=p.rest=time+3;p.act='happy';p.tx=p.x;p.ty=p.y;FX.hearts(p.x,p.y-70,7);SND.play('munch');pop(p,'Yum!',1.6)}
 if(balloons.length<11&&Math.random()<dt*2)addBalloon(balloons.length<4);
 for(const b of [...balloons]){if(P.z>16&&Math.hypot(P.x-b.x,P.y-b.y)<66)popBalloon(b);else if(dist(b,P)>2300&&Math.random()<dt*.05)balloons.splice(balloons.indexOf(b),1)}
 for(let i=loot.length-1;i>=0;i--){
  const o=loot[i];if(time>o.end){loot.splice(i,1);continue}
  if(o.z>0||o.vz>0){
   if(o.slow)o.z=Math.max(0,o.z-dt*190);
   else{o.vz-=900*dt;o.z+=o.vz*dt;const x=o.x+o.vx*dt,y=o.y+o.vy*dt;if(valid(x,o.y))o.x=x;if(valid(o.x,y))o.y=y;if(o.z<=0){o.z=0;o.vz=o.vz<-120?-o.vz*.4:0;o.vx*=.5;o.vy*=.5}}
  }
  const d=dist(o,P);
  if(o.z<40&&d<130&&o.k2==='coin'&&time>o.at+.45){o.x+=(P.x-o.x)*dt*7;o.y+=(P.y-o.y)*dt*7}
  if(o.z<60&&d<(o.k2==='gift'?62:44)&&time>o.at+.4){loot.splice(i,1);if(o.k2==='gift')openGift(o);else{credit(o.val);SND.play('coin');FX.float(o.x,o.y-50,'+'+cash(o.val));$('#money').textContent=cash(S.money)}}
 }
 for(let i=leaving.length-1;i>=0;i--){const p=leaving[i];p.z=Math.max(0,(p.z||0)-dt*260);p.speed=0;if(time>p.leave){leaving.splice(i,1);FX.burst('star',p.x,p.y-40,12,{col:['#ffd23f','#fff','#ff8fc0'],speed:150})}}
 if((perk('ferret'))&&P.speed&&Math.random()<dt*.22)drop('coin',P.x+span(-60,60),P.y+span(-20,30),30,{val:6+rankOf(S.stars)*2});
 for(const p of strays)if(p.gold&&!p.respawn&&visible(p)&&Math.random()<dt*5)FX.add('spark',p.x+span(-34,34),p.y-span(8,96),{r:9,life:.8,col:'#fff3a0'});
 fliesTick(dt);comboTick()
}
let chipAt=0;
function comboTick(){if(time<chipAt)return;chipAt=time+.2;comboChip();missionHud();showFavorChip();if(combo.n&&time>combo.end)combo.n=0}
// A stray that comes back has a small chance of being golden.
const goldOdds=()=>.07+(perk('cat')?.07:0)+(time<rainbowEnd?.18:0);
function comeBack(p){
 if(coop.active)return;
 p.gold=Math.random()<goldOdds()
}
const chasePace=p=>(p.gold?205:wild[breedId(p.b)-24]?130:110)*(perk('capybara')?.6:1);

/* Butterflies by day, fireflies by night. */
const flies=[];
function fliesTick(dt){
 const night=nightAt(),wet=['rainy','storm','snowy'].includes(S.weather),want=wet?0:night>.5?16:7,w=W/zoom/2,h=H/zoom/2;
 for(let i=flies.length-1;i>=0;i--){const f=flies[i];f.t+=dt;f.x+=(Math.cos(f.t*f.w+f.p)*38+f.vx)*dt;f.y+=(Math.sin(f.t*f.w*1.3+f.p)*32+f.vy)*dt;if(Math.abs(f.x-camera.x)>w+80||Math.abs(f.y-camera.y)>h+80||f.fire!==(night>.5)||wet)flies.splice(i,1)}
 if(flies.length<want)flies.push({x:camera.x+span(-w,w),y:camera.y+span(-h,h),vx:span(-16,16),vy:span(-12,12),w:span(1,2.4),p:span(0,6),t:0,fire:night>.5,col:pick(['#ffd23f','#ff8fc0','#8ad4ff','#fff','#b48cff'])})
}

/* Drawing. Ground first, then things sorted with everyone else, then overlays. */
function rescueGround(c){
 if(yard>=0)return;
 for(const b of balloons)if(visible(b))oval(b.x,b.y,15,5,'#2e402630');
 for(const o of loot)if(o.k2==='gift'&&o.z>0)oval(o.x,o.y,24,8,'#2e402630');
 if(!mission)return;
 const st=mission.stage,t=targetPoint(),q=(time*1.1)%1;
 if(st.type==='mud'){const p=st.pet;oval(p.x,p.y-4,76,30,'#6d4427','#573520',4);oval(p.x-6,p.y-8,60,21,'#8a5933');oval(p.x+26,p.y+5,17,6,'#a87247');oval(p.x-38,p.y+2,11,4,'#a87247')}
 if(st.type==='hide'&&!st.done){c.save();c.setLineDash([22,16]);c.lineDashOffset=-time*30;oval(st.at.x,st.at.y,370,235,'#ffe16a22','#ffffffcc',6);c.restore()}
 if(t&&st.type!=='hide'){c.globalAlpha=1-q;oval(t.x,t.y,34+q*50,12+q*18,null,'#ff4f45',7*(1-q)+1);c.globalAlpha=1;oval(t.x,t.y,34,12,'#ff5a4d44','#fff',3)}
}
function drawMissionPet(c,p){
 if(p.hidden)return;
 c.save();c.translate(p.x,p.y-(p.z||0));
 if(p.drift){const bob=Math.sin(time*2.4)*4;c.translate(Math.sin(time*.9)*10,bob);oval(0,6,66,20,'#d9f8ffcc');oval(0,0,52,19,'#ff6a55','#543123',3.4);for(let i=0;i<4;i++){const a=i*1.571+.5;oval(Math.cos(a)*42,Math.sin(a)*14,9,6,'#fff6de')}oval(0,-2,31,9,'#3aa9e6','#543123',2.6)}
 if(!(p.z>0)&&!p.sink&&!p.tucked)oval(1,1,34*p.size,9*p.size,'#73461940');
 if(p===catching)oval(0,0,51,15,'#ffe593aa','#fff',3);
 const wob=mission?.game&&mission.stage.pet===p?Math.sin(time*30)*mission.game.shake*14:0;
 if(p.sink){const s=mission?.game?.kind==='pull'?p.sink*(1-mission.game.pull):p.sink;c.beginPath();c.rect(-130,-230,260,230);c.clip();c.translate(wob,s*46)}else if(p.tucked){const s=mission?.game?.kind==='pull'?1-mission.game.pull:1;c.beginPath();c.rect(-12,-200,260,260);c.clip();c.translate(wob-s*24,0)}else c.translate(wob,0);
 c.scale(1.16*p.size,1.16*p.size);drawPet(c,p.b,time+p.ox*.1,p.speed,p.face,p.until>time?p.act:p.mood,p.gold);c.restore();
 if(p.sink&&mission?.stage.type==='pool'){oval(p.x,p.y+2,50,9,'#62e4ffa8','#ceffff',3)}
}
function rescueSorted(){
 if(yard>=0)return [];
 const list=[];
 const add=(p,draw,key)=>{if(visible(p,300))list.push({x:p.x,y:key??p.y,draw})};
 if(mission&&!mission.stage.done){const st=mission.stage;for(const p of st.babies||[st.pet])add(p,c=>drawMissionPet(c,p),p.key??p.y);if(st.type==='tree'){const a=st.at,s=a.prop.s;add(a,c=>ladder(c,a.x+8,a.y-6,132*s),a.y-1)}}
 for(const p of leaving)add(p,c=>drawMissionPet(c,p),p.key);
 if(event?.p)add(event.p,c=>drawMissionPet(c,Object.assign(event.p,{size:1,z:0})));
 for(const p of event?.pals||[])if(Math.abs(p.x)<1700)add(p,c=>{drawMissionPet(c,Object.assign(p,{mood:'happy'}));if(p.parade%2===0){c.lineWidth=2;c.strokeStyle='#523124';ART.drawBalloon(c,p.x-p.face*14,p.y-150,balloonColors[p.parade%6],time+p.parade,1)}});
 for(const o of loot)add(o,c=>{
  if(o.k2==='coin'){if(o.end-time<4&&Math.sin(time*18)>.3)return;oval(o.x,o.y,11,4,'#2e402638');ART.drawCoin(c,o.x,o.y-14-o.z,14,time+o.i)}
  else{if(o.z>0){c.save();c.translate(o.x+Math.sin(time*2+o.i)*8,o.y-o.z);ART.drawBalloon(c,0,-84,balloonColors[o.i],time,1.25);ART.drawGift(c,0,0,0,o.i);c.restore()}else{c.save();c.translate(o.x,o.y);c.scale(1.35,1.35);ART.drawGift(c,0,0,time,o.i);c.restore()}}
 });
 for(const b of balloons)add(b,c=>{const k=Math.min(1,(time-b.at)*2),hot=Math.hypot(player.x-b.x,player.y-b.y)<110;ART.drawBalloon(c,b.x,b.y-b.z+Math.sin(time*1.6+b.s)*7,b.col,time+b.s,1.45*k*(hot?1.1:1))});
 return list
}
function ladder(c,x,y,h){
 const rail=(w,col)=>{for(const s of [-1,1]){c.beginPath();c.moveTo(x+s*15,y);c.lineTo(x+s*12+6,y-h);c.lineWidth=w;c.strokeStyle=col;c.stroke()}for(let i=1;i<8;i++){const q=i/8;c.beginPath();c.moveTo(x-14+q*6,y-h*q);c.lineTo(x+14+q*4,y-h*q);c.lineWidth=w-1;c.strokeStyle=col;c.stroke()}};
 rail(9,'#5b3625');rail(4.6,'#ffb95e')
}
function rescueOverlay(c){
 if(tossed){const q=clamp((time-tossed.at)/.42,0,1),p=tossed.p;ART.drawTreat(c,tossed.x+(p.x-tossed.x)*q,tossed.y-60+(p.y-tossed.y+30)*q-Math.sin(q*3.14)*90,1.5)}
 drawFlies(c);nightfall(c);rainbow(c);
 FX.drawParts(c);FX.drawWords(c);
 if(yard<0)pointers(c);
 if(mission?.game)gameMeter(c)
}
function drawFlies(c){
 for(const f of flies){
  if(f.fire)continue;const w=Math.abs(Math.sin(f.t*13+f.p))*.8+.2;c.save();c.globalAlpha=Math.min(1,f.t*2);c.translate(f.x,f.y);c.scale(1.5,1.5);
  for(const s of [-1,1]){ART.E(c,s*5*w,-3,5*w,5.4,f.col,1.4,s*.4);ART.E(c,s*4*w,3.6,3.6*w,3.8,f.col,1.4,s*-.3)}ART.E(c,0,0,1.5,6,ART.OUT,0);c.restore()
 }
}
function glow(c,x,y,r,col,a){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col+Math.round(a*255).toString(16).padStart(2,'0'));g.addColorStop(1,col+'00');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
function nightfall(c){
 const n=nightAt();if(n<=0)return;
 const w=W/zoom,h=H/zoom;c.save();
 c.globalCompositeOperation='multiply';c.globalAlpha=n;c.fillStyle='#6f7cc4';c.fillRect(camera.x-w/2-4,camera.y-h/2-4,w+8,h+8);
 c.globalAlpha=1;c.globalCompositeOperation='lighter';
 glow(c,player.x,player.y-60,260,'#ffc070',.3*n);
 for(const p of map.props)if(p.k==='house'&&visible(p,330)){glow(c,p.x,p.y-60*p.s,190*p.s,'#ffb04a',.34*n);if(p.a===4)glow(c,p.x,p.y-300*p.s,150,Math.sin(time*5)>0?'#ff4030':'#4080ff',.55*n)}
 if(mission){const t=targetPoint();if(t&&mission.stage.type!=='hide')glow(c,t.x,t.y-50,200,'#ff9060',.35*n)}
 placesGlow(c,n);
 for(const f of flies)if(f.fire)glow(c,f.x,f.y,24,'#d8ff60',Math.max(0,Math.sin(f.t*2.2+f.p*3))*.9);
 c.restore()
}
function rainbow(c){
 if(time>rainbowEnd||yard>=0)return;
 const a=Math.min(1,rainbowEnd-time,time-rainbowEnd+rainbowLength)*.34,w=W/zoom,h=H/zoom,r=Math.max(w*.62,h*.8),x=camera.x+w*.08,y=camera.y+h*.42;
 c.save();c.globalAlpha=Math.max(0,a);c.lineCap='butt';ART.RAINBOW.forEach((col,i)=>{c.beginPath();c.arc(x,y,r-i*20,Math.PI,Math.PI*2);c.lineWidth=20;c.strokeStyle=col;c.stroke()});c.restore()
}
const rainbowLength=120;
function afterRain(before,now){
 if(['rainy','storm'].includes(before)&&['sunny','windy'].includes(now)&&!coop.active){rainbowEnd=time+rainbowLength;setTimeout(()=>toast('A rainbow! Golden pets are out. Maybe a unicorn, too…','star',4200),1600);SND.play('newpet');if(!mission&&!offer)nextCall=Math.min(nextCall,time+6)}
}
// A bouncing arrow over the target, or an arrow around you when it's far away.
function pointers(c){
 const k=1/zoom,t=mission?targetPoint():event?.p||event?.at||(event?.pals&&event.pals[2])||(perk('bird')&&!offer?strays.filter(p=>!p.respawn&&!pet(p.b)).sort((a,b)=>dist(a,player)-dist(b,player))[0]:null);
 if(!t||mission?.game)return;
 const col=mission?'#ff5a4d':event?'#ffc21f':'#5ab8ff',high=mission&&mission.stage.pet?.z||0,near=mission?.stage.type==='hide'?dist(t,player)<240:Math.abs(t.x-camera.x)<W*k/2-60*k&&t.y-high-150>camera.y-H*k/2+60*k&&t.y<camera.y+H*k/2-20*k;
 const next=wayTo(t);
 c.save();
 const at=mission&&!['litter','hide'].includes(mission.stage.type)&&!mission.stage.following?mission.stage.pet:t;
 if(near){if(mission?.stage.type!=='hide'){c.translate(at.x,at.y-high-(high?120:150)-Math.abs(Math.sin(time*5))*16);c.scale(k*1.1,k*1.1);c.rotate(Math.PI/2)}else{c.restore();return}}
 else{const a=Math.atan2(next.y-player.y,next.x-player.x),r=Math.min(150*k,Math.min(W,H)*k*.36)+Math.sin(time*7)*7*k;c.translate(player.x+Math.cos(a)*r,player.y-70+Math.sin(a)*r);c.save();c.scale(k,k);const m=Math.round(walkTo(player,t)/40)+' m';c.font='700 15px Fredoka, sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineWidth=5;c.lineJoin='round';c.strokeStyle='#543123';c.strokeText(m,0,32);c.fillStyle='#fff';c.fillText(m,0,32);c.restore();c.scale(k,k);c.rotate(a)}
 c.beginPath();c.moveTo(24,0);c.lineTo(-7,-20);c.lineTo(-7,-8);c.lineTo(-22,-8);c.lineTo(-22,8);c.lineTo(-7,8);c.lineTo(-7,20);c.closePath();c.lineJoin='round';c.lineWidth=8;c.strokeStyle='#543123';c.stroke();c.lineWidth=3;c.strokeStyle='#fff';c.fillStyle=col;c.fill();c.stroke();c.restore()
}
function gameMeter(c){
 const g=mission.game,k=1/zoom,w=Math.min(290,W*.72),h=36,sh=g.shake*Math.sin(time*60)*18;
 const up=Math.max(150,(mission.stage.type==='tree'?215:190)*zoom)+h,feet=(player.y-camera.y)*zoom+H/2,above=feet-player.z*zoom-up>H*.2+40;
 c.save();c.translate(player.x,player.y-(above?player.z:0));c.scale(k,k);c.translate(clamp(sh,-9,9),above?-up:Math.max(72,H*.2+40-feet));
 c.beginPath();c.roundRect(-w/2-7,-7,w+14,h+14,24);c.fillStyle='#fffbed';c.fill();c.lineWidth=4;c.strokeStyle='#543123';c.stroke();
 c.save();c.beginPath();c.roundRect(-w/2,0,w,h,17);c.clip();
 if(g.kind==='aim'){
  c.fillStyle='#ff8f7a';c.fillRect(-w/2,0,w,h);const z=g.wide*w,x=-w/2+g.mid*w;c.fillStyle='#ffd95a';c.fillRect(x-z,0,z*2,h);c.fillStyle='#5fd673';c.fillRect(x-z/2,0,z,h);c.fillStyle='#ffffff55';c.fillRect(-w/2,0,w,10)
 }else{c.fillStyle='#e6c797';c.fillRect(-w/2,0,w,h);c.fillStyle=g.pull>.7?'#5fd673':'#ffb01f';c.fillRect(-w/2,0,w*g.pull,h);c.fillStyle='#ffffff55';c.fillRect(-w/2,0,w,10)}
 c.restore();c.beginPath();c.roundRect(-w/2,0,w,h,17);c.lineWidth=3;c.strokeStyle='#543123';c.stroke();
 if(g.kind==='aim'){const x=-w/2+(.5-.5*Math.cos(g.spin*Math.PI))*w;c.beginPath();c.roundRect(x-6,-13,12,h+26,6);c.fillStyle='#fff';c.fill();c.lineWidth=4;c.stroke();
  for(let i=0;i<g.need;i++)ART.star(c,(i-(g.need-1)/2)*32,-34,13,i<g.hits?'#ffd23f':'#fff3d6',3)}
 c.font='700 19px Fredoka, sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineWidth=6;c.lineJoin='round';c.strokeStyle='#543123';
 const tip=g.kind==='aim'?'Tap on green!':'Tap, tap, tap!',ty=h+24;c.strokeText(tip,0,ty);c.fillStyle='#fff';c.fillText(tip,0,ty);c.restore()
}
function drawCape(c,t,speed,face){
 const w=Math.sin(t*9)*(speed?6:2),b=speed?16:4;
 const p=new Path2D('M-15 -62 Q0 -56 15 -62 Q'+(24-face*b)+' -34 '+(25-face*b*1.7+w)+' -9 Q'+(8-face*b*1.6)+' '+(-14+w*.5)+' '+(-2-face*b*1.6)+' -6 Q'+(-14-face*b*1.6)+' '+(-14-w*.5)+' '+(-26-face*b*1.7+w)+' -9 Q'+(-24-face*b)+' -34 -15 -62Z');
 c.fillStyle='#f0463f';c.fill(p);c.lineWidth=2.6;c.strokeStyle='#543123';c.stroke(p)
}
function drawScooter(c,face,front){
 c.save();c.scale(face,1);const l=(w,col,pts)=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.lineWidth=w;c.strokeStyle=col;c.stroke()};
 if(!front){for(const x of [-34,38]){ART.Ci(c,x,-3,8,'#fff4d6',3);ART.Ci(c,x,-3,2.6,'#543123',0)}l(11,'#543123',[[-32,-8],[34,-8]]);l(6,'#ff5a4d',[[-32,-8],[34,-8]])}
 else{l(9,'#543123',[[36,-8],[27,-58]]);l(4.4,'#5ab8ff',[[36,-8],[27,-58]]);l(10,'#543123',[[17,-59],[36,-59]]);l(5,'#ffd23f',[[17,-59],[36,-59]]);ART.Ci(c,37,-47,4.4,Math.sin(time*9)>0?'#ff5a4d':'#5ab8ff',2)}
 c.restore()
}

/* The HUD tile for the current call or event, and the contextual button. */
let hudKey='';
function missionHud(force){
 const el=$('#mission'),m=mission,ev=!m&&event,on=yard<0&&(m||ev);
 el.hidden=!on;$('#hud').classList.toggle('calling',!!on);
 const label=yard>=0?'Care':m?missionLabel():'Catch';
 if($('#catch span').textContent!==label)$('#catch span').textContent=label;
 $('#catch').classList.toggle('urgent',!!m&&yard<0);
 if(!on)return;
 const st=m?.stage,key=m?st.type+m.index+m.line.length+!!st.following:ev.k;
 if(force||key!==hudKey){
  hudKey=key;const info=m?callTypes[st.type]:null;
  $('#mtitle').textContent=m?(st.following?'Take '+m.name+' to HQ':info.title):eventInfo[ev.k][0];
  $('#mtip').textContent=m?st.type==='litter'?m.line.length+' of '+st.babies.length+' found':st.type==='hide'?'Cold':m.name+(m.stages.length>1?' • Part '+(m.index+1)+' of '+m.stages.length:''):eventInfo[ev.k][1];
  $('#micon').innerHTML=ico(m?info.icon:eventInfo[ev.k][2],38);el.classList.toggle('event',!m)
 }
 const left=m?m.left:ev.end-time,total=m?m.total:ev.total;
 $('#mtime').textContent=Math.ceil(left);$('#mbar').style.width=clamp(left/total*100,0,100)+'%';
 el.classList.toggle('low',left<8);if(m&&left<6&&Math.ceil(left)!==m.tick){m.tick=Math.ceil(left);SND.play('beep')}
 if(st?.type==='hide'){const q=st.heat||0;$('#mtip').textContent=q>.82?'Hot, hot, hot!':q>.55?'Getting hot!':q>.25?'Warm':'Cold';el.style.setProperty('--heat',q)}
}

/* Panels: HQ, gear, badges, daily present and races. */
const dayKey=(d=new Date)=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
const dailyReady=()=>S.daily.last!==dayKey();
const dailyGifts=[['$100',100],['3 treats',0,3],['$250',250],['5 treats',0,5],['$500',500],['$800',800],['Surprise!',2000]];
function showHQ(){
 const r=rankOf(S.stars),next=ranks[r+1],low=ranks[r][0];
 modal('hq','Rescue HQ',
 '<div class="card rankCard">'+ico('badge',66)+'<div class="detail"><h2>'+ranks[r][1]+'</h2><div class="xp"><div class="meter"><div style="width:'+(next?(S.stars-low)/(next[0]-low)*100:100)+'%"></div></div></div><p>'+(next?(next[0]-S.stars)+' more star'+(next[0]-S.stars>1?'s':'')+' to become a '+next[1]+'.':'The top rank. The whole town looks up to you!')+'</p></div><h3 class="starCount">'+ico('star',26)+S.stars+'</h3></div>'+
 '<div class="soft center row"><div><h2>'+S.calls+'</h2>Calls</div><div><h2>'+S.perfect+'</h2>Three stars</div><div><h2>'+S.run+'</h2>In a row</div></div>'+
 (mission?btn('close','Back to the call','gold'):btn('callnow',ico('siren',28)+'Take a rescue call now','gold'))+
 '<div class="grid">'+btn('gear',ico('net',27)+'Gear shop')+btn('races',ico('trophy',27)+'Pet races')+btn('badges',ico('medal',27)+'Badges '+S.badges.length+'/'+badges.length)+btn('daily',ico('gift',27)+(dailyReady()?'Open today’s present':'Daily present'),dailyReady()?'mint':'')+'</div>')
}
function showGear(){
 modal('gear','Gear shop','<div class="line"><h3>Your wallet</h3><h3>'+cash(S.money)+'</h3></div>'+
 '<div class="card gearCard">'+ico('treat',44)+'<div class="detail"><h3>5 treats</h3><p>Toss one and a loose pet stops to eat. You have '+S.treats+'.</p></div>'+btn('buytreats',cash(40),S.money>=40?'mint narrow':'narrow',S.money>=40?'':'disabled')+'</div>'+
 gear.map((g,i)=>{
  const own=has(g.id),ride=g.id==='scooter'&&own;
  return '<div class="card gearCard '+(own?'collected':'')+'">'+ico(g.icon,44)+'<div class="detail"><h3>'+g.name+'</h3><p>'+g.text+'</p></div>'+(ride?btn('ride',S.ride?'Riding':'Parked',S.ride?'mint narrow':'narrow','aria-pressed="'+S.ride+'"'):own?'<span class="owned">'+ico('check',24)+'Yours</span>':btn('buygear:'+i,cash(g.price),S.money>=g.price?'gold narrow':'narrow',S.money>=g.price?'':'disabled'))+'</div>'
 }).join(''),'hq',true)
}
function showBadges(){
 modal('badges','Badges','<div class="grid">'+badges.map(([name,text,key,need,pay],i)=>{
  const got=S.badges.includes(i),n=Math.min(need,count(key));
  return '<div class="card badgeCard '+(got?'collected':'')+'">'+ico(got?'medal':'lock',40)+'<div class="detail"><h3>'+name+'</h3><p>'+text+'</p>'+(got?'<p class="green">Earned</p>':'<div class="xp"><div class="meter"><div style="width:'+n/need*100+'%"></div></div></div><p>'+n+'/'+need+' • '+cash(pay)+'</p>')+'</div></div>'
 }).join('')+'</div>','hq',true)
}
function showDaily(){
 const ready=dailyReady(),at=S.daily.day%7;
 modal('daily','Daily present','<div class="days">'+dailyGifts.map(([label],i)=>'<div class="day '+(i<at?'past':i===at&&ready?'now':'')+'"><small>Day '+(i+1)+'</small>'+ico(i<at?'check':i===6?'star':'gift',36)+'<b>'+label+'</b></div>').join('')+'</div>'+
 (ready?btn('opendaily','Open today’s present','gold'):'<p class="center">You opened today’s present. Come back tomorrow for the next one!</p>')+'<p class="small center">Day 7 is a rare pet you haven’t met. Missing a day never resets your presents.</p>','hq')
}
function openDaily(){
 if(!dailyReady())return;
 const i=S.daily.day%7,[label,money,treats]=dailyGifts[i];S.daily={last:dayKey(),day:S.daily.day+1};
 closePanel();SND.play('gift');FX.confetti(player.x,player.y-90,40);
 if(i===6){const rare=wild.filter(w=>w.call&&!w.legend&&!pet(w.i)).map(w=>w.i);if(rare.length){const b=pick(rare);rescue(b,0,0);meetFriend(b,0);save();hud();return}}
 if(treats){S.treats+=treats;moveButtons()}
 const pay=money?credit(money):0;save();hud();reveal({ribbon:'Daily present',icon:'gift',title:pay?'A present for you!':label+' for you!',text:'See you tomorrow for the next one!',pay})
}
const cups=[
 {name:'Puppy Cup',prizes:[150,80,40,20],pace:.9,hurdles:11,text:'An easy first race.'},
 {name:'Silver Cup',prizes:[450,220,100,40],pace:1,hurdles:15,text:'Faster rivals, more hurdles.'},
 {name:'Gold Cup',prizes:[1100,500,220,80],pace:1.1,hurdles:19,text:'Only for champions.'},
 {name:'Star Cup',prizes:[2600,1100,450,150],pace:1.17,hurdles:23,text:'The fastest pets in the world.'}
];
let racer=-1;
function showRaces(){
 if(!S.pets.length){modal('races','Pet races','<div class="center stack">'+ico('trophy',90)+'<p>Every racer needs a pet. Rescue one, then come back to the track!</p></div>'+btn('close','Find a pet','gold'),'hq');return}
 if(!pet(racer)||racer>=neighborBase)racer=S.buddy>=0?S.buddy:S.pets[0].b;
 modal('races','Pet races','<p class="center">Pick a racer. Tap or press Space to jump the hurdles.</p><div class="contacts racers">'+S.pets.map(p=>'<button class="person '+(p.b===racer?'selected':'')+'" data-do="racer:'+p.b+'" aria-pressed="'+(p.b===racer)+'">'+pic('dog',p.b)+'<span>'+nameOf(p.b)+'</span></button>').join('')+'</div>'+
 cups.map((c,i)=>{const open=!i||S.cups[i-1]>0;return '<div class="card gearCard">'+ico(open?'trophy':'lock',44)+'<div class="detail"><h3>'+c.name+(S.cups[i]?' • won '+S.cups[i]+'×':'')+'</h3><p>'+(open?c.text+' First prize '+cash(c.prizes[0])+'.':'Win the '+cups[i-1].name+' to unlock this one.')+'</p></div>'+btn('race:'+i,'Race',open?'gold narrow':'narrow',open?'':'disabled')+'</div>'}).join(''),'hq',true);
 const row=$('.racers'),sel=row.querySelector('.selected');if(sel)row.scrollLeft=sel.offsetLeft-row.clientWidth/2+30
}
function startRace(i){
 if(mission)return toast('Finish your rescue call first!','siren');
 const c=cups[i],others=breeds.map((_,b)=>b).filter(b=>b!==racer&&b!==49).sort(()=>Math.random()-.5).slice(0,3);
 closePanel();cancelTrip();dropOffer(20);$('#game').inert=true;
 RACE.start({cup:c,pet:{b:racer,name:nameOf(racer),gold:pet(racer).gold},rivals:others.map(b=>({b,name:pick(extraNames)})),
  onQuit(){$('#game').inert=false;toast('Race stopped','flag')},
  onDone(place,order){
   const pay=credit(c.prizes[place-1]);if(place===1){S.cups[i]++;S.wins++;if(i===3)S.champion=1}progress(place===1?30:12);
   const card=$('#raceCard');card.innerHTML='<h1>'+['You won!','Second place!','Third place!','Good try!'][place-1]+'</h1>'+pic('dog',racer,'round','happy')+'<ol>'+order.map(r=>'<li class="'+(r.me?'me':'')+'">'+esc(r.name)+'</li>').join('')+'</ol><h2 class="green">+'+cash(pay)+'</h2><div class="row">'+btn('raceagain:'+i,'Race again','gold')+btn('racedone','Back to town','mint')+'</div>';
   images();card.hidden=false;checkBadges();save()
  }})
}
function endRace(){RACE.stop();$('#game').inert=false;hud();canvas.focus?.()}

/* Buttons that aren't in the original switch. */
function rescueDo(k,a,b,code){
 if(placesDo(k,a,b,code))return;
 switch(k){
 case 'hq':showHQ();return;
 case 'answer':answer();return;
 case 'skipcall':dropOffer(30);return;
 case 'callnow':closePanel();if(yard>=0)visit(-1);offer=null;ring(true);return;
 case 'gear':showGear();return;
 case 'buygear':{const g=gear[a];if(!g||has(g.id)||S.money<g.price)return;S.money-=g.price;S.gear.push(g.id);if(g.id==='scooter')S.ride=true;SND.play('level');save();hud();showGear();return}
 case 'buytreats':if(S.money<40)return;S.money-=40;S.treats+=5;SND.play('buy');save();hud();moveButtons();showGear();return;
 case 'ride':S.ride=!S.ride;save();showGear();return;
 case 'badges':showBadges();return;
 case 'daily':showDaily();return;
 case 'opendaily':openDaily();return;
 case 'races':showRaces();return;
 case 'racer':racer=a;showRaces();return;
 case 'race':startRace(a);return;
 case 'raceagain':RACE.stop();startRace(a);return;
 case 'racedone':endRace();return;
 case 'jump':jump();return;
 case 'dash':dash();return;
 case 'treat':toss();return;
 case 'reveal':nextCard();return;
 case 'music':S.music=!S.music;SND.set({music:S.music});save();showSettings();return;
 case 'callinfo':toast(haunts[a][2]+' Rescue calls can find one any time.',haunts[a][0],4200);return;
 case 'copysave':copySave();return;
 case 'usecode':useCode();return;
 case 'start':begin();return;
 }
}
// A save as text, for places where a page isn't allowed to download files.
const toCode=o=>btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))),fromCode=t=>JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.trim()),x=>x.charCodeAt(0))));
async function copySave(){
 save();const box=$('#savecode');box.value=toCode(coop.forSave());box.hidden=false;box.select();
 let ok=false;try{await navigator.clipboard.writeText(box.value);ok=true}catch{try{ok=document.execCommand('copy')}catch{}}
 $('#fileerror').hidden=false;$('#fileerror').textContent=ok?'Save code copied. Paste it somewhere safe.':'Select the code above and copy it.'
}
function useCode(){
 const box=$('#savecode');box.hidden=false;
 if(!box.value.trim()){box.focus();$('#fileerror').hidden=false;$('#fileerror').textContent='Paste your save code in the box, then tap Use a code again.';return}
 try{confirmLoad(checked(fromCode(box.value)))}catch{$('#fileerror').hidden=false;$('#fileerror').textContent='That code doesn’t look right. Copy all of it and try again.'}
}
function confirmLoad(next){
 modal('confirm','Load game?','<p>This replaces the progress on this browser with '+esc(next.name)+'’s save.</p><div class="soft">'+ico('coin')+cash(next.money)+' · '+next.pets.length+' pets · '+next.stars+' stars</div>'+btn('confirm','Replace and load','gold')+btn('settings','Cancel'),'settings');
 $('[data-do="confirm"]').onclick=()=>{rooms.leave();cancelMission();clearCharacterChats();S=next;S.sitAt=Date.now();shelf=S.pets.length?kindOf(S.pets.at(-1).b):0;SND.set({sound:S.sound,music:S.music});save();visit(-1);moveButtons();toast('Game loaded','check')}
}

/* The title screen. The town keeps moving behind it. */
let playing=false;
function begin(){
 if(playing)return;playing=true;audioKey();SND.set({sound:S.sound,music:S.music});SND.play('fanfare');
 const el=$('#splash');el.classList.add('gone');$('#hud').classList.remove('waiting');setTimeout(()=>el.remove(),650);
 nextCall=time+(S.calls?14:7);nextEvent=time+span(50,90);
 if(moved){checkBadges(true);save()}
 welcome(away);openInvitation();if(!rooms.code&&!invitation)joinTown();
 if(!view&&S.calls&&dailyReady())showDaily();
 if(!storage)toast('This browser isn’t saving. Use Settings to copy a save code.','star',5200);
 else if(moved){toast('Welcome back, '+S.name+'! Your pets, homes and cash are all here.','heart',5200);moved=''}
 else if(!S.calls)toast('Welcome to Pawville, '+S.name+'! A rescue call is coming in…','siren',4200)
}
